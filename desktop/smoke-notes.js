// Проверка записей по кампании: создание разных видов, правка, закрепление,
// фильтры, поиск, привязка к кампании и сохранность.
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
  await new Promise((r) => setTimeout(r, 1000));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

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

const clickByText = (win, label) => js(win, `
  (function () {
    const btn = [...document.querySelectorAll("button")]
      .find((b) => b.innerText.trim() === ${JSON.stringify(label)});
    if (btn) btn.click();
    return !!btn;
  })()
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Две кампании: проверим, что записи не перетекают между столами.
    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'gm');
        const mk = (id, name) => ({
          id, name, summary: '', partyLevel: 3, members: [], encounters: [],
          notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        });
        localStorage.setItem('rnr-gm', JSON.stringify({
          campaigns: [mk('c1', 'Гробница'), mk('c2', 'Другой стол')],
          activeCampaignId: 'c1'
        }));
      })();
      true;
    `);

    // 1. Пустое состояние.
    await go(win, "/gm/notes");
    let body = await text(win);
    ok("экран записей открылся", body.includes("Записи по кампании"));
    ok("видна активная кампания", body.includes("Гробница"));
    ok("пустое состояние", body.includes("Записей пока нет"));

    // 2. Создание записи вида NPC.
    ok("кнопка создания NPC сработала", (await clickByText(win, "NPC")) === true);
    await new Promise((r) => setTimeout(r, 700));

    await js(win, TYPE_HELPER);
    await js(win, `
      (function () {
        window.__type(document.getElementById("note-title"), "Староста Гарен");
        window.__type(document.getElementById("note-body"), "Живёт у моста, знает про контрабанду");
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 700));

    let saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    let notes = saved.campaigns[0].notes;
    ok("запись сохранена", notes.length === 1, String(notes.length));
    ok("заголовок записан", notes[0].title === "Староста Гарен", notes[0].title);
    ok("текст записан", notes[0].body.includes("контрабанду"));
    ok("вид записи — NPC", notes[0].kind === "npc", notes[0].kind);

    // 3. Запись вида «Сессия» получает дату и заголовок автоматически.
    ok("кнопка создания сессии сработала", (await clickByText(win, "Сессия")) === true);
    await new Promise((r) => setTimeout(r, 700));
    saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    const session = saved.campaigns[0].notes.find((n) => n.kind === "session");
    ok("сессия создана", !!session);
    ok("у сессии проставлена дата", /^\d{4}-\d{2}-\d{2}$/.test(session.date), session.date);
    ok("у сессии есть заголовок", session.title.startsWith("Сессия от"), session.title);

    // 4. Закрепление поднимает запись наверх.
    await go(win, "/gm/notes");
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Староста Гарен")).click()
    `);
    await new Promise((r) => setTimeout(r, 500));
    ok("закрепление сработало", (await clickByText(win, "Закрепить")) === true);
    await new Promise((r) => setTimeout(r, 700));
    saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("запись закреплена",
      saved.campaigns[0].notes.find((n) => n.kind === "npc").pinned === true);

    const firstInList = await js(win, `
      document.querySelector("aside ul li button").innerText
    `);
    ok("закреплённая запись первая в списке", firstInList.includes("Староста Гарен"), firstInList);

    // 5. Фильтр по виду.
    await js(win, `
      [...document.querySelectorAll('button[aria-pressed]')]
        .find((b) => b.innerText.trim() === "Сессия").click()
    `);
    await new Promise((r) => setTimeout(r, 500));
    let listText = await js(win, "document.querySelector('aside').innerText");
    ok("фильтр по виду скрыл NPC", !listText.includes("Староста Гарен"));

    await js(win, `
      [...document.querySelectorAll('button[aria-pressed]')]
        .find((b) => b.innerText.trim() === "Все").click()
    `);
    await new Promise((r) => setTimeout(r, 500));

    // 6. Поиск по тексту.
    await js(win, TYPE_HELPER);
    await js(win, `
      window.__type(document.querySelector('input[aria-label="Поиск по записям"]'), "контрабанд");
      true;
    `);
    await new Promise((r) => setTimeout(r, 600));
    listText = await js(win, "document.querySelector('aside').innerText");
    ok("поиск нашёл по тексту", listText.includes("Староста Гарен"));
    ok("поиск отсёк лишнее", !listText.includes("Сессия от"));

    // 7. Записи привязаны к своей кампании.
    await js(win, `
      (function () {
        const s = JSON.parse(localStorage.getItem('rnr-gm'));
        s.activeCampaignId = 'c2';
        localStorage.setItem('rnr-gm', JSON.stringify(s));
      })();
      true;
    `);
    await go(win, "/gm/notes");
    body = await text(win);
    ok("у второго стола свои записи", body.includes("Другой стол") && body.includes("Записей пока нет"));

    // 8. Возврат к первой кампании — записи на месте.
    await js(win, `
      (function () {
        const s = JSON.parse(localStorage.getItem('rnr-gm'));
        s.activeCampaignId = 'c1';
        localStorage.setItem('rnr-gm', JSON.stringify(s));
      })();
      true;
    `);
    await go(win, "/gm/notes");
    body = await text(win);
    ok("записи первой кампании не потерялись", body.includes("Староста Гарен"));

    // 9. Удаление.
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Староста Гарен")).click()
    `);
    await new Promise((r) => setTimeout(r, 500));
    await clickByText(win, "Удалить");
    await new Promise((r) => setTimeout(r, 600));
    // Подтверждение живёт в тосте: в редакторе кнопка называется так же,
    // поэтому ищем именно внутри всплывающего уведомления.
    const confirmed = await js(win, `
      (function () {
        const btn = [...document.querySelectorAll('[data-sonner-toast] button')]
          .find((b) => b.innerText.trim() === "Удалить");
        if (btn) btn.click();
        return !!btn;
      })()
    `);
    ok("подтверждение удаления найдено", confirmed === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("запись удалена",
      !saved.campaigns[0].notes.some((n) => n.title === "Староста Гарен"));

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
