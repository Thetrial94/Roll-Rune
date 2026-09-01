// Народы и наследия: старый персонаж-полуэльф читается правильно, новый
// заводится народом плюс наследием, черты предка берутся из обоих наборов.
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
  await new Promise((r) => setTimeout(r, 1300));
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

function seed(heritage, versatile, level = 0) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '',
          heritage: ${JSON.stringify(heritage)},
          ${versatile ? `versatileHeritage: ${JSON.stringify(versatile)},` : ""}
          background: '', characterClass: 'Следопыт', size: 'Средний',
          alignment: '', traits: '', deity: '', level: ${level}, heroPoints: 0,
          strength: 10, dexterity: 10, constitution: 10,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 0, hpMax: 0, hpCurrent: 0, hpTemp: 0, dying: 0, wounded: 0,
          speed: 25, perception: 0, skills: [], feats: [],
          meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: ${JSON.stringify(heritage)},
        characterClass: 'Следопыт', level: ${level}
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

    /* --- 1. Старый персонаж-полуэльф --- */
    await js(win, seed("Полуэльф", null));
    await go(win, "/character");
    let body = await text(win);
    ok("наследие показано как народ плюс наследие",
      body.includes("Человек · полуэльф"), body.slice(0, 100));
    ok("сказано, что народ выведен",
      body.includes("Народ выведен"), body.slice(0, 100));

    /* --- 2. Мастер даёт черты обоих наборов --- */
    // Уровень 8 → 9: родовой талант на девятом есть, а повышений характеристик
    // на нём нет, поэтому мастер доходит до нужного шага без выборов.
    await js(win, seed("Полуэльф", null, 8));
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(900);
    for (let i = 0; i < 10; i++) {
      const t = await text(win);
      if (/[Рр]одовой талант|талант предка/.test(t)) break;
      await clickText(win, "Далее");
      await pause(500);
    }
    const feats = await js(win, `
      (function () {
        const d = document.querySelector('[role="dialog"]');
        return d ? d.innerText : "";
      })()
    `);
    // «Заимствованный заговор» и «Общая подготовка» — черты людей,
    // «Эльфийские знания» и «Родовое долголетие» — полуэльфов. До правки в
    // списке был только один из двух наборов.
    const hasHuman = /Заимствованный заговор|Общая подготовка|Горделивое упрямство/i.test(feats);
    const hasHalfElf = /Эльфийск|Родовое долголетие|Родовая лингвистика/i.test(feats);
    ok("в списке есть человеческие черты", hasHuman, feats.slice(0, 200));
    ok("и полуэльфийские тоже", hasHalfElf, feats.slice(0, 200));
    await clickText(win, "Отмена");
    await pause(400);

    /* --- 3. Новая схема: дварф с наследием аасимара --- */
    await js(win, seed("Дварф", "Аасимар"));
    await go(win, "/character");
    body = await text(win);
    ok("народ и наследие раздельно", body.includes("Дварф · аасимар"),
      body.slice(0, 100));
    ok("про выведенный народ не пишем", !body.includes("Народ выведен"));

    /* --- 4. Создание: наследия нет среди народов --- */
    await go(win, "/characters");
    ok("кнопка создания найдена",
      (await clickText(win, "Создать персонажа")) === true ||
      (await clickText(win, "Новый персонаж")) === true);
    await pause(700);
    body = await text(win);
    if (body.includes("Выберите расу") || body.includes("народ")) {
      ok("тифлинга среди народов нет", !/Тифлинг/.test(body.split("класс")[0]),
        body.slice(0, 160));
    } else {
      ok("окно создания открылось", false, body.slice(0, 120));
    }

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    for (const e of errors.slice(0, 5)) console.log("  ", String(e).slice(0, 160));
    console.log("");
    console.log(failures === 0 ? "ИТОГ: всё зелёное" : `ИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("СБОЙ:", e);
    app.exit(1);
  }
});
