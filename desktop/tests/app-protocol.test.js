"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { appResponse, isAppUrl } = require("../app-protocol");

test("only the exact application origin stays inside the window", () => {
  assert.equal(isAppUrl("app://roll-and-rune/character?setup=1"), true);
  for (const url of ["app://roll-and-rune.evil/", "app://roll-and-rune@evil/", "app://roll-and-rune:80/", "https://roll-and-rune/", "bad-url"]) {
    assert.equal(isAppUrl(url), false, url);
  }
});

test("static protocol serves routes, HEAD and safely rejects invalid requests", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "rnr-protocol-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, "web", "nested"), { recursive: true });
  await fs.writeFile(path.join(root, "secret.txt"), "outside");
  await Promise.all(Object.entries({ "index.html": "home", "character.html": "sheet", "nested/index.html": "nested", "404.html": "missing", "chunk.js": "const x = 1;" }).map(([file, text]) => fs.writeFile(path.join(root, "web", file), text)));
  const request = (route, method = "GET") => appResponse(path.join(root, "web"), { url: `app://roll-and-rune${route}`, method });
  for (const [route, expected] of [["/", "home"], ["/character", "sheet"], ["/nested/", "nested"]]) {
    const response = await request(route);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), expected);
  }
  assert.equal(await (await request("/chunk.js", "HEAD")).text(), "");
  assert.equal((await request("/chunk.js")).headers.get("content-type"), "text/javascript; charset=utf-8");
  assert.equal((await request("/%ZZ")).status, 400);
  assert.equal((await request("/", "POST")).status, 405);
  for (const route of ["/nope", "/..%2fsecret.txt", "/..%5csecret.txt"]) {
    const response = await request(route);
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "missing");
  }
  assert.equal((await appResponse(root, { url: "app://other/" })).status, 403);
});
