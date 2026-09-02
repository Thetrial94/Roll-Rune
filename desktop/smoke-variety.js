// Разнообразие: генератор боёв даёт разные составы при каждом нажатии, фильтр
// «кто нападает» отбирает по дескриптору, а заготовки местности каждый раз
// кладут дороги, реки и дома по-новому.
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
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await new Promise((r) => setTimeout(r, 1400));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

/** Состав боёв на экране: только строки со списком существ. */
const roster = (win) => js(win, `
  (function () {
    return [...document.querySelectorAll("li")]
      .map((li) => li.innerText.replace(/\\s+/g, " ").trim())
      .filter(Boolean)
      .join(" | ");
  })()
`);

/** Клетки местности открытой карты. */
const terrain = (win) => js(win, `
  (function () {
    const s = JSON.parse(localStorage.getItem('rnr-maps') || 'null');
    if (!s) return "";
    const m = s.maps.find((x) => x.id === s.currentId) || s.maps[0];
    const lvl = m.levels[m.level || 0];
    return JSON.stringify(lvl.terrain) + JSON.stringify(lvl.walls || {});
  })()
`);

function seedGm() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-maps');
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Пробная', summary: '', partyLevel: 3, xp: 0,
          members: [], encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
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
    await js(win, seedGm());

    /* --- 1. Генератор боёв: разные составы --- */
    await go(win, "/encounter");
    const rosters = new Set();
    for (let i = 0; i < 6; i += 1) {
      await clickText(win, "Сгенерировать");
      await pause(350);
      rosters.add(await roster(win));
    }
    ok("шесть нажатий дают разные составы", rosters.size >= 4,
      `разных: ${rosters.size}`);

    const screen = await text(win);
    ok("есть шаблон сверх постоянных пяти",
      /Орда|Засада|Стычка|Вожак со стаей/.test(screen));

    /* --- 2. Фильтр «кто нападает» --- */
    const picked = await js(win, `
      (function () {
        const sel = document.querySelector('select[aria-label="Кто нападает"]');
        if (!sel) return null;
        const opt = [...sel.options].find((o) => o.value === "нежить");
        if (!opt) return null;
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLSelectElement.prototype, "value").set;
        setter.call(sel, "нежить");
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      })()
    `);
    ok("в фильтре есть дескрипторы врагов", picked === true);
    await pause(200);
    await clickText(win, "Сгенерировать");
    await pause(400);
    const undead = await roster(win);
    ok("по «нежити» приходит нежить",
      /Скелет|Зомби|Умертвие|Гуль|Злой дух/.test(undead),
      undead.slice(0, 120));

    /* --- 3. Заготовки местности: каждое нажатие — своя карта --- */
    await go(win, "/gm/maps");
    const made = await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.trim() === "Городская улица");
        if (b) b.click();
        return !!b;
      })()
    `);
    ok("карту по заготовке можно создать", made === true);
    await pause(900);

    const shapes = new Set();
    for (const preset of ["town", "forest", "crossing", "dungeon"]) {
      const applied = await js(win, `
        (function () {
          const sel = document.querySelector('select[aria-label="Заготовка местности"]');
          if (!sel) return false;
          const setter = Object.getOwnPropertyDescriptor(
            window.HTMLSelectElement.prototype, "value").set;
          setter.call(sel, ${JSON.stringify(preset)});
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        })()
      `);
      if (!applied) { ok(`заготовка ${preset} применяется`, false); continue; }
      await pause(500);
      shapes.add(await terrain(win));
      // «Ещё вариант»: та же заготовка, другая планировка.
      for (let i = 0; i < 2; i += 1) {
        await js(win, `
          (function () {
            const b = document.querySelector('button[aria-label="Ещё вариант местности"]');
            if (b) b.click();
            return !!b;
          })()
        `);
        await pause(450);
        shapes.add(await terrain(win));
      }
    }
    ok("двенадцать перестилок дают разные карты", shapes.size >= 10,
      `разных: ${shapes.size}`);

    await js(win, `localStorage.removeItem('rnr-maps'); true;`);

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", String(e).slice(0, 180)));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
  }
  app.quit();
});
