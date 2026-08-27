// Статблок существа в трекере: спасброски, удары и способности под рукой,
// без книги. Проверяем связь по записи бестиария и по названию.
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
  await new Promise((r) => setTimeout(r, 1500));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

/** Разворачивает строку участника: нажатие по его имени. */
const expandRow = (win, name) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.split("\\n")[0].trim() === ${JSON.stringify(name)});
    if (b) b.click();
    return !!b;
  })()
`);

const statblock = (win) => js(win, `
  (function () {
    const el = document.querySelector('[data-testid="creature-statblock"]');
    return el ? el.innerText.replace(/\\n/g, ' | ') : null;
  })()
`);

function seed(order) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.setItem('rnr-battles', JSON.stringify({
        battles: [{ id: 'b1', campaignId: null, title: 'Засада',
          state: { id: 'e1', title: 'Засада', round: 1, turnIndex: 0,
                   createdAt: '2026-01-01T00:00:00.000Z',
                   order: ${JSON.stringify(order)} },
          xpAward: 0, status: 'active',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z' }],
        currentId: 'b1' }));
    })();
    true;
  `;
}

const creature = (id, name, patch = {}) => ({
  id,
  baseName: name,
  name,
  kind: "creature",
  initiative: 12,
  hp: 20,
  hpMax: 20,
  conditions: [],
  dead: false,
  ac: 15,
  level: 1,
  ...patch,
});

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, seed([
      {
        id: "p1", baseName: "Мираэль", name: "Мираэль", kind: "player",
        initiative: 18, hp: 30, hpMax: 30, conditions: [], dead: false,
      },
      creature("c1", "Питон", { creatureId: "python" }),
      creature("c2", "Гоблин-воин", { hp: 6, hpMax: 6, ac: 16, level: -1 }),
      creature("c3", "Химера", {
        creatureId: "chimera", hp: 150, hpMax: 150, ac: 29, level: 9,
      }),
      creature("c4", "Выдуманная тварь", { creatureId: "nothing" }),
    ]));

    await go(win, "/encounter/run");
    let body = await text(win);
    ok("бой открыт", body.includes("Засада"), body.slice(0, 60));
    ok("свёрнутая строка обещает статблок",
      body.includes("статблок · существо"), body.slice(0, 200));

    /* --- 1. Существо со связью по записи бестиария --- */
    ok("строка питона развёрнута", (await expandRow(win, "Питон")) === true);
    await new Promise((r) => setTimeout(r, 600));
    let block = await statblock(win);
    ok("статблок показан", !!block, String(block));
    ok("спасброски на месте",
      block.includes("Стойкость +8") && block.includes("Реакция +10") &&
      block.includes("Воля +4"), String(block));
    ok("удар с бонусом и уроном",
      block.includes("Челюсти") && block.includes("+8") &&
      block.includes("1к8+3 колющий"), String(block));
    ok("трейты удара видны", block.includes("захват"), String(block));
    ok("способность с английским названием",
      block.includes("Сжатие (Constrict)"), String(block));
    ok("текст способности объясняет механику",
      block.includes("КС 17"), String(block));
    ok("навыки перечислены", block.includes("Навыки:"), String(block));
    ok("источник указан", block.includes("AoN"), String(block));
    ok("подстройки нет",
      (await js(win, `!document.querySelector('[data-testid="statblock-adjust"]')`)) === true);

    // Свернём обратно.
    await expandRow(win, "Питон");
    await new Promise((r) => setTimeout(r, 400));

    /* --- 2. Старый бой без записи бестиария: связь по названию --- */
    ok("строка гоблина развёрнута",
      (await expandRow(win, "Гоблин-воин")) === true);
    await new Promise((r) => setTimeout(r, 600));
    block = await statblock(win);
    ok("статблок нашёлся по названию", !!block, String(block));
    ok("у гоблина свой удар",
      block.includes("Собакорез"), String(block));
    await expandRow(win, "Гоблин-воин");
    await new Promise((r) => setTimeout(r, 400));

    /* --- 3. Подстроенное существо предупреждает о поправке --- */
    ok("строка химеры развёрнута", (await expandRow(win, "Химера")) === true);
    await new Promise((r) => setTimeout(r, 600));
    block = await statblock(win);
    ok("химера показывает статблок", !!block, String(block));
    const adjust = await js(win, `
      (function () {
        const el = document.querySelector('[data-testid="statblock-adjust"]');
        return el ? el.innerText : null;
      })()
    `);
    ok("элитное существо предупреждает о поправке",
      adjust && adjust.includes("на 2 выше"), String(adjust));
    await expandRow(win, "Химера");
    await new Promise((r) => setTimeout(r, 400));

    /* --- 4. Существо не из бестиария статблока не выдумывает --- */
    ok("строка выдуманной твари развёрнута",
      (await expandRow(win, "Выдуманная тварь")) === true);
    await new Promise((r) => setTimeout(r, 600));
    ok("для чужого существа статблока нет",
      (await statblock(win)) === null);
    ok("игрок статблока не получает",
      (await expandRow(win, "Мираэль")) === true);
    await new Promise((r) => setTimeout(r, 600));
    ok("у игрока пусто", (await statblock(win)) === null);

    await js(win, `localStorage.removeItem('rnr-battles'); true;`);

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
