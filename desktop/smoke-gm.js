// Проверка кампаний мастера: создание, состав группы, сохранность, обзор.
require("./main.js");

const { app, BrowserWindow } = require("electron");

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
  await new Promise((r) => setTimeout(r, 900));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

/** Вводит значение в поле так, чтобы React увидел изменение. */
const TYPE_HELPER = `
window.__type = function (el, value) {
  const proto = el instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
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
    await js(win, "localStorage.setItem('rnr-app-mode','gm'); localStorage.removeItem('rnr-gm')");

    // 1. Пустое состояние.
    await go(win, "/gm/campaigns");
    let body = await text(win);
    ok("пустой список кампаний", body.includes("Пока ни одной кампании"));

    // 2. Создание кампании через интерфейс.
    await js(win, TYPE_HELPER);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Название новой кампании"]');
        window.__type(input, "Гробница Забытого Короля");
        document.querySelector('button[aria-label="Создать"]').click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 800));
    body = await text(win);
    ok("кампания появилась в списке", body.includes("Гробница Забытого Короля"));
    ok("кампания сразу активна", body.includes("Активная кампания"));

    // 3. Добавление игроков.
    await js(win, TYPE_HELPER);
    for (let i = 0; i < 3; i++) {
      await js(win, `
        [...document.querySelectorAll("button")]
          .find((b) => b.innerText.includes("Добавить игрока")).click()
      `);
      await new Promise((r) => setTimeout(r, 250));
    }
    body = await text(win);
    ok("в составе три игрока", body.includes("3 игрок"));

    // 4. Заполняем участника и уровни.
    await js(win, TYPE_HELPER);
    await js(win, `
      (function () {
        const players = document.querySelectorAll('input[aria-label="Имя игрока"]');
        window.__type(players[0], "Аня");
        const chars = document.querySelectorAll('input[aria-label="Имя персонажа"]');
        window.__type(chars[0], "Мираэль");
        const levels = document.querySelectorAll('input[aria-label="Уровень"]');
        window.__type(levels[0], "5");
        window.__type(levels[1], "5");
        window.__type(levels[2], "4");
      })()
    `);
    await new Promise((r) => setTimeout(r, 700));

    const stored = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    const members = stored.campaigns[0].members;
    ok("имя игрока сохранено", members[0].playerName === "Аня", members[0].playerName);
    ok("персонаж сохранён", members[0].characterName === "Мираэль");
    ok("уровни сохранены", members.map((m) => m.level).join(",") === "5,5,4",
      members.map((m) => m.level).join(","));

    // 5. Подсказка по уровню партии (среднее 4.67 → 5).
    body = await text(win);
    ok("подсказка уровня партии", body.includes("По составу: 5"));
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("По составу")).click()
    `);
    await new Promise((r) => setTimeout(r, 600));
    const level = await js(win, "JSON.parse(localStorage.getItem('rnr-gm')).campaigns[0].partyLevel");
    ok("уровень партии применён", level === 5, String(level));

    // 6. Вторая кампания и переключение активной.
    await js(win, TYPE_HELPER);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Название новой кампании"]');
        window.__type(input, "Пробная партия");
        document.querySelector('button[aria-label="Создать"]').click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 800));
    let saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("две кампании", saved.campaigns.length === 2, String(saved.campaigns.length));
    ok("активная не перехвачена", saved.campaigns[0].id === saved.activeCampaignId);

    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Сделать активной")).click()
    `);
    await new Promise((r) => setTimeout(r, 600));
    saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("активная переключилась", saved.campaigns[1].id === saved.activeCampaignId);

    // 7. Данные переживают перезапуск экрана.
    await go(win, "/gm/campaigns");
    body = await text(win);
    ok("кампании на месте после перезагрузки",
      body.includes("Гробница Забытого Короля") && body.includes("Пробная партия"));

    // 8. Обзор мастера показывает активную кампанию.
    await go(win, "/gm");
    body = await text(win);
    ok("обзор показывает активную кампанию", body.includes("Пробная партия"));
    ok("обзор показывает уровень партии", /уровень партии/i.test(body));

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 8).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.message);
    app.exit(2);
  }
});
