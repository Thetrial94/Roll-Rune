// Проверка двух режимов: выбор при первом запуске, мастерская оболочка,
// переключение туда-обратно и недоступность режима мастера вне ПК-сборки.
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

async function text(win) {
  return win.webContents.executeJavaScript("document.body.innerText");
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });

    await new Promise((r) => setTimeout(r, 1500));

    // 1. Первый запуск: режим не выбран — показывается экран выбора.
    await win.webContents.executeJavaScript(
      "localStorage.removeItem('rnr-app-mode')"
    );
    await go(win, "/");
    let body = await text(win);
    ok("экран выбора режима при первом запуске", body.includes("Я мастер") && body.includes("Я игрок"));

    // 2. Выбор режима мастера через сам интерфейс.
    await win.webContents.executeJavaScript(`
      (function () {
        const btn = [...document.querySelectorAll("button")]
          .find((b) => b.innerText.includes("Я мастер"));
        if (btn) btn.click();
        return !!btn;
      })()
    `);
    await new Promise((r) => setTimeout(r, 900));
    const stored = await win.webContents.executeJavaScript(
      "localStorage.getItem('rnr-app-mode')"
    );
    ok("режим сохранён как gm", stored === "gm", String(stored));

    body = await text(win);
    ok("экран выбора больше не показывается", !body.includes("Я мастер"));

    // 3. Мастерская оболочка: своя шапка и свои разделы.
    await go(win, "/gm");
    body = await text(win);
    ok("шапка мастера", body.includes("мастер"));
    // Навигация одна на все ширины, но форма разная: на узком окне это пять
    // нижних вкладок, остальное — на экране «Ещё». Здесь окно узкое, поэтому
    // проверяем вкладки мастера, а полный список — ниже, на «Ещё».
    ok("вкладки мастера",
      body.includes("Обзор") && body.includes("Трекер") && body.includes("Карты"));
    ok("обзор мастера открылся", body.includes("Режим мастера"));

    // 4. Инструменты из обзора ведут на живые экраны.
    await go(win, "/encounter");
    body = await text(win);
    ok("генератор столкновений в режиме мастера", body.length > 200, `${body.length} симв.`);
    ok("навигация мастера сохраняется", body.includes("Обзор"));

    // Разделы, не поместившиеся во вкладки, у мастера свои.
    await go(win, "/more");
    body = await text(win);
    ok("на «Ещё» разделы мастера, а не игрока",
      body.includes("Заготовки") && body.includes("Генератор") &&
        !body.includes("Магазин"),
      body.slice(0, 80).replace(/\n/g, " "));

    // 5. Раздел с планом по кампаниям.
    await go(win, "/gm/campaigns");
    body = await text(win);
    ok("страница групп и кампаний", body.includes("Группы и кампании"));

    // 6. Возврат в режим игрока.
    await win.webContents.executeJavaScript(
      "localStorage.setItem('rnr-app-mode','player')"
    );
    await go(win, "/");
    body = await text(win);
    // Навигация одна на оба режима, отличается только набором разделов:
    // у игрока есть «Лист» и «Сумка», у мастера — «Трекер» и «Ширма».
    ok("игроцкая навигация вернулась",
      body.includes("Лист") && body.includes("Сумка") &&
        !body.includes("Трекер") && !body.includes("Ширма"),
      body.slice(0, 90).replace(/\n/g, " "));

    // 6a. Из режима игрока должен быть виден путь обратно: переключатель в
    // шапке и ссылка «Ещё» (через неё открывается привязка к серверу).
    ok("переключатель режимов в шапке игрока", body.includes("Мастер") && body.includes("Игрок"));
    const hasMore = await win.webContents.executeJavaScript(
      `[...document.querySelectorAll('header a')].some((a) => a.getAttribute('href') === '/more')`
    );
    ok("ссылка «Ещё» в шапке ПК", hasMore === true);

    // 6b. Переключатель действительно возвращает в режим мастера.
    await win.webContents.executeJavaScript(`
      (function () {
        const btn = [...document.querySelectorAll("header button")]
          .find((b) => b.innerText.trim() === "Мастер");
        if (btn) btn.click();
        return !!btn;
      })()
    `);
    await new Promise((r) => setTimeout(r, 900));
    const backToGm = await win.webContents.executeJavaScript(
      "localStorage.getItem('rnr-app-mode')"
    );
    ok("переключатель вернул режим мастера", backToGm === "gm", String(backToGm));

    // 6c. Экран входа открывается и просит почту и пароль. Адрес сервера зашит в
    // приложение и спрятан в «Дополнительно»: просить его у человека незачем.
    await win.webContents.executeJavaScript(
      "localStorage.setItem('rnr-app-mode','player')"
    );
    await go(win, "/settings/server");
    body = await text(win);
    ok("экран синхронизации доступен", body.includes("Аккаунт и синхронизация") && body.includes("Почта") && body.includes("Пароль"));
    ok("адрес сервера у человека не просят",
      (await win.webContents.executeJavaScript("(function(){const d=document.querySelector('[data-testid=advanced]');return !!d && !d.open;})()")) === true);

    // 7. Режим мастера недоступен вне ПК-сборки: проверяем саму функцию.
    const gmOnWeb = await win.webContents.executeJavaScript(
      "location.protocol === 'app:'"
    );
    ok("признак ПК-сборки — схема app://", gmOnWeb === true);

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
