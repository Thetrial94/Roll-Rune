import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { DynamoDBClient, CreateTableCommand, DeleteTableCommand, DescribeTableCommand, ListTablesCommand, waitUntilTableExists, waitUntilTableNotExists } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, DeleteObjectsCommand, GetBucketVersioningCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, ListObjectVersionsCommand } from "@aws-sdk/client-s3";
import { TABLE_NAMES, TABLE_SCHEMAS } from "../lib/schema";
import { withStandaloneServer } from "./server-fixture.mjs";
import { exerciseServer } from "./verify-load.mjs";

type TestEnvironment = Record<string, string>;
export function testEnvironment(): TestEnvironment {
  const result: TestEnvironment = {};
  for (const key of ["YDB_ENDPOINT", "YDB_ACCESS_KEY_ID", "YDB_SECRET_ACCESS_KEY", "YDB_REGION", "S3_BUCKET", "S3_ENDPOINT", "S3_REGION", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]) {
    if (process.env[key]) result[key] = process.env[key]!;
  }
  return result;
}

/** Creates random scratch tables only. Existing app tables and objects are never read or changed. */
export async function verifyCloud(env: TestEnvironment, mode: "check" | "run" = "check") {
  for (const key of ["YDB_ENDPOINT", "YDB_ACCESS_KEY_ID", "YDB_SECRET_ACCESS_KEY"]) assert.ok(env[key], `Missing ${key}`);
  const endpoint = new URL(env.YDB_ENDPOINT);
  assert.ok(endpoint.protocol === "https:" || (endpoint.protocol === "http:" && ["127.0.0.1", "localhost"].includes(endpoint.hostname)), "Use HTTPS or a loopback test endpoint");
  const base = new DynamoDBClient({ endpoint: env.YDB_ENDPOINT, region: env.YDB_REGION || "ru-central1", credentials: { accessKeyId: env.YDB_ACCESS_KEY_ID, secretAccessKey: env.YDB_SECRET_ACCESS_KEY }, maxAttempts: 8 });
  if (mode === "check") {
    try {
      await base.send(new DescribeTableCommand({ TableName: "states" }));
      return { mode, credentialsAccepted: true, writes: 0, statesTable: "present" };
    } catch (error) {
      if ((error as Error).name === "ResourceNotFoundException") return { mode, credentialsAccepted: true, writes: 0, statesTable: "absent" };
      throw error;
    } finally { base.destroy(); }
  }
  const nonce = randomUUID().replaceAll("-", "");
  const prefix = `rnr_verify_${nonce}_`;
  const objectPrefix = `rnr-verify/${nonce}/`;
  const created: string[] = [];
  let s3: S3Client | undefined;
  let versioned = false;
  let result: unknown;
  let failure: unknown;
  let phase = "initialization";
  const cleanupFailures: string[] = [];
  try {
    if (env.S3_BUCKET) {
      phase = "s3-versioning";
      s3 = new S3Client({
        endpoint: env.S3_ENDPOINT || "https://storage.yandexcloud.net", region: env.S3_REGION || "ru-central1", forcePathStyle: true,
        credentials: { accessKeyId: env.S3_ACCESS_KEY_ID || env.YDB_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY || env.YDB_SECRET_ACCESS_KEY },
      });
      versioned = !!(await s3.send(new GetBucketVersioningCommand({ Bucket: env.S3_BUCKET }))).Status;
    }
    for (const name of TABLE_NAMES) {
      phase = `create-table:${name}`;
      const schema = TABLE_SCHEMAS[name];
      const table = prefix + name;
      try {
        await base.send(new CreateTableCommand({
          TableName: table, KeySchema: schema.keySchema, AttributeDefinitions: schema.attributeDefinitions,
          ...(schema.globalSecondaryIndexes ? { GlobalSecondaryIndexes: schema.globalSecondaryIndexes } : {}), BillingMode: "PAY_PER_REQUEST",
        }));
      } catch (error) {
        // A transport failure may hide a successful create. Never clean up an
        // explicit already-existing resource; otherwise this nonce is ours.
        if ((error as Error).name !== "ResourceInUseException") created.push(table);
        throw error;
      }
      created.push(table);
      phase = `wait-table:${name}`;
      await waitUntilTableExists({ client: base, maxWaitTime: 60, minDelay: 1, maxDelay: 3 }, { TableName: table });
      // Real YDB control-plane limits are lower than DynamoDB Local. Avoid
      // consuming the whole database's schema-operation quota in a burst.
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    phase = "start-servers";
    const shared = { ...env, YDB_TABLE_PREFIX: prefix, S3_KEY_PREFIX: objectPrefix, JWT_SECRET: randomBytes(32).toString("hex") };
    result = await withStandaloneServer((one: string) => withStandaloneServer(async (two: string) => {
      phase = "http-workload";
      const report = await exerciseServer([one, two], { users: 3, devices: 3, writes: 4 });
      // Independent evidence from the exact scratch tables, not merely two
      // successful HTTP processes which could share a misconfigured database.
      const readback = DynamoDBDocumentClient.from(base);
      phase = "database-readback";
      for (const id of report.syntheticAccountIds) {
        const account = (await readback.send(new GetCommand({ TableName: prefix + "users", Key: { id }, ConsistentRead: true }))).Item;
        assert.ok(account, "Synthetic account is missing from its isolated table");
        assert.equal(account.id, id);
        assert.ok(String(account.email).endsWith("@rnr-load.invalid"), "Unexpected account in isolated readback");
        const manifest = (await readback.send(new GetCommand({ TableName: prefix + "states", Key: { id: `owned-manifest:${id}:notes` }, ConsistentRead: true }))).Item;
        assert.ok(manifest, "Owner manifest is missing from its isolated table");
        assert.equal(manifest.format, "owned-v1");
        assert.equal(manifest.ownerId, id);
        assert.equal(manifest.table, "notes");
        assert.ok(manifest.rowCount >= report.devicesPerUser * report.writesPerDevice);
        assert.ok(Array.isArray(manifest.chunks) && manifest.chunks.length > 0);
      }
      if (s3 && env.S3_BUCKET) {
        phase = "s3-readback";
        // HTTP upload/download can succeed through database fallback. Claim
        // S3 verification only after independent object bytes readback.
        assert.ok(typeof report.uploadedBlobId === "string" && /^[a-f0-9]{64}$/.test(report.uploadedBlobId));
        const key = objectPrefix + report.uploadedBlobId;
        const head = await s3.send(new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
        assert.equal(head.ContentLength, report.uploadedBlobBytes, "S3 object size differs from uploaded data");
        assert.equal(head.ContentType, "image/png");
        const object = await s3.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
        assert.ok(object.Body, "Uploaded object is missing from isolated S3 prefix");
        const bytes = await object.Body.transformToByteArray();
        assert.equal(bytes.byteLength, report.uploadedBlobBytes);
        assert.equal(object.ContentType, "image/png");
        assert.equal(createHash("sha256").update(bytes).digest("hex"), report.uploadedBlobSha256, "S3 object integrity check failed");
      }
      return { mode, backend: endpoint.hostname === "127.0.0.1" || endpoint.hostname === "localhost" ? "dynamodb-local-http" : "remote-document-api", blobBackend: env.S3_BUCKET ? "s3" : "chunked-database", s3Readback: env.S3_BUCKET ? "verified" : "not-requested", namespace: prefix, namespaceReadback: "verified", ...report };
    }, shared), shared);
  } catch (error) { failure = error; }
  finally {
    if (s3 && env.S3_BUCKET) {
      try {
        if (versioned) {
          for (let attempt = 0; ; attempt++) {
            assert.ok(attempt < 20, "Unexpected number of test object versions");
            const page = await s3.send(new ListObjectVersionsCommand({ Bucket: env.S3_BUCKET, Prefix: objectPrefix }));
            const objects = [...page.Versions ?? [], ...page.DeleteMarkers ?? []].map(item => ({ Key: item.Key!, VersionId: item.VersionId! }));
            assert.ok(objects.every(item => item.Key.startsWith(objectPrefix) && item.VersionId), "Refusing cleanup outside test prefix");
            if (!objects.length) break;
            const deleted = await s3.send(new DeleteObjectsCommand({ Bucket: env.S3_BUCKET, Delete: { Objects: objects } }));
            if (deleted.Errors?.length) throw new Error("Some test object versions could not be removed");
          }
        }
        if (!versioned) {
          let token: string | undefined;
          do {
            const page = await s3.send(new ListObjectsV2Command({ Bucket: env.S3_BUCKET, Prefix: objectPrefix, ContinuationToken: token }));
            const keys = (page.Contents ?? []).map(item => item.Key!).filter(Boolean);
            assert.ok(keys.every(key => key.startsWith(objectPrefix)), "Refusing cleanup outside test prefix");
            if (keys.length) {
              const deleted = await s3.send(new DeleteObjectsCommand({ Bucket: env.S3_BUCKET, Delete: { Objects: keys.map(Key => ({ Key })) } }));
              if (deleted.Errors?.length) throw new Error("Some test objects could not be removed");
            }
            token = page.NextContinuationToken;
          } while (token);
        }
        // Do not create fresh delete markers after version cleanup. Verify
        // both namespaces are empty before reporting successful cleanup.
        const remaining = await s3.send(new ListObjectsV2Command({ Bucket: env.S3_BUCKET, Prefix: objectPrefix, MaxKeys: 1 }));
        assert.equal(remaining.Contents?.length ?? 0, 0, "Test objects remain after cleanup");
        if (versioned) {
          const versions = await s3.send(new ListObjectVersionsCommand({ Bucket: env.S3_BUCKET, Prefix: objectPrefix, MaxKeys: 1 }));
          assert.equal((versions.Versions?.length ?? 0) + (versions.DeleteMarkers?.length ?? 0), 0, "Test object versions remain after cleanup");
        }
      } catch { cleanupFailures.push(`S3 test prefix ${objectPrefix}`); }
      finally { s3.destroy(); }
    }
    for (const table of created.toReversed()) {
      try {
        assert.ok(table.startsWith(prefix) && (TABLE_NAMES as readonly string[]).includes(table.slice(prefix.length)));
        await base.send(new DeleteTableCommand({ TableName: table }));
        await waitUntilTableNotExists({ client: base, maxWaitTime: 60, minDelay: 1, maxDelay: 3 }, { TableName: table });
      } catch (error) { if ((error as Error).name !== "ResourceNotFoundException") cleanupFailures.push(table); }
    }
    try {
      let cursor: string | undefined;
      do {
        const page = await base.send(new ListTablesCommand({ ExclusiveStartTableName: cursor }));
        cleanupFailures.push(...(page.TableNames ?? []).filter(table => table.startsWith(prefix)));
        cursor = page.LastEvaluatedTableName;
      } while (cursor);
    } catch { cleanupFailures.push(`Could not verify removal of ${prefix}`); }
    base.destroy();
  }
  if (cleanupFailures.length) throw new Error(`Test cleanup incomplete: ${cleanupFailures.join(", ")}`);
  if (failure) {
    const name = failure instanceof Error && /^[A-Za-z][A-Za-z0-9]*$/.test(failure.name) ? failure.name : "ServiceError";
    throw new Error(`Cloud verification failed during ${phase}: ${name}; cleanup=complete; namespace=${prefix}`);
  }
  return { ...(result as Record<string, unknown>), cleanup: "complete" };
}

async function main() {
  try {
    if (process.argv.slice(2).some(argument => !["--run", "--check"].includes(argument))) throw new Error("Use --check (read only) or --run (isolated scratch resources)");
    console.log(JSON.stringify(await verifyCloud(testEnvironment(), process.argv.includes("--run") ? "run" : "check"), null, 2));
  } catch (error) {
    // SDK exceptions can contain signed request details. Report only known-safe diagnostics.
    const message = error instanceof Error && /^(Missing |Use |Test cleanup incomplete:|Cloud verification failed during |Refusing |An isolated)/.test(error.message) ? error.message : (error as Error).name || "CloudVerificationFailed";
    console.error(message);
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
