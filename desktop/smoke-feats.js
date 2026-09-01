// Черты: раскрытие подробностей в мастере повышения, блок черт на листе,
// добавление и удаление черт в редактировании с пересчётом чисел.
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
const clickContains = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.includes(${JSON.stringify(label)}));
    if (b) b.click();
    return !!b;
  })()
`);
const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

// Персонаж 5 уровня с чертой «Крепкое здоровье»: она даёт +1 хит за уровень,
// поэтому её удаление обязано убрать ровно 5 хитов.
function seed(feats) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
          background: '', characterClass: 'Воин', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 5, heroPoints: 0,
          strength: 14, dexterity: 12, constitution: 12,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 60, hpMax: 60, hpCurrent: 60, hpTemp: 0, speed: 25, perception: 0,
          dying: 0, wounded: 0,
          featHpBonus: 1, featSpeedBonus: 0,
          skills: [], feats: ${JSON.stringify(feats)},
          meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: 'Воин', level: 5
      }));
    })(); true;
  `;
}

const hero = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:characters')).hero");

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- 1. Лист персонажа: черта раскрывается и показывает числа --- */
    await js(win, seed(["toughness"]));
    await go(win, "/character");
    let body = await text(win);
    ok("блок черт есть на листе", body.includes("Крепкое здоровье"),
      body.slice(0, 80));
    ok("до раскрытия чисел не видно", !body.includes("Влияние на числа"));

    ok("черта раскрывается", (await clickContains(win, "Крепкое здоровье")) === true);
    await pause(500);
    body = await text(win);
    ok("после раскрытия видно влияние на числа",
      body.toUpperCase().includes("ВЛИЯНИЕ НА ЧИСЛА"), body.slice(0, 120));
    ok("указан эффект за уровень", body.includes("+1 за уровень"));
    ok("посчитано под этого персонажа", body.includes("на 5 уровне"),
      body.slice(body.indexOf("Влияние"), body.indexOf("Влияние") + 200));

    /* --- 2. Мастер повышения: подробности под чертой --- */
    await go(win, "/character/edit");
    ok("мастер открылся", (await clickText(win, "Повысить уровень")) === true);
    await pause(900);
    // Доходим до шага с классовым талантом.
    for (let i = 0; i < 6; i++) {
      const t = await text(win);
      if (t.includes("Классовый талант")) break;
      await clickText(win, "Далее");
      await pause(600);
    }
    body = await text(win);
    if (body.includes("Классовый талант")) {
      ok("шаг классового таланта найден", true);
      ok("до нажатия подробностей нет", !body.toUpperCase().includes("ЧТО ДЕЛАЕТ"));
      const picked = await js(win, `
        (function () {
          const c = document.querySelector('[role="dialog"] .space-y-1\\\\.5 > div');
          const b = c && c.querySelector("button");
          if (b) b.click();
          return !!b;
        })()
      `);
      ok("черта нажата", picked === true);
      await pause(500);
      body = await text(win);
      ok("под чертой появились подробности",
        body.toUpperCase().includes("ЧТО ДЕЛАЕТ"), body.slice(0, 150));
    } else {
      ok("шаг классового таланта найден", false, body.slice(0, 120));
    }
    await clickText(win, "Отмена");
    await pause(400);

    /* --- 3. Редактирование: удаление черты двигает хиты --- */
    await js(win, seed(["toughness"]));
    await go(win, "/character/edit");
    body = await text(win);
    ok("в редактировании есть блок черт", body.includes("Крепкое здоровье"),
      body.slice(0, 80));

    const before = await hero(win);
    ok("исходно 60 хитов и бонус черты 1",
      before.hpMax === 60 && before.featHpBonus === 1,
      `${before.hpMax} / ${before.featHpBonus}`);

    ok("кнопка удаления найдена",
      (await clickAria(win, "Удалить черту «Крепкое здоровье»")) === true);
    await pause(2500);

    const after = await hero(win);
    ok("черта удалена", !(after.feats || []).includes("toughness"),
      JSON.stringify(after.feats));
    // 1 хит за уровень × 5 уровней = 5 хитов уходят вместе с чертой.
    ok("хиты уменьшились ровно на 5", after.hpMax === 55, String(after.hpMax));
    ok("бонус черты обнулился", after.featHpBonus === 0,
      String(after.featHpBonus));

    /* --- 4. Добавление черты возвращает числа --- */
    ok("кнопка добавления найдена", (await clickText(win, "Добавить черту")) === true);
    await pause(500);
    await js(win, `
      (function () {
        const i = document.querySelector('input[placeholder^="Поиск черты"]');
        const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        s.call(i, "Крепкое здоровье");
        i.dispatchEvent(new Event("input", { bubbles: true }));
      })(); true;
    `);
    await pause(600);
    ok("черта найдена и добавлена",
      (await clickAria(win, "Добавить черту «Крепкое здоровье»")) === true);
    await pause(2500);

    const back = await hero(win);
    ok("черта вернулась", (back.feats || []).includes("toughness"),
      JSON.stringify(back.feats));
    ok("хиты вернулись к 60", back.hpMax === 60, String(back.hpMax));
    ok("бонус черты снова 1", back.featHpBonus === 1, String(back.featHpBonus));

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
