import { describe, expect, it } from 'vitest';
import { revisionRequest, verifyMigration, MAINTENANCE_CODE } from '../scripts/production-rollout';
import { runInNewContext } from 'node:vm';

const old = { id: 'old', containerId: 'container-test', status: 'ACTIVE',
  resources: { memory: '536870912', cores: '1' }, executionTimeout: '30s', concurrency: '4', serviceAccountId: 'service',
  image: { imageUrl: 'old', imageDigest: 'old', environment: { JWT_SECRET: 'private', YDB_ENDPOINT: 'private' } },
  secrets: [{ id: 'lockbox' }], mounts: [{ mountPointPath: 'data' }], logOptions: { disabled: false },
};
const target = { containerId: old.containerId, image: 'registry.invalid/image@sha256:' + 'a'.repeat(64) };
describe('production cutover safeguards', () => {
  it('preserves production settings while removing storage credentials from maintenance', () => {
    const live = revisionRequest(old, false, 'live', target);
    expect(live.imageSpec).toMatchObject({ environment: old.image.environment });
    expect(live.resources).toEqual(old.resources);
    expect(live.secrets).toEqual(old.secrets);
    const frozen = revisionRequest(old, true, 'freeze', target);
    expect(frozen.imageSpec).toMatchObject({ environment: { NODE_ENV: 'production' }, command: { command: ['node'] } });
    expect((frozen.imageSpec as { environment: Record<string, string> }).environment).not.toHaveProperty('PORT');
    expect(JSON.stringify(frozen)).not.toContain('private');
    expect(frozen).not.toHaveProperty('mounts');
    expect(frozen).not.toHaveProperty('secrets');
    expect(() => revisionRequest({ ...old, containerId: 'another' }, false, 'live', target)).toThrow();
    expect(() => revisionRequest({ ...old, image: { ...old.image, command: { command: ['custom'] } } }, false, 'live', target)).toThrow();
  });
  it('blocks every request including OAuth, reads, deletes and preflight without loading the app', () => {
    type Handler = (req: { method: string; url: string; resume(): void }, res: { writeHead(status: number, headers: Record<string, string>): void; end(body: string): void }) => void;
    let handler: Handler | undefined;
    runInNewContext(MAINTENANCE_CODE, { process: { env: { PORT: '8080' } }, require(name: string) {
      expect(name).toBe('node:http');
      return { createServer(callback: Handler) { handler = callback; return { listen() {} }; } };
    } });
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      for (const url of ['/api/health', '/api/state', '/api/auth/yandex/callback', '/']) {
        let status = 0, body = '';
        handler!({ method, url, resume() {} }, { writeHead(value, headers) { status = value; expect(headers['Cache-Control']).toBe('no-store'); }, end(value) { body = value; } });
        expect(status).toBe(503);
        expect(JSON.parse(body).maintenance).toBe('owned-v1-cutover');
      }
    }
  });
  it('rejects missing manifests, missing owners and changed data after migration', () => {
    const collections = ['characters', 'inventory', 'notes', 'character_history', 'equipment', 'change_logs']
      .map(table => ({ table, rows: 1, bytes: 42, alreadyMigrated: false, sha256: 'a'.repeat(64) }));
    const before = [{ ownerHash: 'owner', collections }];
    const after = [{ ownerHash: 'owner', collections: collections.map(c => ({ ...c, alreadyMigrated: true })) }];
    expect(() => verifyMigration(before, after)).not.toThrow();
    expect(() => verifyMigration(before, before)).toThrow();
    expect(() => verifyMigration(before, [])).toThrow();
    after[0].collections[0].sha256 = 'b'.repeat(64);
    expect(() => verifyMigration(before, after)).toThrow();
  });
});
