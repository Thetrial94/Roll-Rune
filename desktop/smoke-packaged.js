"use strict";

// Run with the installed Electron runtime against the real packaged main.js.
// All data stays in a disposable profile; no updater or external network runs.
const { app, BrowserWindow, session } = require("electron");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");

const archive = path.join(__dirname, "dist", `RollAndRune-${process.platform}-${process.arch}`, "resources", "app.asar");
if (!fs.existsSync(archive)) throw new Error("Packaged app is missing. Run package:win or package:linux first.");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "rnr-packaged-smoke-"));
app.setPath("userData", profile);
app.commandLine.appendSwitch("disable-gpu");
// main.js creates the window with show:false; suppress ready-to-show as well.
BrowserWindow.prototype.show = function () {};
const errors = [];
const network = [];
setTimeout(() => { console.error("Packaged smoke timed out"); app.exit(1); }, 120_000).unref();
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
});
const updater = require(path.join(archive, "updater.js"));
updater.checkForUpdate = async () => ({ state: "current", installed: updater.currentVersion() });
require(path.join(archive, "main.js"));

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check, label) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await pause(100);
  }
  throw new Error(`Timed out: ${label}`);
}

app.whenReady().then(async () => {
  let code = 0;
  try {
    await waitFor(() => BrowserWindow.getAllWindows().length > 0, "window");
    const win = BrowserWindow.getAllWindows()[0];
    await waitFor(() => !win.webContents.isLoading(), "initial load");
    assert.equal(await win.webContents.executeJavaScript("location.origin"), "app://roll-and-rune");
    await win.webContents.executeJavaScript("localStorage.setItem('packaged-smoke', 'persisted')");
    for (const route of ["/", "/characters", "/character", "/inventory", "/magic", "/encounter", "/settings/server", "/gm", "/more", "/licenses"]) {
      await win.loadURL(`app://roll-and-rune${route}`);
      await waitFor(async () => await win.webContents.executeJavaScript("document.body.innerText.length > 60"), route);
      await pause(250);
      assert.equal(win.isVisible(), false);
      console.log(`PASS ${route}`);
    }
    assert.equal(await win.webContents.executeJavaScript("localStorage.getItem('packaged-smoke')"), "persisted");
    const api = await win.webContents.executeJavaScript("fetch('/api/characters').then(async response => ({ status: response.status, array: Array.isArray(await response.json()) }))");
    assert.equal(api.status, 200);
    assert.equal(api.array, true);
    const license = await win.webContents.executeJavaScript("fetch('/OGL-1.0a.txt').then(response => response.text())");
    assert.ok(license.length > 6000);
    assert.deepEqual(network, []);
    assert.deepEqual(errors, []);
    console.log(`PASS packaged runtime Electron ${process.versions.electron}; 10 routes, storage, offline API, license, zero console errors`);
  } catch (error) {
    console.error(error.stack || error.message);
    code = 1;
  } finally {
    app.removeAllListeners("window-all-closed");
    for (const win of BrowserWindow.getAllWindows()) win.destroy();
    try { await session.defaultSession.clearStorageData(); } catch { /* disposable profile */ }
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Windows may still hold Chromium files until process exit. */ }
    app.exit(code);
  }
});
