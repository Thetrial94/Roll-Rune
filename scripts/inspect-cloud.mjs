// Read-only inventory. Never serialize a whole cloud response: revisions contain secrets.
const token = process.env.YC_IAM_TOKEN;
const folder = process.env.YC_FOLDER_ID;
if (!token || !folder) throw new Error('Cloud identity is missing');
const base = 'https://serverless-containers.api.cloud.yandex.net/containers/v1/';
async function get(url) {
  const response = await fetch(url, { redirect: 'error',
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Cloud GET failed: HTTP ${response.status}`);
  return response.json();
}
async function list(path, key) {
  const result = [];
  let pageToken = '';
  do {
    const data = await get(`${base}${path}&pageSize=100&pageToken=${encodeURIComponent(pageToken)}`);
    result.push(...(data[key] ?? []));
    pageToken = data.nextPageToken ?? '';
  } while (pageToken);
  return result;
}
try {
  const containers = await list(`containers?folderId=${encodeURIComponent(folder)}`, 'containers');
  const matches = containers.filter(c => c.name === 'roll-and-rune');
  if (matches.length !== 1) throw new Error(`Expected one application container, found ${matches.length}`);
  const c = matches[0];
  console.log(JSON.stringify({ container: { id: c.id, name: c.name, status: c.status, url: c.url } }));
  const revisions = await list(`revisions?containerId=${encodeURIComponent(c.id)}`, 'revisions');
  console.log(JSON.stringify({ revisions: revisions.map(r => ({
    id: r.id, status: r.status, createdAt: r.createdAt, imageUrl: r.image?.imageUrl,
    imageDigest: r.image?.imageDigest, resources: r.resources,
    executionTimeout: r.executionTimeout, concurrency: r.concurrency,
    environmentNames: Object.keys(r.image?.environment ?? {}).sort(),
    hasCustomCommand: Boolean(r.image?.command?.command?.length),
    hasCustomArgs: Boolean(r.image?.args?.args?.length),
    secretCount: r.secrets?.length ?? 0, mountCount: r.storageMounts?.length ?? 0,
    connectivityConfigured: Boolean(r.connectivity?.networkId),
  })) }));
  const active = revisions.filter(r => r.status === 'ACTIVE');
  if (active.length !== 1) throw new Error(`Expected one active revision, found ${active.length}`);
  const bucketName = active[0].image?.environment?.S3_BUCKET;
  if (bucketName) {
    try {
      const b = await get(`https://storage.api.cloud.yandex.net/storage/v1/buckets/${encodeURIComponent(bucketName)}?view=VIEW_FULL`);
      console.log(JSON.stringify({ applicationBucket: {
        name: b.name, anonymousAccessFlags: b.anonymousAccessFlags,
        versioning: b.versioning, hasPolicy: Boolean(b.policy),
        grantTypes: (b.acl?.grants ?? []).map(g => ({ type: g.grantType, permission: g.permission })),
      } }));
    } catch (e) { console.log(JSON.stringify({ bucketInspection: e.message })); }
  } else console.log(JSON.stringify({ applicationBucket: null }));
} catch (e) {
  // Error messages above contain only our fixed text and status/counts.
  console.error(e instanceof Error && /^(Cloud GET|Expected)/.test(e.message) ? e.message : 'Cloud inspection failed');
  process.exitCode = 1;
}
