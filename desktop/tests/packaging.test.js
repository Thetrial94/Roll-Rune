"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("packaging excludes tests, build helpers, archives and nested output", async () => {
  const { ignoredFiles } = await import("../package.mjs");
  for (const file of ["/smoke.js", "/smoke-update-live.js", "/tests/updater.test.js", "/dist/RollAndRune-win32-x64/resources/app.asar", "/update/web.rnr", "/parts/web.rnr.001", "/node_modules/electron/package.json", "/package.mjs", "/sync-web.mjs", "/README.md", "/old.zip"]) {
    assert.ok(ignoredFiles.some((pattern) => pattern.test(file)), file);
  }
  for (const file of ["/main.js", "/updater.js", "/app-protocol.js", "/package.json", "/app/index.html", "/app/_next/static/app.js", "/build/icon.ico"]) {
    assert.equal(ignoredFiles.some((pattern) => pattern.test(file)), false, file);
  }
});

test("packaging output cannot be redirected outside the desktop folder", async (t) => {
  const { outputDirectory } = await import("../package.mjs");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rnr-packaging-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const desktop = path.join(root, "desktop");
  const outside = path.join(root, "outside");
  fs.mkdirSync(desktop);
  fs.mkdirSync(outside);
  assert.equal(outputDirectory("win32", desktop), path.join(desktop, "dist"));
  assert.throws(() => outputDirectory("../outside", desktop));
  try {
    fs.symlinkSync(outside, path.join(desktop, "dist"), "junction");
  } catch (error) {
    if (error.code !== "EPERM") throw error;
    t.skip("This Windows sandbox does not permit temporary directory junctions");
    return;
  }
  assert.throws(() => outputDirectory("win32", desktop), /inside desktop\/dist|symbolic link/);
});
