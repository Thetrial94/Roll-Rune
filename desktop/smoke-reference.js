// Ширма мастера: таблицы, поиск по состояниям, шпаргалка в трекере.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (l, c, e = "") => { if (!c) failures++; console.log(`${c ? "OK  " : "FAIL"} ${l}${e ? " — " + e : ""}`); };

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
  await new Promise((r) => setTimeout(r, 1100));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const TYPE = `
window.__type = function (el, v) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};
true;
`;

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));
    await js(win, `localStorage.setItem('rnr-app-mode','gm'); true;`);

    await go(win, "/gm/reference");
    let body = await text(win);
    ok("ширма открылась", body.includes("Ширма мастера"));
    ok("есть таблица сложностей", body.includes("Сложности по уровню"));
    ok("есть простые сложности", body.includes("Простые сложности"));
    ok("есть степени успеха", body.includes("Критический успех"));
    ok("есть штраф за серию атак", body.includes("Штраф за серию атак"));
    ok("есть укрытие", body.includes("Стандартное укрытие"));
    ok("есть состояния", body.includes("Напуган") && body.includes("Схвачен"));

    // Значения сложностей видны. Раньше это была таблица со своей полосой
    // прокрутки, теперь — плитки «уровень / КС», поэтому читаем их.
    const dcRows = await js(win, `
      (function () {
        const heading = [...document.querySelectorAll("h2")]
          .find((h) => h.innerText.trim() === "Сложности по уровню");
        const card = heading && heading.parentElement;
        if (!card) return "[]";
        // Берём подписи по элементам плитки: разбор текста регулярками через
        // несколько уровней экранирования — источник ошибок, а не проверки.
        const rows = [...card.querySelectorAll("li")]
          .map((li) => [...li.children].map((el) => el.innerText.trim()));
        return JSON.stringify(rows);
      })()
    `);
    const parsed = JSON.parse(dcRows);
    ok("все уровни на виду", parsed.length === 22, String(parsed.length));
    ok("уровень -1 даёт КС 13",
      parsed[0] && parsed[0][0] === "-1" && parsed[0][1] === "13",
      (parsed[0] || []).join("/"));
    const last = parsed[parsed.length - 1] || [];
    ok("уровень 20 даёт КС 40", last[0] === "20" && last[1] === "40",
      last.join("/"));

    // Поиск по состояниям.
    await js(win, TYPE);
    await js(win, `
      window.__type(document.querySelector('input[aria-label="Поиск по состояниям"]'), "напуган");
      true;
    `);
    await new Promise((r) => setTimeout(r, 500));
    body = await text(win);
    ok("поиск нашёл состояние", body.includes("Напуган"));
    ok("поиск отсёк остальные", !body.includes("Обездвижен"));

    // Шпаргалка в трекере.
    await js(win, `
      (function () {
        const c = (id, name) => ({ id, baseName: name, name, kind: 'creature',
          initiative: 10, hp: 6, hpMax: 6, conditions: [], dead: false });
        localStorage.setItem('rnr-battles', JSON.stringify({
          battles: [{ id: 'b1', campaignId: null, title: 'Бой',
            state: { id: 'e1', title: 'Бой', round: 1, turnIndex: 0,
                     createdAt: '2026-01-01T00:00:00.000Z', order: [c('x','Гоблин')] },
            xpAward: 0, status: 'active',
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
          currentId: 'b1' }));
      })();
      true;
    `);
    await go(win, "/encounter/run");
    body = await text(win);
    ok("шпаргалка есть в трекере", body.includes("Ширма: состояния"));
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Ширма: состояния")).click();
      true;
    `);
    await new Promise((r) => setTimeout(r, 500));
    body = await text(win);
    ok("шпаргалка раскрылась", body.includes("Ошеломлён") && body.includes("Опрокинут"));

    /* --- Лица в справочнике мира: подбор по умолчанию и свой выбор --- */
    await js(win, `localStorage.removeItem('rnr-world-art'); true;`);
    await go(win, "/world/races/humans");
    const faceOf = (win) => js(win, `
      (function () {
        const img = [...document.querySelectorAll("img")]
          .map((i) => i.getAttribute("src"))
          .find((s) => s && s.includes("/tokens/"));
        return img || "";
      })()
    `);
    let face = await faceOf(win);
    ok("у расы лицо из набора, а не заглушка", face.includes("/tokens/folk-human.webp"), face.slice(0, 80));
    body = await text(win);
    ok("есть кнопка смены лица", body.includes("Изменить лицо"), body.slice(0, 120));

    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Изменить лицо")).click();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    const pool = await js(win, `
      (function () {
        const all = [...document.querySelectorAll('button[aria-label^="Лицо: "]')];
        const imgs = all.map((b) => b.querySelector("img").getAttribute("src"));
        return { total: all.length, foreign: imgs.filter((s) => !s.includes("/folk-human")).length };
      })()
    `);
    ok("предлагаются только люди", pool.total > 10 && pool.foreign === 0, JSON.stringify(pool));
    const picked = await js(win, `
      (function () {
        const b = document.querySelector('button[aria-label="Лицо: Человек, плут"]');
        if (!b) return "";
        b.click();
        return "ok";
      })()
    `);
    ok("лицо выбирается руками", picked === "ok", String(picked));
    await new Promise((r) => setTimeout(r, 400));
    face = await faceOf(win);
    ok("показано выбранное лицо", face.includes("folk-human-rogue"), face.slice(0, 80));

    await go(win, "/world");
    face = await js(win, `
      (function () {
        const img = [...document.querySelectorAll("img")]
          .map((i) => i.getAttribute("src"))
          .find((s) => s && s.includes("folk-human-rogue"));
        return img || "";
      })()
    `);
    ok("выбор виден и в списке", face.includes("folk-human-rogue"), face.slice(0, 80));

    await go(win, "/world/locations/port-city");
    body = await text(win);
    ok("у места лицо не меняется", !body.includes("Изменить лицо"), body.slice(0, 120));

    await go(win, "/world/races/humans");
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Как было")).click();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    face = await faceOf(win);
    ok("возврат к подбору по умолчанию", face.includes("/tokens/folk-human.webp"), face.slice(0, 80));

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 6).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;
    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.message);
    app.exit(2);
  }
});
