"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const execFile = promisify(require("node:child_process").execFile);

test("update pack excludes nested Next payloads and prior updates, preserving licenses", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "rnr-pack-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const source = path.join(root, "out");
  const output = path.join(root, "updates");
  const files = {
    "index.html": "home", "index.txt": "route-payload", "version.json": '{"web":"1.0.0"}',
    "OGL-1.0a.txt": "license", "custom-notes.txt": "notes", "_next/static/app.js": "app()",
    "character/edit/__next.character/edit/__PAGE__.txt": "nested-route-payload",
    "character/edit/__next._full.txt": "full-route-payload", "updates/web.rnr": "old-update",
  };
  for (const [file, body] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(source, file)), { recursive: true });
    await fs.writeFile(path.join(source, file), body);
  }
  await execFile(process.execPath, [path.join(__dirname, "../../site/scripts/pack-web.mjs"), source, output]);
  const packed = await fs.readFile(path.join(output, "web.rnr"));
  const raw = zlib.gunzipSync(packed);
  const entries = JSON.parse(raw.subarray(4, 4 + raw.readUInt32BE(0)).toString());
  assert.deepEqual(entries.map((entry) => entry.path).sort(), ["OGL-1.0a.txt", "_next/static/app.js", "custom-notes.txt", "index.html", "version.json"]);
  const manifest = JSON.parse(await fs.readFile(path.join(output, "latest.json"), "utf8"));
  const parts = await Promise.all(manifest.parts.map((file) => fs.readFile(path.join(output, file))));
  assert.deepEqual(Buffer.concat(parts), packed);
  assert.equal(manifest.sha256, crypto.createHash("sha256").update(packed).digest("hex"));
});

test("incomplete export cannot produce an update manifest", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "rnr-incomplete-pack-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const output = path.join(root, "updates");
  await fs.writeFile(path.join(root, "version.json"), '{"web":"1.0.0"}');
  await assert.rejects(execFile(process.execPath, [path.join(__dirname, "../../site/scripts/pack-web.mjs"), root, output]));
  await assert.rejects(fs.stat(path.join(output, "latest.json")), { code: "ENOENT" });
});
