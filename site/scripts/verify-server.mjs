// Runs only the local standalone build, with an isolated in-memory database.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { site, withStandaloneServer } from "./server-fixture.mjs";

await withStandaloneServer(async base => {
const request = async (url, init = {}) => {
  const started = performance.now();
  try {
    const response = await fetch(base + url, { ...init, signal: AbortSignal.timeout(30_000) });
    console.log(`HTTP ${response.status} ${url} ${Math.round(performance.now() - started)}ms`);
    return response;
  } catch (error) {
    throw new Error(`Request failed: ${url} (${error.name})`, { cause: error });
  }
};
  const health = await request("/api/health");
  assert.equal(health.status, 200);
  assert.equal((await health.json()).database, "memory");
  for (const url of ["/api/characters", "/api/character", "/api/state"]) {
    assert.equal((await request(url)).status, 401, `${url} must require authentication`);
  }
  const malformed = await request("/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
  });
  assert.equal(malformed.status, 400);
  const html = await (await request("/login")).text();
  const asset = html.match(/src="([^\"]+\.js[^\"]*)"/);
  assert.ok(asset, "Login page must reference JavaScript");
  assert.equal((await request(asset[1])).status, 200);
  const manifestResponse = await request("/updates/latest.json");
  assert.equal(manifestResponse.status, 200);
  const manifest = await manifestResponse.json();
  const version = JSON.parse(await readFile(path.join(site, "public", "version.json"), "utf8"));
  assert.equal(manifest.version, version.web);
  const hash = createHash("sha256");
  let bytes = 0;
  for (const part of manifest.parts) {
    assert.match(part, /^web\.rnr\.\d+$/);
    const response = await request(`/updates/${part}`);
    assert.equal(response.status, 200);
    const data = Buffer.from(await response.arrayBuffer());
    assert.ok(data.length <= 2 * 1024 * 1024);
    hash.update(data);
    bytes += data.length;
  }
  assert.equal(bytes, manifest.bytes);
  assert.equal(hash.digest("hex"), manifest.sha256);
  console.log(`PASS: standalone startup, API authentication, malformed JSON, static assets, update ${version.web} (${manifest.parts.length} verified parts)`);
});
