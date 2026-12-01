import assert from 'node:assert/strict';
import { createHash, randomBytes, createCipheriv, createDecipheriv, hkdfSync } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { DynamoDBClient, DescribeTableCommand, ScanCommand, CreateTableCommand, PutItemCommand, DeleteTableCommand,
  waitUntilTableExists, waitUntilTableNotExists, type AttributeValue } from '@aws-sdk/client-dynamodb';
import { S3Client, GetBucketAclCommand, GetBucketPolicyCommand, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { TABLE_NAMES } from '../lib/schema';

type Row = Record<string, AttributeValue>;
type Env = Record<string, string>;
export const BACKUP_BUCKET = process.env.RNR_BACKUP_BUCKET || '';
export const sha = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex');

const MAGIC = Buffer.from('RNRBACKUP1');
const KEY_CONTEXT = 'roll-and-rune/production-backup/v1';
/** Old revision retains JWT_SECRET in cloud configuration. Domain separation means
 * the derived backup key cannot be used to sign sessions. Keep that revision until
 * the backup is re-encrypted with another retained recovery key. */
export function seal(data: Uint8Array, secret: string): Buffer {
  assert.ok(secret.length >= 32, 'Recovery secret is too short');
  const salt = randomBytes(32), iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(hkdfSync('sha256', secret, salt, KEY_CONTEXT, 32)), iv);
  cipher.setAAD(MAGIC);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), encrypted]);
}
export function unseal(data: Uint8Array, secret: string): Buffer {
  const bytes = Buffer.from(data), n = MAGIC.length;
  assert.ok(bytes.length >= n + 60 && bytes.subarray(0, n).equals(MAGIC), 'Invalid encrypted backup');
  const key = Buffer.from(hkdfSync('sha256', secret, bytes.subarray(n, n + 32), KEY_CONTEXT, 32));
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(n + 32, n + 44));
  decipher.setAAD(MAGIC); decipher.setAuthTag(bytes.subarray(n + 44, n + 60));
  return Buffer.concat([decipher.update(bytes.subarray(n + 60)), decipher.final()]);
}

/** Preserve DynamoDB numbers as strings and binaries as explicit tagged values. */
export function encode(value: unknown): unknown {
  if (value instanceof Uint8Array) return { __rnr_binary__: Buffer.from(value).toString('base64') };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => {
    const item = encode(v);
    return [k, ['SS', 'NS', 'BS'].includes(k) && Array.isArray(item) ? item.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : item];
  }));
  return value;
}
export function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 1 && entries[0][0] === '__rnr_binary__' && typeof entries[0][1] === 'string') return Buffer.from(entries[0][1], 'base64');
    return Object.fromEntries(entries.map(([k, v]) => [k, decode(v)]));
  }
  return value;
}
export const rowHash = (row: Row) => sha(JSON.stringify(encode(row)));
export const collectionHash = (hashes: string[]) => sha([...hashes].sort().join('\n'));

export function clients(env: Env) {
  assert.ok(env.YDB_ENDPOINT && env.YDB_ACCESS_KEY_ID && env.YDB_SECRET_ACCESS_KEY && env.S3_BUCKET, 'Incomplete production storage configuration');
  return {
    db: new DynamoDBClient({ endpoint: env.YDB_ENDPOINT, region: env.YDB_REGION || 'ru-central1', maxAttempts: 8,
      credentials: { accessKeyId: env.YDB_ACCESS_KEY_ID, secretAccessKey: env.YDB_SECRET_ACCESS_KEY } }),
    s3: new S3Client({ endpoint: env.S3_ENDPOINT || 'https://storage.yandexcloud.net', region: env.S3_REGION || 'ru-central1',
      forcePathStyle: true, maxAttempts: 8, credentials: { accessKeyId: env.S3_ACCESS_KEY_ID || env.YDB_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY || env.YDB_SECRET_ACCESS_KEY } }),
  };
}

export async function verifyPrivateStorage(s3: S3Client, env: Env, prefix: string) {
  assert.ok(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(BACKUP_BUCKET), 'RNR_BACKUP_BUCKET is required');
  const acl = await s3.send(new GetBucketAclCommand({ Bucket: BACKUP_BUCKET }));
  assert.ok((acl.Grants ?? []).every(g => acl.Owner?.ID && g.Grantee?.Type === 'CanonicalUser' && g.Grantee.ID === acl.Owner.ID), 'Backup ACL is not private');
  try {
    const policy = await s3.send(new GetBucketPolicyCommand({ Bucket: BACKUP_BUCKET }));
    assert.ok(!policy.Policy, 'Unexpected backup policy');
  } catch (e) {
    if (!['NoSuchBucketPolicy', 'AccessDenied'].includes((e as Error).name)) throw e;
    if ((e as Error).name === 'AccessDenied') console.log(JSON.stringify({ backupPolicyReadable: false, encryptedBackupRequired: true }));
  }
  const key = `${prefix}/private-probe`;
  await putVerified(s3, key, randomBytes(32), env.JWT_SECRET);
  for (const suffix of [`/${key}`, '?list-type=2', '?acl']) {
    const result = await fetch(`${(env.S3_ENDPOINT || 'https://storage.yandexcloud.net').replace(/\/$/, '')}/${BACKUP_BUCKET}${suffix}`,
      { redirect: 'error', signal: AbortSignal.timeout(30000) });
    await result.body?.cancel();
    assert.equal(result.status, 403, 'Anonymous backup access must be denied');
  }
}

async function putVerified(s3: S3Client, key: string, data: Uint8Array, secret: string) {
  const encrypted = seal(data, secret);
  await s3.send(new PutObjectCommand({ Bucket: BACKUP_BUCKET, Key: key, Body: encrypted, ACL: 'private', ContentType: 'application/octet-stream' }));
  const read = await s3.send(new GetObjectCommand({ Bucket: BACKUP_BUCKET, Key: key }));
  const bytes = await read.Body?.transformToByteArray();
  assert.ok(bytes && bytes.length === encrypted.length && sha(bytes) === sha(encrypted), 'Encrypted backup readback mismatch');
  const clear = unseal(bytes, secret);
  assert.ok(clear.length === data.length && sha(clear) === sha(data), 'Backup decryption mismatch');
  return clear;
}

export async function scanHashes(db: DynamoDBClient, table: string) {
  const hashes: string[] = [];
  let cursor: Row | undefined;
  do {
    const page = await db.send(new ScanCommand({ TableName: table, ConsistentRead: true, ExclusiveStartKey: cursor }));
    hashes.push(...(page.Items ?? []).map(rowHash));
    cursor = page.LastEvaluatedKey;
  } while (cursor && Object.keys(cursor).length);
  return { rows: hashes.length, sha256: collectionHash(hashes) };
}

/** Caller must have drained all production writers. Restores every table to a
 * random scratch table, verifies a full scan, then deletes only that scratch table.
 * A complete manifest is published only after both data and restore checks pass.
 */
export async function backupProduction(env: Env, prefix: string) {
  const { db, s3 } = clients(env);
  const manifest: { format: string; createdAt: string; tables: unknown[]; objects: unknown[] } = {
    format: 'rnr-production-backup-v1', createdAt: new Date().toISOString(), tables: [], objects: [],
  };
  try {
    await verifyPrivateStorage(s3, env, prefix);
    for (const name of TABLE_NAMES) {
      const source = (env.YDB_TABLE_PREFIX || '') + name;
      const schema = (await db.send(new DescribeTableCommand({ TableName: source }))).Table;
      assert.ok(schema?.KeySchema?.length && schema.AttributeDefinitions?.length, 'Missing table schema');
      const scratch = `rnr_restore_${randomBytes(12).toString('hex')}_${name}`;
      const keyNames = new Set(schema.KeySchema.map(k => k.AttributeName));
      let cleanup = true;
      const pages: { key: string; sha256: string; rows: number }[] = [];
      const hashes: string[] = [];
      try {
        try {
          await db.send(new CreateTableCommand({ TableName: scratch, KeySchema: schema.KeySchema,
            AttributeDefinitions: schema.AttributeDefinitions.filter(a => keyNames.has(a.AttributeName)), BillingMode: 'PAY_PER_REQUEST' }));
        } catch (e) { if ((e as Error).name === 'ResourceInUseException') cleanup = false; throw e; }
        await waitUntilTableExists({ client: db, maxWaitTime: 90, minDelay: 1, maxDelay: 3 }, { TableName: scratch });
        let cursor: Row | undefined;
        do {
          const page = await db.send(new ScanCommand({ TableName: source, ConsistentRead: true, ExclusiveStartKey: cursor }));
          const items = page.Items ?? [];
          const bytes = Buffer.from(JSON.stringify(encode(items)));
          const key = `${prefix}/tables/${name}/${pages.length}.json.gz.enc`;
          const saved = await putVerified(s3, key, gzipSync(bytes), env.JWT_SECRET);
          const restored = decode(JSON.parse(gunzipSync(saved).toString('utf8'))) as Row[];
          for (const item of restored) await db.send(new PutItemCommand({ TableName: scratch, Item: item }));
          hashes.push(...items.map(rowHash));
          pages.push({ key, sha256: sha(bytes), rows: items.length });
          cursor = page.LastEvaluatedKey;
        } while (cursor && Object.keys(cursor).length);
        const expected = { rows: hashes.length, sha256: collectionHash(hashes) };
        assert.deepEqual(await scanHashes(db, scratch), expected, 'Backup restoration differs from source');
        assert.deepEqual(await scanHashes(db, source), expected, 'Source changed during backup');
        manifest.tables.push({ name, source, schema: { KeySchema: schema.KeySchema, AttributeDefinitions: schema.AttributeDefinitions,
          GlobalSecondaryIndexes: schema.GlobalSecondaryIndexes, LocalSecondaryIndexes: schema.LocalSecondaryIndexes }, ...expected, pages });
        console.log(JSON.stringify({ backupTable: name, ...expected, restoredAndVerified: true }));
      } finally {
        if (cleanup) {
          try { await db.send(new DeleteTableCommand({ TableName: scratch })); }
          catch (e) { if ((e as Error).name !== 'ResourceNotFoundException') throw e; }
          await waitUntilTableNotExists({ client: db, maxWaitTime: 90, minDelay: 1, maxDelay: 3 }, { TableName: scratch });
        }
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    let token: string | undefined;
    do {
      const page = await s3.send(new ListObjectsV2Command({ Bucket: env.S3_BUCKET, Prefix: env.S3_KEY_PREFIX || 'blobs/', ContinuationToken: token }));
      for (const item of page.Contents ?? []) {
        assert.ok(item.Key, 'Missing object key');
        assert.ok((item.Size ?? 0) <= 100 * 1024 * 1024, 'Object exceeds backup memory bound');
        const original = await s3.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: item.Key }));
        const bytes = await original.Body?.transformToByteArray();
        assert.ok(bytes && bytes.length === item.Size, 'Source object size mismatch');
        const key = `${prefix}/objects/${Buffer.from(item.Key).toString('base64url')}`;
        await putVerified(s3, key, bytes, env.JWT_SECRET);
        manifest.objects.push({ bucket: env.S3_BUCKET, sourceKey: item.Key, key, bytes: bytes.length,
          sha256: sha(bytes), contentType: original.ContentType, metadata: original.Metadata });
      }
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
      assert.ok(!page.IsTruncated || token, 'Missing object continuation');
    } while (token);
    const body = Buffer.from(JSON.stringify(manifest));
    await putVerified(s3, `${prefix}/complete.json.enc`, body, env.JWT_SECRET);
    console.log(JSON.stringify({ backupComplete: true, bucket: BACKUP_BUCKET, prefix, tables: manifest.tables.length,
      objects: manifest.objects.length, manifestSha256: sha(body) }));
    return { bucket: BACKUP_BUCKET, prefix, manifestSha256: sha(body) };
  } finally { db.destroy(); s3.destroy(); }
}
