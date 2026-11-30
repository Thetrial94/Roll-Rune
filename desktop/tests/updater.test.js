"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const zlib = require("node:zlib");
const crypto = require("node:crypto");

function pack(files, manifestOverride) {
  const data = Object.entries(files).map(([name, text]) => [name, Buffer.from(text)]);
  const header = Buffer.from(JSON.stringify(manifestOverride || data.map(([name, bytes]) => ({ path: name, size: bytes.length }))));
  const length = Buffer.alloc(4);
  length.writeUInt32BE(header.length);
  return zlib.gzipSync(Buffer.concat([length, header, ...data.map(([, bytes]) => bytes)]));
}

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rnr-updater-test-"));
  const userData = path.join(root, "profile");
  const bundled = path.join(root, "app");
  fs.mkdirSync(userData);
  fs.mkdirSync(bundled);
  fs.writeFileSync(path.join(bundled, "version.json"), '{"web":"1.0.0"}');
  fs.writeFileSync(path.join(bundled, "index.html"), "bundled");
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  let manifest;
  let packed;
  let requests = [];
  const context = {
    module: { exports: {} }, __dirname: root, Buffer, AbortSignal,
    require: (name) => name === "electron" ? { app: { getPath: () => userData } } : require(name),
    fetch: async (url) => {
      requests.push(url);
      return new Response(url.endsWith("latest.json") ? JSON.stringify(manifest) : packed);
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../updater.js"), "utf8"), context);
  return {
    updater: context.module.exports, userData, requests,
    serve(version, files = {}) {
      packed = pack({ "index.html": version, "version.json": JSON.stringify({ web: version }), ...files });
      manifest = { version, file: "web.rnr", bytes: packed.length, sha256: crypto.createHash("sha256").update(packed).digest("hex") };
      return manifest;
    },
  };
}

test("postponed restart keeps the running version through multiple updates", async (t) => {
  const f = fixture(t);
  f.serve("2.0.0");
  assert.equal((await f.updater.checkForUpdate()).state, "installed");
  const running = f.updater.activateWebRoot();
  assert.equal(f.updater.currentVersion(), "2.0.0");

  for (const next of ["3.0.0", "4.0.0"]) {
    f.serve(next);
    assert.equal((await f.updater.checkForUpdate()).state, "installed");
    assert.equal(fs.readFileSync(path.join(running, "index.html"), "utf8"), "2.0.0");
    assert.equal(f.updater.currentVersion(), "2.0.0");
    assert.equal(path.basename(f.updater.activeWebRoot()), next);
  }
  const downloads = f.requests.filter((url) => url.endsWith("web.rnr")).length;
  const again = await f.updater.checkForUpdate();
  assert.equal(again.state, "installed");
  assert.equal(again.version, "4.0.0");
  assert.equal(f.requests.filter((url) => url.endsWith("web.rnr")).length, downloads);
  assert.equal(fs.existsSync(path.join(f.userData, "web", "3.0.0")), false);
});

test("mismatched embedded version never replaces the current pointer", async (t) => {
  const f = fixture(t);
  f.serve("2.0.0");
  await f.updater.checkForUpdate();
  const before = fs.readFileSync(path.join(f.userData, "web/current.json"), "utf8");
  f.serve("3.0.0", { "version.json": '{"web":"2.5.0"}' });
  const result = await f.updater.checkForUpdate();
  assert.equal(result.state, "error");
  assert.equal(fs.readFileSync(path.join(f.userData, "web/current.json"), "utf8"), before);
});

test("invalid update metadata is rejected before downloading files", async (t) => {
  const f = fixture(t);
  for (const properties of [{ version: "../2.0.0" }, { bytes: -1 }, { sha256: "invalid" }, { parts: ["../../outside"] }]) {
    Object.assign(f.serve("2.0.0"), properties);
    assert.equal((await f.updater.checkForUpdate()).state, "error");
  }
  assert.ok(f.requests.every((url) => url.endsWith("latest.json")));
});

test("invalid archive sizes and paths are rejected before writing any files", (t) => {
  const f = fixture(t);
  const target = path.join(f.userData, "unpack");
  const badEntries = [
    { path: "../escape", size: 0 }, { path: "C:/escape", size: 0 },
    { path: "file:stream", size: 0 }, { path: "folder\\escape", size: 0 },
    { path: "CON.txt", size: 0 }, { path: "foo.", size: 0 },
    { path: "file", size: -1 }, { path: "file", size: 1.5 },
    { path: "file", size: 100 }, { path: "file", size: "1" }, null,
  ];
  for (const entry of badEntries) {
    assert.throws(() => f.updater.unpack(pack({ "good.txt": "good" }, [
      { path: "good.txt", size: 4 }, entry,
    ]), target));
    assert.equal(fs.existsSync(target), false);
  }
  assert.throws(() => f.updater.unpack(pack({}, [
    { path: "same.txt", size: 0 }, { path: "SAME.txt", size: 0 },
  ]), target));
  assert.throws(() => f.updater.unpack(pack({ file: "trailing" }, []), target));
});

test("valid archives preserve nested binary files", (t) => {
  const f = fixture(t);
  const target = path.join(f.userData, "unpack");
  const binary = Buffer.from([0, 255, 42, 128]);
  assert.equal(f.updater.unpack(pack({ "index.html": "home", "nested/file.bin": binary }), target), 2);
  assert.deepEqual(fs.readFileSync(path.join(target, "nested/file.bin")), binary);
});
