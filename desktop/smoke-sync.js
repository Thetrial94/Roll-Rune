"use strict";

// Packaged conflict UI test: synthetic identities, temporary profile, hidden
// window, mocked transport. No real server, credentials or updater is used.
const { app, BrowserWindow, session } = require("electron");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const fixture = require("./tests/fixtures/sync-conflicts.json");
const archive = path.join(__dirname, "dist", `RollAndRune-${process.platform}-${process.arch}`, "resources", "app.asar");
let bundledVersion;
try {
  if (!fs.existsSync(archive)) throw new Error("Package the app before running test:sync.");
  bundledVersion = JSON.parse(fs.readFileSync(path.join(archive, "app", "version.json"), "utf8")).web;
  assert.equal(bundledVersion, fixture.webVersion, `test:sync requires packaged web ${fixture.webVersion}; rebuild the ASAR first`);
} catch (error) {
  // An uncaught main-process exception would open an Electron error dialog.
  console.error(error.message); app.exit(1); return;
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "rnr-sync-smoke-"));
app.setPath("userData", profile);
app.setPath("downloads", profile);
app.commandLine.appendSwitch("disable-gpu");
BrowserWindow.prototype.show = function () {};
const output = path.join(__dirname, "dist", "smoke-sync");
fs.mkdirSync(output, { recursive: true });
const errors = [], network = [], passed = [], captures = [], captureWarnings = [];
const watchdog = setTimeout(() => { console.error("Conflict UI smoke timed out"); app.exit(1); }, 120_000);
watchdog.unref();
app.on("web-contents-created", (_event, contents) => {
  contents.on("console-message", (event) => {
    if (event.level === "error" || event.level === 3) errors.push(event.message);
  });
  contents.on("render-process-gone", (_event, details) => errors.push(`Renderer: ${details.reason}`));
});
app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const external = /^https?:/i.test(details.url);
    if (external) network.push(new URL(details.url).origin);
    callback({ cancel: external });
  });
  session.defaultSession.on("will-download", (event) => event.preventDefault());
});
const updater = require(path.join(archive, "updater.js"));
updater.checkForUpdate = async () => ({ state: "current", installed: updater.currentVersion() });
require(path.join(archive, "main.js"));

function linkFor(account) {
  const payload = { userId: account.userId, email: account.email, exp: account.expired ? 1 : 4070908800 };
  return { url: account.url, email: account.email, accountCreatedAt: account.createdAt,
    token: `synthetic.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.not-a-real-signature` };
}
const links = Object.fromEntries(Object.entries(fixture.accounts).map(([name, account]) => [name, linkFor(account)]));
function scopeFor(account) {
  const url = new URL(account.url);
  return JSON.stringify([`${url.origin}${url.pathname.replace(/\/+$/, "")}`, `id:${account.userId}`, account.createdAt]);
}
const records = fixture.conflicts.map((item) => {
  const local = JSON.stringify(item.local);
  return { id: item.id, scope: scopeFor(fixture.accounts[item.account]), key: item.key,
    kind: "conflict", status: "pending", createdAt: fixture.timestamp,
    base: JSON.stringify(item.base), local, localFingerprint: `sha256:${crypto.createHash("sha256").update(local).digest("hex")}`,
    remote: { key: item.key, value: JSON.stringify(item.remote), version: 2, updatedAt: fixture.timestamp }, fields: [item.field] };
});
const serverSeed = Object.fromEntries(Object.keys(links).map((name) => [name, Object.fromEntries(
  records.filter((record) => record.scope === scopeFor(fixture.accounts[name])).map((record) => [record.key, record.remote]),
)]));

// Injected before application JS, so its offline fetch adapter also delegates
// external requests to this synthetic transport. Unexpected HTTP always fails.
function installFakeServer(knownLinks, initialDocuments) {
  document.addEventListener("DOMContentLoaded", () => {
    // Hidden-window compositor timing must not leave evidence mid-transition.
    const style = document.createElement("style");
    style.textContent = "*, *::before, *::after { animation: none !important; transition: none !important; }";
    document.head.append(style);
  }, { once: true });
  const nativeFetch = window.fetch.bind(window);
  const key = "rnr-sync-smoke-server";
  const state = JSON.parse(sessionStorage.getItem(key) || "null") || { documents: initialDocuments, puts: [], unexpected: [] };
  const persist = () => sessionStorage.setItem(key, JSON.stringify(state));
  window.__syncSmoke = state;
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url || String(input), location.origin);
    if (!/^https?:$/.test(url.protocol)) return nativeFetch(input, init);
    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
    const account = Object.entries(knownLinks).find(([, link]) => url.href.startsWith(`${link.url}/api/`) && headers.get("Authorization") === `Bearer ${link.token}`);
    const method = init.method || (input instanceof Request ? input.method : "GET");
    const respond = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (!account || url.pathname !== `${new URL(account[1].url).pathname}/api/state`) {
      state.unexpected.push(`${method} ${url.origin}${url.pathname}`); persist();
      throw new Error("Unexpected request in isolated sync smoke");
    }
    const [name] = account;
    const documents = state.documents[name];
    if (method === "GET") return respond({ documents: (url.searchParams.get("keys") || "").split(",").map((id) => documents[id]).filter(Boolean) });
    if (method === "PUT") {
      const body = JSON.parse(String(init.body));
      const old = documents[body.key];
      if (body.baseVersion !== (old?.version || 0)) return respond({ document: old }, 409);
      documents[body.key] = { key: body.key, value: body.value, version: (old?.version || 0) + 1, updatedAt: new Date().toISOString() };
      state.puts.push({ account: name, key: body.key, value: body.value, baseVersion: body.baseVersion });
      persist(); return respond({ version: documents[body.key].version });
    }
    state.unexpected.push(`${method} state`); persist();
    throw new Error("Unexpected method in isolated sync smoke");
  };
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check, label) {
  for (let i = 0; i < 150; i++) { if (await check()) return; await pause(100); }
  throw new Error(`Timed out: ${label}`);
}
const evaluate = (win, fn, ...args) => win.webContents.executeJavaScript(`(${fn.toString()})(...${JSON.stringify(args)})`);
const pass = (label) => { passed.push(label); console.log(`PASS ${label}`); };
async function capture(win, name) {
  // DOM readiness is not paint readiness, especially for hidden Electron windows.
  await pause(300);
  const target = path.join(output, `${name}.png`);
  // Never publish an older run's file when this capture is unavailable.
  if (fs.existsSync(target)) fs.unlinkSync(target);
  try {
    const png = await new Promise((resolve, reject) => {
      let frames = 0;
      const timer = setTimeout(() => { win.webContents.endFrameSubscription(); reject(new Error("No settled frame for screenshot")); }, 5000);
      win.webContents.beginFrameSubscription((frame) => {
        // The first callback can contain a buffered frame from an older dialog.
        if (++frames < 3) { setTimeout(() => win.webContents.invalidate(), 50); return; }
        const bytes = frame.toPNG();
        clearTimeout(timer); win.webContents.endFrameSubscription(); resolve(bytes);
      });
      win.webContents.invalidate();
    });
    fs.writeFileSync(target, png); captures.push(target);
  } catch (error) {
    // Screenshots are diagnostic. DOM and hit-test assertions are authoritative;
    // an unavailable hidden-window compositor must not fail the behavioral test.
    captureWarnings.push(`${name}: ${error.message}`);
  }
}
async function clickChoice(win, documentLabel, choice) {
  assert.equal(await evaluate(win, (label, text) => {
    const row = [...document.querySelectorAll('[data-testid="sync-conflicts"] details')].find((entry) => entry.querySelector("summary")?.textContent.includes(label));
    if (!row) return false;
    row.open = true;
    const button = [...row.querySelectorAll("button")].find((item) => item.textContent.trim() === text);
    if (!button || button.disabled) return false;
    button.scrollIntoView({ block: "center" });
    const bounds = button.getBoundingClientRect();
    const target = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    if (!bounds.width || !bounds.height || !target || !button.contains(target)) throw new Error("Choice is hidden or covered by another screen");
    button.click(); return true;
  }, documentLabel, choice), true, `${documentLabel}: ${choice}`);
  await waitFor(() => evaluate(win, () => Boolean(document.querySelector('[role="dialog"]'))), "confirmation dialog");
  return evaluate(win, () => document.querySelector('[role="dialog"]').textContent);
}
async function dialogButton(win, label) {
  assert.equal(await evaluate(win, (text) => {
    const button = [...document.querySelectorAll('[role="dialog"] button')].find((entry) => entry.textContent.trim() === text);
    if (!button || button.disabled) return false;
    const bounds = button.getBoundingClientRect();
    const target = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    if (!bounds.width || !bounds.height || !target || !button.contains(target)) throw new Error("Confirmation is hidden or covered");
    button.click(); return true;
  }, label), true, label);
}
async function chooseAndApply(win, documentLabel, choice, id) {
  const text = await clickChoice(win, documentLabel, choice);
  assert.ok(text.includes("Применить решение конфликта?"));
  assert.ok(text.includes("Перед заменой текущая версия будет сохранена в истории"));
  assert.ok(text.includes("Выбор также отправится на сервер"));
  await dialogButton(win, "Сохранить текущую и применить");
  await waitFor(() => evaluate(win, (recordId) => JSON.parse(localStorage.getItem("rnr-conflict-history-v1")).records.find((record) => record.id === recordId)?.status === "resolved", id), `resolved ${id}`);
  await waitFor(() => evaluate(win, () => !document.querySelector('[role="dialog"]')), "closed confirmation");
}

app.whenReady().then(async () => {
  let code = 0, win;
  try {
    await waitFor(() => BrowserWindow.getAllWindows().length > 0, "hidden packaged window");
    win = BrowserWindow.getAllWindows()[0];
    win.webContents.setBackgroundThrottling(false);
    await waitFor(() => !win.webContents.isLoading(), "initial page");
    await pause(500);
    assert.equal(await evaluate(win, () => location.origin), "app://roll-and-rune");
    win.webContents.debugger.attach("1.3");
    await win.webContents.debugger.sendCommand("Page.enable");
    await win.webContents.debugger.sendCommand("Page.addScriptToEvaluateOnNewDocument", { source: `(${installFakeServer.toString()})(${JSON.stringify(links)},${JSON.stringify(serverSeed)});` });
    await evaluate(win, (link, history) => {
      localStorage.setItem("rnr-app-mode", "gm");
      localStorage.setItem("rnr-server", JSON.stringify(link));
      localStorage.setItem("rnr-conflict-history-v1", JSON.stringify({ version: 1, records: history }));
      for (const record of history.filter((entry) => entry.scope === history[0].scope)) {
        localStorage.setItem(record.key, record.local);
        localStorage.setItem(`rnr-sync:${record.key}`, JSON.stringify({ scope: record.scope, version: 1, value: record.base }));
      }
    }, links.primary, records);
    await win.loadURL("app://roll-and-rune/settings/server");
    await waitFor(() => evaluate(win, () => document.querySelectorAll('[data-testid="sync-conflicts"] details').length === 2), "two current-account conflicts");
    assert.equal(await evaluate(win, () => document.body.innerText.includes("Как вы будете пользоваться программой?")), false, "onboarding must not cover the tested screen");
    const listing = await evaluate(win, () => document.querySelector('[data-testid="sync-conflicts"]').innerText);
    for (const text of ["Ожидают выбора: 2", "кампании мастера", "заметки", "Мастер / Кампании / Замок игрока / Название", "На устройстве: Замок игрока", "На сервере: Башня мастера"]) assert.ok(listing.includes(text), text);
    assert.ok(!listing.includes("ЧУЖОЙ АККАУНТ") && !listing.includes("ДРУГОЙ СЕРВЕР"));
    await capture(win, "01-conflict-list"); pass("field hierarchy, both versions, and account-filtered conflict list");

    const putsBefore = await evaluate(win, () => window.__syncSmoke.puts.filter((entry) => entry.key === "rnr-gm").length);
    assert.ok((await clickChoice(win, "кампании мастера", "Выбрать локальную версию")).includes("выбрана локальная версия"));
    await capture(win, "02-confirm-local");
    await dialogButton(win, "Отмена");
    await waitFor(() => evaluate(win, () => !document.querySelector('[role="dialog"]')), "cancelled confirmation");
    assert.equal(await evaluate(win, () => window.__syncSmoke.puts.filter((entry) => entry.key === "rnr-gm").length), putsBefore);
    pass("cancel leaves local and remote documents unchanged");
    await chooseAndApply(win, "кампании мастера", "Выбрать локальную версию", "fixture-gm");
    const gm = await evaluate(win, () => JSON.parse(localStorage.getItem("rnr-gm")));
    assert.equal(gm.campaigns[0].name, "Замок игрока"); assert.equal(gm.campaigns[0].summary, "Описание с сервера");
    pass("local choice keeps independent remote fields");
    await chooseAndApply(win, "заметки", "Выбрать серверную версию", "fixture-notes");
    const notes = await evaluate(win, () => JSON.parse(localStorage.getItem("pfc-db:notes")));
    assert.equal(notes.n1.title, "Серверная заметка"); assert.equal(notes.n1.content, "Независимый локальный текст");
    pass("remote choice keeps independent local fields");

    const restore = await clickChoice(win, "кампании мастера", "Восстановить серверную версию");
    assert.ok(restore.includes("Восстановить сохранённую версию?"));
    assert.ok(restore.includes("Текущий документ целиком заменится сохранённой версией"));
    await capture(win, "03-confirm-restore");
    await dialogButton(win, "Сохранить текущую и применить");
    await waitFor(() => evaluate(win, () => JSON.parse(localStorage.getItem("rnr-gm")).campaigns[0].name === "Башня мастера"), "restored historical server version");
    const checkpoint = await evaluate(win, () => JSON.parse(localStorage.getItem("rnr-conflict-history-v1")).records.find((entry) => entry.kind === "checkpoint"));
    assert.equal(JSON.parse(checkpoint.local).campaigns[0].name, "Замок игрока");
    assert.equal(JSON.parse(checkpoint.local).campaigns[0].summary, "Описание с сервера");
    pass("historical restore saves the current document before replacing it");

    for (const [name, visible, hidden] of [["otherAccount", "ЧУЖОЙ АККАУНТ", "ДРУГОЙ СЕРВЕР"], ["otherServer", "ДРУГОЙ СЕРВЕР", "ЧУЖОЙ АККАУНТ"]]) {
      await evaluate(win, (link) => localStorage.setItem("rnr-server", JSON.stringify(link)), links[name]);
      await win.loadURL("app://roll-and-rune/settings/server");
      await waitFor(() => evaluate(win, () => document.querySelectorAll('[data-testid="sync-conflicts"] details').length === 1), `history for ${name}`);
      const text = await evaluate(win, () => document.querySelector('[data-testid="sync-conflicts"]').innerText);
      assert.ok(text.includes(visible));
      assert.ok(!text.includes(hidden) && !text.includes("Замок игрока") && !text.includes("Серверная заметка"));
      await capture(win, `04-isolation-${name}`); pass(`history isolation: ${name}`);
    }
    assert.equal(win.isVisible(), false);
    assert.deepEqual(network, []);
    assert.deepEqual(await evaluate(win, () => window.__syncSmoke.unexpected), []);
    assert.deepEqual(errors, []);
    pass(`packaged Electron ${process.versions.electron}, web ${bundledVersion}, zero external requests and console errors`);
  } catch (error) {
    console.error(error.stack || error.message); errors.push(error.message); code = 1;
    if (win && !win.isDestroyed()) try { await capture(win, "failure"); } catch { /* report still records error */ }
  } finally {
    clearTimeout(watchdog);
    fs.writeFileSync(path.join(output, "report.json"), JSON.stringify({ web: bundledVersion, electron: process.versions.electron, success: code === 0, passed, errors, network, captures, captureWarnings }, null, 2));
    app.removeAllListeners("window-all-closed");
    for (const window of BrowserWindow.getAllWindows()) window.destroy();
    try { await session.defaultSession.clearStorageData(); } catch { /* temporary profile only */ }
    try {
      const resolved = fs.realpathSync(profile);
      assert.equal(path.dirname(resolved), fs.realpathSync(os.tmpdir()));
      assert.ok(path.basename(resolved).startsWith("rnr-sync-smoke-"));
      fs.rmSync(resolved, { recursive: true, force: true });
    } catch { /* Windows may retain Chromium locks until process exit. */ }
    app.exit(code);
  }
});
