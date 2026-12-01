/** Preparation only: reads production metadata/counts and creates a private backup bucket.
 * Does not stop the server, change its revision, or write application tables/objects.
 */
import { randomBytes } from 'node:crypto';
import { DynamoDBClient, DescribeTableCommand, ScanCommand, type AttributeValue } from '@aws-sdk/client-dynamodb';
import { S3Client, CreateBucketCommand, GetBucketAclCommand, GetBucketPolicyCommand, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { TABLE_NAMES } from '../lib/schema';

let phase = 'identity';
async function main() {
  if (!process.env.YC_IAM_TOKEN) throw new Error('MissingIdentity');
  const expectedRevision = process.env.RNR_EXPECTED_REVISION;
  const containerId = process.env.RNR_CONTAINER_ID;
  if (!expectedRevision || !containerId) throw new Error('MissingRolloutConfiguration');
  phase = 'read-active-revision';
  const response = await fetch(`https://serverless-containers.api.cloud.yandex.net/containers/v1/revisions/${encodeURIComponent(expectedRevision)}`, {
    redirect: 'error', headers: { Authorization: `Bearer ${process.env.YC_IAM_TOKEN}` }, signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`CloudHTTP${response.status}`);
  const revision = await response.json();
  if (revision.status !== 'ACTIVE' || revision.containerId !== containerId) throw new Error('ActiveRevisionChanged');
  const env = revision.image.environment as Record<string, string>;
  for (const key of ['YDB_ENDPOINT', 'YDB_ACCESS_KEY_ID', 'YDB_SECRET_ACCESS_KEY', 'S3_BUCKET']) {
    if (!env[key]) throw new Error('MissingConfiguration');
  }
  const db = new DynamoDBClient({ endpoint: env.YDB_ENDPOINT, region: env.YDB_REGION || 'ru-central1', maxAttempts: 8,
    credentials: { accessKeyId: env.YDB_ACCESS_KEY_ID, secretAccessKey: env.YDB_SECRET_ACCESS_KEY } });
  for (const name of TABLE_NAMES) {
    phase = `count-table:${name}`;
    const table = (env.YDB_TABLE_PREFIX || '') + name;
    try { await db.send(new DescribeTableCommand({ TableName: table })); }
    catch (e) {
      if ((e as Error).name !== 'ResourceNotFoundException') throw e;
      console.log(JSON.stringify({ table: name, exists: false })); continue;
    }
    let rows = 0;
    let cursor: Record<string, AttributeValue> | undefined;
    do {
      const page = await db.send(new ScanCommand({ TableName: table, Select: 'COUNT', ConsistentRead: true, ExclusiveStartKey: cursor }));
      rows += page.Count ?? 0; cursor = page.LastEvaluatedKey;
    } while (cursor && Object.keys(cursor).length);
    console.log(JSON.stringify({ table: name, exists: true, rows }));
  }
  const s3 = new S3Client({ endpoint: env.S3_ENDPOINT || 'https://storage.yandexcloud.net', region: env.S3_REGION || 'ru-central1',
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID || env.YDB_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY || env.YDB_SECRET_ACCESS_KEY },
    maxAttempts: 1, forcePathStyle: true });
  phase = 'read-application-bucket-acl';
  try {
    const acl = await s3.send(new GetBucketAclCommand({ Bucket: env.S3_BUCKET }));
    console.log(JSON.stringify({ applicationBucketAcl: (acl.Grants ?? []).map(g => ({ type: g.Grantee?.Type, permission: g.Permission, publicGroup: g.Grantee?.URI?.includes('AllUsers') ?? false })) }));
  } catch (e) { console.log(JSON.stringify({ applicationBucketAcl: 'unavailable', status: (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode })); }
  // Random dedicated bucket: no existing user bucket can be mistaken for our destination.
  const bucket = process.env.RNR_BACKUP_BUCKET || `rnr-backup-${randomBytes(12).toString('hex')}`;
  phase = 'create-private-backup-bucket';
  console.log(JSON.stringify({ backupCandidate: bucket }));
  try { await s3.send(new CreateBucketCommand({ Bucket: bucket, ACL: 'private' })); }
  catch (e) { if ((e as Error).name !== 'BucketAlreadyOwnedByYou') throw e; }
  phase = 'verify-backup-bucket-acl';
  const acl = await s3.send(new GetBucketAclCommand({ Bucket: bucket }));
  // Yandex represents a private bucket with an empty ACL; the owner has implicit access.
  if ((acl.Grants ?? []).some(g => !acl.Owner?.ID || g.Grantee?.Type !== 'CanonicalUser' || g.Grantee.ID !== acl.Owner.ID)) {
    throw new Error('BackupAclNotPrivate');
  }
  phase = 'verify-backup-bucket-policy';
  try {
    const policy = await s3.send(new GetBucketPolicyCommand({ Bucket: bucket }));
    if (policy.Policy) throw new Error('UnexpectedBucketPolicy');
  } catch (e) {
    if (!['NoSuchBucketPolicy', 'AccessDenied'].includes((e as Error).name)) throw e;
    if ((e as Error).name === 'AccessDenied') console.log(JSON.stringify({ backupPolicyReadable: false, encryptedBackupRequired: true }));
  }
  phase = 'verify-backup-read-write-and-anonymous-denial';
  const key = `preflight/${randomBytes(12).toString('hex')}`;
  const probe = randomBytes(32).toString('hex');
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: probe, ACL: 'private', ContentType: 'text/plain' }));
  const read = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (await read.Body?.transformToString() !== probe) throw new Error('BackupReadbackMismatch');
  for (const suffix of [`/${key}`, '?list-type=2', '?acl']) {
    const url = `${(env.S3_ENDPOINT || 'https://storage.yandexcloud.net').replace(/\/$/, '')}/${bucket}${suffix}`;
    const anonymous = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
    await anonymous.body?.cancel();
    if (anonymous.status !== 403) throw new Error('AnonymousAccessNotDenied');
  }
  console.log(JSON.stringify({ backupBucket: bucket, privateAclVerified: true, anonymousAccessDenied: true, productionUnchanged: true }));
  db.destroy(); s3.destroy();
}
main().catch(e => {
  // SDK messages/response bodies can include request material; only emit classification.
  console.error(JSON.stringify({ failedPhase: phase, errorType: /^[A-Za-z0-9]+$/.test(e?.name) ? e.name : 'Error',
    status: e?.$metadata?.httpStatusCode, productionUnchanged: true }));
  process.exitCode = 1;
});
