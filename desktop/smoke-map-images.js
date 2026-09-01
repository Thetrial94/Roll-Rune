// Картинки карт ездят между устройствами: подложка и аватарка уезжают
// отдельными записями, а на чистом устройстве возвращаются на место.
require("./main.js");
const { app, BrowserWindow } = require("electron");

const SERVER = process.env.SYNC_SERVER || "http://127.0.0.1:3220";
const EMAIL = process.env.SYNC_EMAIL || "images@test.ru";
const PASSWORD = "parol12345";

let failures = 0;
const errors = [];
const ok = (label, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
};

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await new Promise((r) => setTimeout(r, 1300));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const setInput = (win, id, value) => js(win, `
  (function () {
    const i = document.getElementById(${JSON.stringify(id)});
    if (!i) return false;
    const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    s.call(i, ${JSON.stringify(value)});
    i.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()
`);
const click = (win, testid) => js(win, `
  (function () {
    const b = document.querySelector('[data-testid=' + ${JSON.stringify(JSON.stringify(testid))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

// Крошечный PNG: содержимое неважно, важно что это настоящий data:URL.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function seedMaps(png) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.setItem('rnr-maps', JSON.stringify({
        maps: [{
          id: 'm1', name: 'Склеп', width: 10, height: 10, cellFeet: 5,
          background: { url: ${JSON.stringify(png)}, scale: 1, offsetX: 0, offsetY: 0, opacity: 1 },
          tokens: [{ id: 't1', name: 'Гоблин', x: 1, y: 1, avatar: ${JSON.stringify(png)} }],
          terrain: {}, fog: '', level: 0
        }],
        activeMapId: 'm1'
      }));
    })(); true;
  `;
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- 1. Привязка --- */
    await js(win, `localStorage.removeItem('rnr-server'); true;`);
    await go(win, "/settings/server");
    await js(win, `
      fetch(${JSON.stringify(SERVER)} + "/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: ${JSON.stringify(EMAIL)}, password: ${JSON.stringify(PASSWORD)} }),
      }).then(() => true).catch(() => true)
    `);
    await pause(600);
    await setInput(win, "server-url", SERVER);
    await setInput(win, "server-email", EMAIL);
    await setInput(win, "server-password", PASSWORD);
    await click(win, "server-connect");
    await pause(2500);
    const link = await js(win, `localStorage.getItem('rnr-server')`);
    ok("устройство привязано", !!link && link.includes("token"));

    /* --- 2. Карта с картинками уезжает --- */
    await js(win, seedMaps(PNG));
    await js(win, `localStorage.setItem('rnr-sync:rnr-maps:at', new Date().toISOString()); true;`);
    await click(win, "sync-now");
    await pause(4000);

    const remote = await js(win, `
      (async function () {
        const l = JSON.parse(localStorage.getItem('rnr-server'));
        const r = await fetch(l.url + '/api/state?keys=rnr-maps', {
          headers: { Authorization: 'Bearer ' + l.token }
        });
        const d = await r.json();
        return (d.documents || [])[0] ? (d.documents[0].value || "") : "";
      })()
    `);
    ok("карта попала на сервер", remote.includes("Склеп"), remote.slice(0, 60));
    ok("картинки на сервере лежат ссылками, а не целиком",
      remote.includes("blob:") && !remote.includes("data:image"),
      remote.slice(0, 200));
    ok("документ стал маленьким", remote.length < 1200, `${remote.length} байт`);

    /* --- 3. Чистое устройство получает карту С картинками --- */
    await js(win, `
      localStorage.removeItem('rnr-maps');
      localStorage.removeItem('rnr-sync:rnr-maps');
      localStorage.removeItem('rnr-sync:rnr-maps:at');
      Object.keys(localStorage).filter(k => k.startsWith('rnr-blob:'))
        .forEach(k => localStorage.removeItem(k));
      true;
    `);
    await click(win, "sync-now");
    await pause(4500);

    const local = await js(win, `localStorage.getItem('rnr-maps') || ""`);
    ok("карта вернулась", local.includes("Склеп"), local.slice(0, 60));
    ok("подложка вернулась картинкой",
      local.includes("data:image/png;base64"), local.slice(0, 120));
    ok("аватарка фишки тоже вернулась",
      (local.match(/data:image\/png/g) || []).length >= 2,
      String((local.match(/data:image\/png/g) || []).length));

    ok("ошибок в консоли нет", errors.length === 0, errors.slice(0, 2).join(" | "));

    console.log("");
    console.log(failures === 0 ? "ИТОГ: всё зелёное" : `ИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("СБОЙ:", e);
    app.exit(1);
  }
});
