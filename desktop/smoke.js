// Дымовой тест настольной оболочки: запускает НАСТОЯЩИЙ main.js и проверяет,
// что экраны грузятся, localStorage работает и в консоли нет ошибок.
require("./main.js");

const { app, BrowserWindow } = require("electron");

const ROUTES = [
  "/",
  "/character",
  "/inventory",
  "/magic",
  "/encounter",
  "/combat",
  "/search",
  "/more",
  "/development",
  "/world/races",
  "/licenses",
];

const errors = [];
let failures = 0;

function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const wins = BrowserWindow.getAllWindows();
    if (wins.length) return wins[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}

async function load(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await new Promise((r) => setTimeout(r, 700));
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();

    win.webContents.on("console-message", (event) => {
      if (event.level === "error" || event.level === 3) {
        errors.push(`${event.message} (${event.sourceId}:${event.lineNumber})`);
      }
    });
    win.webContents.on("did-fail-load", (_e, code, desc, url) => {
      errors.push(`did-fail-load ${code} ${desc} ${url}`);
    });

    await new Promise((r) => setTimeout(r, 1500));

    // 1. Стабильный origin — от него зависит сохранность localStorage.
    const origin = await win.webContents.executeJavaScript("location.origin");
    ok("origin приложения", origin === "app://roll-and-rune", origin);

    // 2. localStorage пишется и читается.
    const lsWrite = await win.webContents.executeJavaScript(
      "try { localStorage.setItem('rnr-smoke','42'); localStorage.getItem('rnr-smoke') } catch (e) { 'ERR:' + e.message }"
    );
    ok("localStorage доступен", lsWrite === "42", String(lsWrite));

    // 3. Экраны открываются и содержат разметку приложения.
    for (const route of ROUTES) {
      await load(win, route);
      const info = await win.webContents.executeJavaScript(
        "({ len: document.body.innerText.length, title: document.title, path: location.pathname })"
      );
      ok(`экран ${route}`, info.len > 80, `${info.len} симв., ${info.title}`);
    }

    // 3a. Лицензия лежит в самой программе: по десятому пункту OGL её копия
    // прикладывается к каждой копии Open Game Content, а настольная версия
    // работает без сети — ссылкой тут не отделаешься.
    await load(win, "/licenses");
    const ogl = await win.webContents.executeJavaScript(`
      (function () {
        const el = document.querySelector('[data-testid="ogl-text"]');
        const text = el ? el.innerText : "";
        return {
          len: text.length,
          head: text.slice(0, 30),
          clauses: [...Array(15).keys()].every((i) => text.includes((i + 1) + ". ")),
          paizo: text.includes("Copyright 2019, Paizo Inc."),
        };
      })()
    `);
    ok("текст OGL в программе", ogl.len > 6000, `${ogl.len} симв., «${ogl.head}»`);
    ok("все пятнадцать пунктов на месте", ogl.clauses === true);
    ok("раздел 15 с уведомлениями", ogl.paizo === true);

    // Файл лицензии лежит и отдельно — его можно открыть и сохранить.
    const oglFile = await win.webContents.executeJavaScript(
      "fetch('/OGL-1.0a.txt').then(r => r.ok ? r.text() : 'ERR:' + r.status).then(t => t.length).catch(e => 'ERR:' + e.message)"
    );
    ok("файл OGL-1.0a.txt отдаётся", Number(oglFile) > 6000, String(oglFile));

    // 4. localStorage пережил переходы между экранами.
    const lsAfter = await win.webContents.executeJavaScript(
      "localStorage.getItem('rnr-smoke')"
    );
    ok("localStorage после навигации", lsAfter === "42", String(lsAfter));

    // 5. Офлайн-API отвечает (перехватчик fetch внутри приложения).
    const api = await win.webContents.executeJavaScript(
      "fetch('/api/characters').then(r => r.status + ':' + (typeof r.json === 'function')).catch(e => 'ERR:' + e.message)"
    );
    ok("офлайн-API /api/characters", String(api).startsWith("200"), String(api));

    // 6. Несуществующий путь отдаёт 404, а не падение.
    await load(win, "/nope-not-here");
    const nf = await win.webContents.executeJavaScript("document.body.innerText.length");
    ok("404 отрабатывает", nf > 0, `${nf} симв.`);

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 10).forEach((e) => console.log("  " + e.slice(0, 200)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.message);
    app.exit(2);
  }
});
