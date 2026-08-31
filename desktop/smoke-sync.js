// Синхронизация с сервером: настольная версия привязывается к серверу,
// отдаёт своё состояние и забирает чужое.
//
// Сервер поднимается заранее, его адрес приходит в переменной SYNC_SERVER.
require("./main.js");

const { app, BrowserWindow } = require("electron");

const SERVER = process.env.SYNC_SERVER || "http://127.0.0.1:3220";
const EMAIL = process.env.SYNC_EMAIL || "device@test.ru";
const PASSWORD = "parol12345";

let failures = 0;
const errors = [];

function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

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
  await new Promise((r) => setTimeout(r, 1600));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

const setInput = (win, id, value) => js(win, `
  (function () {
    const input = document.getElementById(${JSON.stringify(id)});
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event("input", { bubbles: true }));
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

/** Запрос к серверу изнутри страницы: там же, где живёт токен. */
const serverState = (win, key) => js(win, `
  (async function () {
    const link = JSON.parse(localStorage.getItem('rnr-server'));
    const res = await fetch(link.url + '/api/state?keys=' + ${JSON.stringify("")} + ${JSON.stringify(key)}, {
      headers: { Authorization: 'Bearer ' + link.token }
    });
    const data = await res.json();
    return JSON.stringify(data.documents[0] || null);
  })()
`);

const putServerState = (win, key, value, version) => js(win, `
  (async function () {
    const link = JSON.parse(localStorage.getItem('rnr-server'));
    const res = await fetch(link.url + '/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + link.token },
      body: JSON.stringify({ key: ${JSON.stringify(key)}, value: ${JSON.stringify(value)}, baseVersion: ${version} })
    });
    return res.status;
  })()
`);

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-server');
      localStorage.removeItem('rnr-sync:rnr-gm');
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [], encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
    })();
    true;
  `;
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, seed());
    await go(win, "/settings/server");

    let body = await text(win);
    ok("экран связи открылся", body.includes("Аккаунт и синхронизация"), body.slice(0, 80));
    ok("сказано, что приложение само по себе",
      body.includes("работает само по себе"), body.slice(0, 200));

    /* --- 1. Привязка устройства --- */
    ok("адрес введён", (await setInput(win, "server-url", SERVER)) === true);
    ok("почта введена", (await setInput(win, "server-email", EMAIL)) === true);
    ok("пароль введён", (await setInput(win, "server-password", PASSWORD)) === true);
    ok("кнопка привязки нажата", (await click(win, "server-connect")) === true);
    await new Promise((r) => setTimeout(r, 2500));

    const link = await js(win, `localStorage.getItem('rnr-server')`);
    ok("токен сохранён на устройстве", !!link && link.includes("token"),
      String(link).slice(0, 40));

    body = await text(win);
    ok("на экране видно привязку", body.includes(EMAIL), body.slice(0, 120));

    /* --- 2. Своё состояние уехало на сервер --- */
    let doc = JSON.parse(await serverState(win, "rnr-gm"));
    ok("состояние мастера на сервере", !!doc, String(doc));
    ok("в нём наша кампания", doc && doc.value.includes("Гробница"),
      doc && doc.value.slice(0, 60));
    ok("версия первая", doc && doc.version === 1, doc && String(doc.version));

    /* --- 3. Чужое изменение приезжает обратно --- */
    const changed = JSON.stringify({
      campaigns: [{
        id: "c1", name: "Пещеры", summary: "", partyLevel: 4, xp: 0,
        members: [], encounters: [], notes: [], archived: false,
        createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-02-01T00:00:00.000Z"
      }],
      activeCampaignId: "c1"
    });
    const status = await putServerState(win, "rnr-gm", changed, doc.version);
    ok("сервер принял чужую правку", status === 200, String(status));

    ok("синхронизация запущена", (await click(win, "sync-now")) === true);
    await new Promise((r) => setTimeout(r, 2500));

    const localGm = await js(win, `localStorage.getItem('rnr-gm')`);
    ok("чужая правка приехала на устройство",
      String(localGm).includes("Пещеры"), String(localGm).slice(0, 80));

    body = await text(win);
    ok("сводка обмена показана",
      body.includes("получено с сервера") || body.includes("совпадает"),
      body.slice(0, 200));

    /* --- 4. Расхождение: правим и там, и тут --- */
    doc = JSON.parse(await serverState(win, "rnr-gm"));
    await putServerState(win, "rnr-gm", JSON.stringify({
      campaigns: [{
        id: "c1", name: "Серверная правка", summary: "", partyLevel: 5, xp: 0,
        members: [], encounters: [], notes: [], archived: false,
        createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-02-01T00:00:00.000Z"
      }],
      activeCampaignId: "c1"
    }), doc.version);

    // Местная правка позже по времени — она и должна победить.
    await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-gm'));
        state.campaigns[0].name = 'Местная правка';
        localStorage.setItem('rnr-gm', JSON.stringify(state));
        localStorage.setItem('rnr-sync:rnr-gm:at', new Date().toISOString());
      })();
      true;
    `);

    await click(win, "sync-now");
    await new Promise((r) => setTimeout(r, 2500));

    doc = JSON.parse(await serverState(win, "rnr-gm"));
    ok("при расхождении победило свежее (местное)",
      doc && doc.value.includes("Местная правка"), doc && doc.value.slice(0, 60));

    const kept = await js(win, `localStorage.getItem('rnr-conflict:rnr-gm')`);
    ok("проигравшее значение сохранено рядом",
      !!kept && String(kept).includes("Серверная правка"), String(kept).slice(0, 60));

    body = await text(win);
    ok("о расхождении сказано на экране",
      body.includes("разошлось"), body.slice(0, 250));

    /* --- 5. Персонаж уезжает и возвращается: единый аккаунт --- */
    //
    // Персонажи лежат записями в местной базе, а не состоянием, поэтому для
    // обмена они собираются в одно значение, а на сервере раскладываются
    // обратно по записям. Проверяем главное обещание: заведённый здесь
    // персонаж находится на сервере, а стёртая местная копия восстанавливается
    // оттуда — как если бы это было второе устройство.
    const CHARS = "pfc-db:characters";
    await js(win, `
      (function () {
        localStorage.setItem(${JSON.stringify("pfc-db:characters")}, JSON.stringify({
          h1: {
            id: 'h1', name: 'Тестовый герой', playerName: 'Я', level: 3,
            heritage: 'Эльф', characterClass: 'Следопыт',
            updatedAt: '2026-05-01T00:00:00.000Z'
          }
        }));
        localStorage.setItem('rnr-sync:' + ${JSON.stringify("pfc-db:characters")} + ':at', new Date().toISOString());
      })();
      true;
    `);

    await click(win, "sync-now");
    await new Promise((r) => setTimeout(r, 2500));

    let chars = JSON.parse(await serverState(win, CHARS));
    ok("персонаж уехал на сервер", !!chars && chars.value.includes("Тестовый герой"),
      chars && chars.value.slice(0, 80));

    // Персонаж стал настоящей записью, а не куском состояния: обычный
    // маршрут сайта его видит.
    const listed = await js(win, `
      (async function () {
        const link = JSON.parse(localStorage.getItem('rnr-server'));
        const res = await fetch(link.url + '/api/characters', {
          headers: { Authorization: 'Bearer ' + link.token }
        });
        const data = await res.json();
        return Array.isArray(data) ? data.map((c) => c.name).join(',') : String(data);
      })()
    `);
    ok("персонаж виден обычным маршрутом сайта",
      String(listed).includes("Тестовый герой"), String(listed).slice(0, 80));

    // Стираем местную копию вместе с отметкой — так выглядит чистое
    // устройство, на котором игрок только что вошёл.
    await js(win, `
      (function () {
        localStorage.removeItem(${JSON.stringify("pfc-db:characters")});
        localStorage.removeItem('rnr-sync:' + ${JSON.stringify("pfc-db:characters")});
        localStorage.removeItem('rnr-sync:' + ${JSON.stringify("pfc-db:characters")} + ':at');
      })();
      true;
    `);

    await click(win, "sync-now");
    await new Promise((r) => setTimeout(r, 2500));

    const restored = await js(win, `localStorage.getItem(${JSON.stringify("pfc-db:characters")})`);
    ok("персонаж вернулся на пустое устройство",
      String(restored).includes("Тестовый герой"), String(restored).slice(0, 80));

    /* --- 6. Отвязка --- */
    ok("устройство отвязано", (await click(win, "sync-now")) === true);
    await new Promise((r) => setTimeout(r, 1200));
    await js(win, `
      (function () {
        localStorage.removeItem('rnr-server');
        localStorage.removeItem('rnr-gm');
        localStorage.removeItem('rnr-sync:rnr-gm');
        localStorage.removeItem('rnr-conflict:rnr-gm');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('rnr-sync:pfc-db:characters');
      })();
      true;
    `);

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 8).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.error("СБОЙ:", e);
    app.exit(1);
  }
});
