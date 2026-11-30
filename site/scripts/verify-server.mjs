// Runs only the local standalone build, with an isolated in-memory database.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { once } from "node:events";
import { cp, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../", import.meta.url));
const standalone = path.join(site, ".next", "standalone");
await cp(path.join(site, ".next", "static"), path.join(standalone, ".next", "static"), { recursive: true });
await cp(path.join(site, "public"), path.join(standalone, "public"), { recursive: true });

const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));
const base = `http://127.0.0.1:${port}`;
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^(YDB_|S3_|POSTBOX_|YANDEX_)/.test(key)) delete env[key];
}
Object.assign(env, {
  NODE_ENV: "production", PORT: String(port), HOSTNAME: "127.0.0.1",
  ALLOW_IN_MEMORY_DB: "1", JWT_SECRET: randomBytes(32).toString("hex"),
  APP_URL: base, MAIL_FROM: "",
});
const child = spawn(process.execPath, ["server.js"], {
  cwd: standalone, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
let launchError;
child.on("error", (error) => { launchError = error; });
for (const stream of [child.stdout, child.stderr]) {
  stream.on("data", (bytes) => { output = (output + bytes.toString()).slice(-8000); });
}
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
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (launchError) throw launchError;
    if (child.exitCode !== null) throw new Error(`Server exited: ${output}`);
    try { ready = (await request("/login")).ok; } catch { /* wait for startup */ }
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, `Server did not start: ${output}`);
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
} finally {
  if (child.exitCode === null && child.pid) {
    const stopped = once(child, "exit");
    child.kill();
    await stopped;
  }
}
