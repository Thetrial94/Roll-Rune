/** One-time owned-v1 cutover. Default is preflight; --apply is explicit.
 * Cloud/environment responses stay in memory. Never print raw exceptions.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { backupProduction, clients, verifyPrivateStorage } from './production-backup';

const CONTAINER = process.env.RNR_CONTAINER_ID || '';
const OLD_REVISION = process.env.RNR_EXPECTED_REVISION || '';
const IMAGE = process.env.RNR_IMAGE_URL || '';
const BASE = 'https://serverless-containers.api.cloud.yandex.net/containers/v1/';
const PUBLIC = `https://${CONTAINER}.containers.yandexcloud.net`;
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const MAINTENANCE_CODE = `require('node:http').createServer((req,res)=>{req.resume();res.writeHead(503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Retry-After':'60','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type,Authorization,Idempotency-Key','Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS'});res.end(JSON.stringify({maintenance:'owned-v1-cutover',error:'Сервер обновляется. Повторите попытку через несколько минут.'}));}).listen(Number(process.env.PORT||8080),'0.0.0.0');`;
interface Revision extends Record<string, unknown> {
  id: string; containerId: string; status: string; description?: string;
  image: { imageUrl: string; imageDigest: string; environment: Record<string, string>; command?: { command?: string[] }; args?: { args?: string[] }; workingDir?: string };
  resources: unknown; executionTimeout: string; concurrency: string; serviceAccountId: string;
}
interface Operation { id: string; done?: boolean; error?: { code: number }; response?: { id: string } }
interface Migration { ownerHash: string; collections: { table: string; rows: number; bytes: number; alreadyMigrated: boolean; sha256: string }[] }
const hiddenValues = new Set<string>();
class CloudHttpError extends Error {
  constructor(readonly status: number) { super(`CloudHTTP${status}`); }
}
function safeCloudMessage(value: unknown): string {
  let text = typeof value === 'string' ? value : '';
  for (const secret of [...hiddenValues].filter(v => v.length >= 4).sort((a, b) => b.length - a.length)) text = text.split(secret).join('[REDACTED]');
  return text.replace(/(?:Bearer\s+|\b(?:t[01]\.|y[01]_|AQAD-))[^\s"']+/g, '[REDACTED]')
    .replace(/(https?:\/\/[^\s?"']+)\?[^\s"']+/g, '$1?<query-masked>').slice(0, 300);
}

export function revisionRequest(old: Revision, maintenance: boolean, description: string, target = { containerId: CONTAINER, image: IMAGE }) {
  assert.equal(old.containerId, target.containerId, 'Unexpected application container');
  assert.ok(!old.image.command?.command?.length && !old.image.args?.args?.length, 'Unexpected custom entrypoint');
  const result: Record<string, unknown> = { containerId: target.containerId, description };
  for (const key of ['resources', 'executionTimeout', 'serviceAccountId', 'concurrency', 'connectivity', 'provisionPolicy',
    'secrets', 'logOptions', 'scalingPolicy', 'storageMounts', 'mounts', 'runtime', 'metadataOptions', 'asyncInvocationConfig']) {
    if (old[key] !== undefined) result[key] = old[key];
  }
  result.imageSpec = { imageUrl: target.image,
    environment: maintenance ? { NODE_ENV: 'production' } : { ...old.image.environment },
    ...(old.image.workingDir ? { workingDir: old.image.workingDir } : {}),
    ...(maintenance ? { command: { command: ['node'] }, args: { args: ['-e', MAINTENANCE_CODE] } } : {}),
  };
  // Maintenance never receives database credentials, mounted storage, or Lockbox secrets.
  if (maintenance) for (const key of ['secrets', 'storageMounts', 'mounts']) delete result[key];
  return result;
}

async function cloud<T>(url: string, payload?: unknown): Promise<T> {
  const response = await fetch(url, { method: payload === undefined ? 'GET' : 'POST', redirect: 'error',
    headers: { Authorization: `Bearer ${process.env.YC_IAM_TOKEN}`, 'Content-Type': 'application/json' },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }), signal: AbortSignal.timeout(45000) });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    console.error(JSON.stringify({ cloudHttpStatus: response.status, diagnostic: safeCloudMessage(body.message) }));
    throw new CloudHttpError(response.status);
  }
  return response.json();
}
async function revisions() {
  const all: Revision[] = [];
  let token = '';
  do {
    const data = await cloud<{ revisions?: Revision[]; nextPageToken?: string }>(`${BASE}revisions?containerId=${CONTAINER}&pageSize=100&pageToken=${encodeURIComponent(token)}`);
    all.push(...(data.revisions ?? [])); token = data.nextPageToken ?? '';
  } while (token);
  return all;
}
async function active() {
  const current = (await revisions()).filter(r => r.status === 'ACTIVE');
  assert.equal(current.length, 1, 'Expected one active revision');
  return current[0];
}
async function finish(operation: Operation) {
  console.log(JSON.stringify({ cloudOperation: operation.id }));
  for (let count = 0; !operation.done && count < 120; count++) {
    await pause(5000);
    operation = await cloud<Operation>(`https://operation.api.cloud.yandex.net/operations/${operation.id}`);
  }
  assert.ok(operation.done && !operation.error, 'Cloud operation did not succeed');
}
async function deploy(old: Revision, maintenance: boolean, description: string) {
  // A lost response must not trigger a second deployment. Reconcile by unique description.
  try { await finish(await cloud<Operation>(`${BASE}revisions:deploy`, revisionRequest(old, maintenance, description))); }
  catch (error) {
    if (error instanceof CloudHttpError && error.status >= 400 && error.status < 500 && ![408, 429].includes(error.status)) throw error;
    for (let count = 0; count < 60; count++) {
      const observed = (await revisions()).filter(r => r.description === description);
      if (observed.length === 1 && observed[0].status === 'ACTIVE') return observed[0];
      if (observed.some(r => r.status === 'FAILED')) throw new Error('RevisionFailed');
      await pause(5000);
    }
    throw new Error('DeploymentOutcomeUnconfirmed');
  }
  const revision = await active();
  assert.equal(revision.description, description, 'Active revision changed concurrently');
  assert.equal(revision.image.imageDigest, IMAGE.split('@')[1], 'Unexpected deployed digest');
  return revision;
}
async function rollback(revision: string) {
  await finish(await cloud<Operation>(`${BASE}containers/${CONTAINER}:rollback`, { revisionId: revision }));
  assert.equal((await active()).id, revision, 'Rollback not confirmed');
}
async function migration(env: Record<string, string>, apply: boolean): Promise<Migration[]> {
  const text = await new Promise<string>((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/migrate-owned-store.ts', ...(apply ? ['--apply'] : [])], {
      cwd: process.cwd(), env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', data => { output += data.toString(); });
    child.stderr.on('data', () => {});
    child.once('error', () => reject(new Error('MigrationProcessFailed')));
    child.once('exit', code => code === 0 ? resolve(output) : reject(new Error('MigrationFailed')));
  });
  const records = text.split(/\r?\n/).filter(line => line.startsWith('{')).map(line => JSON.parse(line));
  const owners = records.filter(record => record.ownerHash) as Migration[];
  assert.equal(owners.length, records.find(record => typeof record.owners === 'number')?.owners, 'Incomplete migration report');
  return owners;
}
export function verifyMigration(before: Migration[], after: Migration[]) {
  const normalized = (reports: Migration[]) => reports.map(r => ({ ownerHash: r.ownerHash,
    collections: r.collections.map(c => ({ table: c.table, rows: c.rows, sha256: c.sha256 })).sort((a, b) => a.table.localeCompare(b.table)),
  })).sort((a, b) => a.ownerHash.localeCompare(b.ownerHash));
  assert.deepEqual(normalized(after), normalized(before), 'Migrated data differs');
  assert.ok(after.every(r => r.collections.length === 6 && r.collections.every(c => c.alreadyMigrated && /^[a-f0-9]{64}$/.test(c.sha256))), 'Missing migrated manifest');
}
async function maintenanceCheck() {
  for (const [method, path] of [['GET', '/api/health'], ['POST', '/api/auth/token'], ['PUT', '/api/state'], ['GET', '/api/auth/yandex/callback']]) {
    let confirmed = false;
    for (let attempt = 0; attempt < 12; attempt++) {
      try {
        const response = await fetch(PUBLIC + path, { method, redirect: 'error', signal: AbortSignal.timeout(40000) });
        const body = await response.json().catch(() => ({}));
        confirmed = response.status === 503 && body.maintenance === 'owned-v1-cutover';
        console.log(JSON.stringify({ maintenanceProbe: path, attempt: attempt + 1, status: response.status, confirmed,
          diagnostic: confirmed ? undefined : safeCloudMessage(body.errorMessage ?? body.message ?? body.error) }));
        if (confirmed) break;
      } catch { console.log(JSON.stringify({ maintenanceProbe: path, attempt: attempt + 1, transportFailure: true })); }
      await pause(5000);
    }
    assert.ok(confirmed, 'Maintenance endpoint never became ready');
  }
}
async function health() {
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      const response = await fetch(`${PUBLIC}/api/health`, { redirect: 'error', signal: AbortSignal.timeout(40000) });
      const data = await response.json();
      if (response.status === 200 && data.status === 'ok' && data.database === 'ydb' && data.blobs === 's3') return;
    } catch { /* Retry only the read-only health request. */ }
    await pause(5000);
  }
  throw new Error('HealthCheckFailed');
}
async function main() {
  const apply = process.argv[2] === '--apply';
  assert.ok(process.argv.length <= 3 && (!process.argv[2] || apply), 'Use --apply or no arguments');
  assert.ok(process.env.YC_IAM_TOKEN, 'Cloud identity missing');
  assert.ok(CONTAINER && OLD_REVISION && /^cr\.yandex\/[^\s]+@sha256:[a-f0-9]{64}$/.test(IMAGE), 'Set RNR_CONTAINER_ID, RNR_EXPECTED_REVISION and a digest-pinned RNR_IMAGE_URL');
  hiddenValues.add(process.env.YC_IAM_TOKEN);
  let phase = 'preflight', maintenanceId: string | undefined, migrationStarted = false;
  const run = `owned-v1-${Date.now()}-${randomBytes(4).toString('hex')}`;
  try {
    const old = await active();
    assert.equal(old.id, OLD_REVISION, 'Active revision differs from approved baseline');
    const env = old.image.environment;
    for (const value of Object.values(env)) hiddenValues.add(value);
    assert.ok(env.JWT_SECRET?.length >= 32, 'Recovery secret is too short');
    const { db, s3 } = clients(env);
    try { await verifyPrivateStorage(s3, env, `preflight/${run}`); } finally { db.destroy(); s3.destroy(); }
    await migration(env, false);
    await health();
    console.log(JSON.stringify({ preflightPassed: true, run, apply, oldRevision: old.id, image: IMAGE }));
    if (!apply) return;
    phase = 'freeze';
    assert.equal((await active()).id, old.id, 'Active revision changed before freeze');
    maintenanceId = (await deploy(old, true, `${run}-maintenance`)).id;
    await maintenanceCheck();
    phase = 'drain';
    const drainSeconds = Math.max(180, Math.ceil(Number.parseFloat(old.executionTimeout) + 150));
    console.log(JSON.stringify({ maintenanceRevision: maintenanceId, drainSeconds }));
    for (let elapsed = 0; elapsed < drainSeconds; elapsed += 30) { await pause(30000); console.log(JSON.stringify({ drainingSeconds: elapsed + 30 })); }
    await maintenanceCheck();
    assert.equal((await active()).id, maintenanceId, 'Maintenance revision changed');
    phase = 'backup-and-restore-verification';
    const backup = await backupProduction(env, run);
    const before = await migration(env, false);
    phase = 'migrate';
    assert.equal((await active()).id, maintenanceId, 'Maintenance revision changed before migration');
    migrationStarted = true;
    await migration(env, true);
    const after = await migration(env, false);
    verifyMigration(before, after);
    console.log(JSON.stringify({ migrationVerified: true, owners: after.length, collections: after.reduce((sum, owner) => sum + owner.collections.length, 0) }));
    phase = 'activate';
    assert.equal((await active()).id, maintenanceId, 'Maintenance revision changed before activation');
    const live = await deploy(old, false, `${run}-live`);
    phase = 'verify-live';
    await health();
    const updateResponse = await fetch(`${PUBLIC}/updates/latest.json`, { redirect: 'error', signal: AbortSignal.timeout(40000) });
    assert.equal(updateResponse.status, 200);
    const update = await updateResponse.json();
    assert.equal(update.version, '1.156.0');
    assert.ok(Array.isArray(update.parts) && update.parts.length > 0);
    assert.equal((await active()).id, live.id, 'Live revision changed during verification');
    console.log(JSON.stringify({ deploymentComplete: true, revision: live.id, version: update.version, image: IMAGE,
      url: PUBLIC, backup, recoveryKeyRevision: OLD_REVISION, maintenanceRevision: maintenanceId }));
  } catch (e) {
    console.error(JSON.stringify({ failedPhase: phase, errorType: (e as Error).name,
      assertion: (e as Error).name === 'AssertionError' ? safeCloudMessage((e as Error).message) : undefined,
      cloudHttpStatus: e instanceof CloudHttpError ? e.status : undefined,
      migrationStarted, maintenanceRevision: maintenanceId ?? null }));
    if (maintenanceId) {
      // Old code is safe only before any migration attempt. After that, freeze with
      // the credential-free maintenance revision; never blindly restore old writers.
      try { await rollback(migrationStarted ? maintenanceId : OLD_REVISION); console.log(JSON.stringify({ recovery: migrationStarted ? 'maintenance-active' : 'old-revision-restored' })); }
      catch { console.error(JSON.stringify({ recovery: 'unconfirmed-manual-inspection-required' })); }
    }
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
