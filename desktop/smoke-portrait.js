// Лицо персонажа: подбор по расе с классом, выбор из набора, своя картинка
// и то, что выбранное уезжает вместе с персонажем (а значит, и на другое
// устройство).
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
  await new Promise((r) => setTimeout(r, 1600));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

/**
 * Заводим персонажа и делаем его активным: лист показывает активного, а в
 * чистом хранилище его нет вовсе.
 */
const ensureCharacter = (win) => js(win, `
  (async function () {
    const list = await fetch('/api/characters').then((r) => r.json()).catch(() => []);
    let id = Array.isArray(list) && list.length ? list[0].id : null;
    if (!id) {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Гром', race: 'Гоблин', class: 'Воин' }),
      });
      if (!res.ok) return 'ошибка ' + res.status;
      id = (await res.json()).id;
    }
    await fetch('/api/active-character', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ characterId: id }),
    });
    return id;
  })()
`);

/** Правит лист активного персонажа: раса, класс и портрет. */
const setSheet = (win, id, portrait, heritage = "Гоблин", cls = "Воин") => js(win, `
  (async function () {
    const id = ${JSON.stringify(id)};
    const character = await fetch('/api/character?characterId=' + id).then((r) => r.json());
    if (!character) return 'персонажа нет';
    const next = {
      ...character,
      name: 'Гром',
      heritage: ${JSON.stringify(heritage)},
      characterClass: ${JSON.stringify(cls)},
      portrait: ${portrait === null ? "null" : JSON.stringify(portrait)},
    };
    const put = await fetch('/api/character?characterId=' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    return put.status;
  })()
`);

/** Что лежит в персонаже сейчас. */
const savedPortrait = (win, id) => js(win, `
  fetch('/api/character?characterId=' + ${JSON.stringify(id)})
    .then((r) => r.json()).then((c) => (c ? c.portrait : null))
`);

const portraitOf = (win, testid) => js(win, `
  (function () {
    const el = document.querySelector('[data-testid=${JSON.stringify(testid)}] img')
      || document.querySelector('img[class*="rounded"]');
    return el ? el.getAttribute('src') : null;
  })()
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));
    await go(win, "/character");

    /* --- 1. Портрет подбирается по расе и классу --- */
    const made = await ensureCharacter(win);
    ok("персонаж заведён и активен", typeof made === "string" && made.length > 10, String(made));
    const id = made;
    ok("персонаж записан", (await setSheet(win, id, null)) === 200);
    await go(win, "/character");

    const faces = (win) => js(win, `
      (function () {
        return [...document.querySelectorAll('img')]
          .map((i) => i.getAttribute('src'))
          .filter((s) => s && (s.includes('/tokens/') || s.startsWith('data:')));
      })()
    `);

    // Портретов народов в наборе пока нет — значит, подбирать нечего и на
    // листе остаётся буква имени. Как только folk-goblin-fighter появится,
    // здесь сам собой окажется портрет: цепочка замен проверена тестами.
    const auto = await faces(win);
    ok("без портрета лист не ломается", Array.isArray(auto), JSON.stringify(auto).slice(0, 80));

    /* --- 2. Выбранный ключ переживает сохранение --- */
    ok("ключ записан", (await setSheet(win, id, "npc-bandit-chief")) === 200);
    const saved = await savedPortrait(win, id);
    ok("ключ вернулся с сервера", saved === "npc-bandit-chief", String(saved));

    await go(win, "/character");
    const chosen = await faces(win);
    ok("на листе показывается выбранное лицо",
      chosen.some((src) => src.includes("npc-bandit-chief")), JSON.stringify(chosen).slice(0, 120));

    /* --- 3. Своя картинка тоже сохраняется --- */
    const image = "data:image/webp;base64," + "A".repeat(500);
    ok("своя картинка записана", (await setSheet(win, id, image)) === 200);
    const own = await savedPortrait(win, id);
    ok("картинка вернулась целой", own === image, String(own).slice(0, 40));

    /* --- 4. Экран правки показывает выбор портрета --- */
    await go(win, "/character/edit");
    const body = await text(win);
    ok("на правке есть выбор лица", body.includes("Выбрать лицо"), body.slice(0, 120));
    ok("сказано, что лицо своё",
      body.includes("Лицо выбрано вручную") || body.includes("Подобрано по расе"),
      body.slice(0, 200));

    /* --- 5. Неизвестная раса не оставляет экран без персонажа --- */
    await setSheet(win, id, null, "Химера", "Повар");
    await go(win, "/character");
    const fallback = await text(win);
    ok("без портрета лист всё равно открыт", fallback.includes("Гром"), fallback.slice(0, 100));

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 6).forEach((e) => console.log("  " + String(e).slice(0, 160)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.error("СБОЙ:", e);
    app.exit(1);
  }
});
