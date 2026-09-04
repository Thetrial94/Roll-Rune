// Оболочка приложения: три формы навигации по ширине окна, один набор
// разделов, название экрана в верхней полосе.
require("./main.js");
const { app, BrowserWindow } = require("electron");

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
const js = (win, code) => win.webContents.executeJavaScript(code);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function go(win, route, w, h) {
  win.setSize(w, h);
  await pause(250);
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(1500);
}

/** Видно ли элемент на самом деле (а не просто есть в разметке). */
const visible = (win, selector) => js(win, `
  (function () {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  })()
`);

const railLabels = (win) => js(win, `
  (function () {
    const rail = document.querySelector('[data-testid="app-rail"]');
    return rail ? rail.innerText.replace(/\\n+/g, " ") : "";
  })()
`);

const topTitle = (win) => js(win, `
  document.querySelector("header")?.innerText.split("\\n")[0] || ""
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);
    await js(win, `localStorage.setItem('rnr-app-mode','player'); true;`);

    /* --- Телефон: вкладки внизу, боковой полосы нет --- */
    await go(win, "/", 390, 844);
    ok("на телефоне есть вкладки", await visible(win, '[data-testid="app-tabs"]'));
    ok("на телефоне нет боковой полосы",
      !(await visible(win, '[data-testid="app-rail"]')));

    /* --- Планшет: боковая полоса с подписями, вкладок нет --- */
    await go(win, "/", 820, 1000);
    ok("на планшете есть боковая полоса",
      await visible(win, '[data-testid="app-rail"]'));
    ok("на планшете нет вкладок",
      !(await visible(win, '[data-testid="app-tabs"]')));
    let labels = await railLabels(win);
    ok("на узкой полосе есть подписи", labels.includes("Главная") &&
      labels.includes("Лист") && labels.includes("Сумка"), labels.slice(0, 70));

    /* --- Компьютер: подписи и группы --- */
    await go(win, "/", 1280, 900);
    labels = await railLabels(win);
    ok("на ПК видны группы разделов",
      labels.includes("ИГРА") && labels.includes("СПРАВОЧНИКИ"),
      labels.slice(0, 90));
    ok("на ПК доступны все разделы игрока",
      ["Главная", "Лист", "Сумка", "Магия", "Заметки", "История", "Развитие",
       "Магазин", "Мир", "Ритуалы", "Стол", "Поиск", "Ещё"]
        .every((l) => labels.includes(l)), labels.slice(0, 120));

    /* --- Название экрана в верхней полосе --- */
    await go(win, "/inventory", 1280, 900);
    ok("название раздела в полосе", (await topTitle(win)) === "Сумка",
      await topTitle(win));
    await go(win, "/characters", 1280, 900);
    ok("у экрана вне списка своё название",
      (await topTitle(win)) === "Личный кабинет", await topTitle(win));
    await go(win, "/character/edit", 1280, 900);
    ok("вложенный экран называется точнее раздела",
      (await topTitle(win)) === "Редактирование", await topTitle(win));

    /* --- Режим мастера: та же оболочка, другие разделы --- */
    await js(win, `localStorage.setItem('rnr-app-mode','gm'); true;`);
    await go(win, "/gm", 1280, 900);
    labels = await railLabels(win);
    ok("у мастера свои разделы",
      labels.includes("Трекер") && labels.includes("Ширма") &&
        !labels.includes("Сумка"), labels.slice(0, 90));
    ok("оболочка та же: полоса на месте",
      await visible(win, '[data-testid="app-rail"]'));

    /* --- Боевой экран красит полосу в свой цвет --- */
    await js(win, `localStorage.setItem('rnr-app-mode','player'); true;`);
    await go(win, "/combat", 390, 844);
    const combatBar = await js(win, `
      getComputedStyle(document.querySelector("header")).backgroundColor
    `);
    ok("верхняя полоса в бою тёмная",
      combatBar.replace(/\s/g, "") === "rgb(18,63,43)", combatBar);

    win.setSize(1200, 900);
    await pause(300);

    /* --- Боковая полоса сворачивается, и в бою свёрнута сама --- */
    await go(win, "/character", 1440, 900);
    ok("на листе боковая полоса открыта",
      await visible(win, '[data-testid="app-rail"]'));

    await go(win, "/combat", 1440, 900);
    ok("в бою боковая полоса свёрнута",
      !(await visible(win, '[data-testid="app-rail"]')));

    const opened = await js(win, `
      (function () {
        const b = document.querySelector('button[aria-label="Показать боковое меню"]');
        if (b) b.click();
        return !!b;
      })()
    `);
    ok("в бою есть кнопка «Показать боковое меню»", opened === true);
    await pause(500);
    ok("после нажатия полоса появилась",
      await visible(win, '[data-testid="app-rail"]'));

    // Выбор для боя запоминается отдельно: на листе полоса как была.
    await go(win, "/character", 1440, 900);
    ok("выбор в бою не тронул лист",
      await visible(win, '[data-testid="app-rail"]'));

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", e));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
  }
  app.quit();
});
