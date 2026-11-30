import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { withStandaloneServer } from "./server-fixture.mjs";

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const quantile = (values, fraction) => values.toSorted((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * fraction))] ?? 0;

/** Synthetic accounts only; caller owns the isolated database and its cleanup. */
export async function exerciseServer(bases, { users = 4, devices = 4, writes = 5, image = true } = {}) {
  for (const [label, value, max] of [["users", users, 20], ["devices", devices, 20], ["writes", writes, 100]]) {
    assert.ok(Number.isInteger(value) && value >= 1 && value <= max, `Invalid ${label}`);
  }
  let next = 0;
  const latencies = [];
  const statuses = {};
  const started = performance.now();
  async function request(url, token, body, method = body === undefined ? "GET" : "POST") {
    const time = performance.now();
    const response = await fetch(bases[next++ % bases.length] + url, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(method === "PUT" ? { "Idempotency-Key": randomUUID() } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(30_000),
    });
    statuses[response.status] = (statuses[response.status] ?? 0) + 1;
    const data = await response.json();
    latencies.push(performance.now() - time);
    return { status: response.status, data };
  }
  const key = "pfc-db:notes";
  async function snapshot(token) {
    for (let attempt = 0; attempt < 50; attempt++) {
      const result = await request(`/api/state?keys=${encodeURIComponent(key)}`, token);
      if (result.status === 503) { await pause(20 + attempt * 5); continue; }
      assert.equal(result.status, 200, "Reading a snapshot failed");
      return result.data.documents.find(document => document.key === key) ?? { version: 0, value: "{}" };
    }
    throw new Error("Reading a snapshot exhausted bounded retries");
  }
  const accounts = [];
  for (let index = 0; index < users; index++) {
    const credentials = { email: `${randomUUID()}@rnr-load.invalid`, password: randomBytes(20).toString("hex") };
    const registration = await request("/api/auth/register", null, credentials);
    assert.equal(registration.status, 201, "Synthetic account registration failed");
    const login = await request("/api/auth/token", null, credentials);
    assert.equal(login.status, 200, "Synthetic account token failed");
    accounts.push({ token: login.data.token, id: login.data.user.id, expected: new Set() });
  }
  await Promise.all(accounts.flatMap(account => Array.from({ length: devices }, async (_, device) => {
    for (let write = 0; write < writes; write++) {
      const id = randomUUID();
      const now = new Date().toISOString();
      const row = { id, userId: account.id, title: `device-${device}-${write}`, content: "synthetic ".repeat(64), createdAt: now, updatedAt: now };
      let saved = false;
      for (let attempt = 0; attempt < 50; attempt++) {
        const current = await snapshot(account.token);
        const rows = JSON.parse(current.value);
        rows[id] = row;
        const result = await request("/api/state", account.token, { key, value: JSON.stringify(rows), baseVersion: current.version }, "PUT");
        if (result.status === 409 || result.status === 503) { await pause(20 + attempt * 5 + device * 3); continue; }
        assert.equal(result.status, 200, "Concurrent write failed");
        saved = true;
        account.expected.add(id);
        break;
      }
      assert.ok(saved, "A writer exhausted bounded retries");
    }
  })));
  for (const account of accounts) {
    const rows = JSON.parse((await snapshot(account.token)).value);
    assert.deepEqual(new Set(Object.keys(rows)), account.expected, "No records may be lost, duplicated, or leaked across accounts");
    assert.equal(account.expected.size, devices * writes);
  }
  // Business routes must still handle collections larger than the separate
  // 256 KiB sync-document limit. Use valid individual notes (10,000 chars).
  const largeStarted = performance.now();
  const largeOwner = accounts[0];
  const largeNotes = [];
  for (let index = 0; index < 48; index++) {
    const note = { title: `Large collection ${index}`, content: `row-${index}:` + "界".repeat(9900) };
    const created = await request("/api/notes", largeOwner.token, note);
    assert.equal(created.status, 201, "Large collection append failed");
    largeNotes.push(created.data);
  }
  const edited = { ...largeNotes[0], content: "Edited: " + largeNotes[0].content };
  const updated = await request("/api/notes", largeOwner.token, edited, "PUT");
  assert.equal(updated.status, 200, "Editing a large collection failed");
  largeNotes[0] = updated.data;
  let largeCollectionBytes = 0;
  for (let process = 0; process < bases.length; process++) {
    const listing = await request("/api/notes", largeOwner.token);
    assert.equal(listing.status, 200, "Reading a large collection failed");
    assert.equal(listing.data.length, devices * writes + largeNotes.length);
    const byId = new Map(listing.data.map(note => [note.id, note]));
    for (const expected of largeNotes) assert.deepEqual(byId.get(expected.id), expected, "Large collection data changed across processes");
    largeCollectionBytes = Buffer.byteLength(JSON.stringify(listing.data));
    assert.ok(largeCollectionBytes > 1024 * 1024, "Fixture must exercise multi-chunk storage above 1 MiB");
  }
  const largeCollectionMs = Math.round(performance.now() - largeStarted);
  const largeValue = JSON.stringify({ campaigns: [{ id: randomUUID(), title: "Synthetic large campaign", notes: [{ id: randomUUID(), content: "x".repeat(96 * 1024) }] }] });
  const big = await request("/api/state", accounts[0].token, { key: "rnr-gm", value: largeValue, baseVersion: 0 }, "PUT");
  assert.equal(big.status, 200, "Large document write failed");
  const bigRead = await request("/api/state?keys=rnr-gm", accounts[0].token);
  assert.equal(bigRead.data.documents[0].value, largeValue);
  let uploadedBlobId, uploadedBlobSha256;
  let uploadedBlobBytes = 0;
  if (image) {
    const bytes = randomBytes(600 * 1024);
    const dataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    const uploaded = await request("/api/blobs", accounts[0].token, { dataUrl });
    assert.equal(uploaded.status, 201, "Maximum-sized image upload failed");
    const downloaded = await request(`/api/blobs/${uploaded.data.id}`, accounts[0].token);
    assert.equal(downloaded.status, 200);
    assert.equal(downloaded.data.dataUrl, dataUrl, "Image changed while stored or transported");
    uploadedBlobId = uploaded.data.id;
    uploadedBlobBytes = bytes.length;
    uploadedBlobSha256 = createHash("sha256").update(bytes).digest("hex");
  }
  const report = {
    syntheticAccountIds: accounts.map(account => account.id),
    uploadedBlobId, uploadedBlobBytes, uploadedBlobSha256,
    users, devicesPerUser: devices, writesPerDevice: writes, confirmedRows: users * devices * writes,
    requests: latencies.length, statuses,
    durationMs: Math.round(performance.now() - started),
    latencyMs: { p50: Math.round(quantile(latencies, 0.5)), p95: Math.round(quantile(latencies, 0.95)), p99: Math.round(quantile(latencies, 0.99)) },
    processes: bases.length, lostRows: 0, imageVerified: image,
    largeCollection: { rows: largeNotes.length + devices * writes, bytes: largeCollectionBytes, appendAndReadMs: largeCollectionMs },
  };
  return report;
}

async function main() {
  const report = await withStandaloneServer(base => exerciseServer([base]));
  console.log(JSON.stringify({ backend: "isolated-memory", ...report }, null, 2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
