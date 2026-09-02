// Штраф скорости от брони: на листе персонажа, в расшифровке и в
// редактировании. Заодно проверяем, что доспехов первой редакции больше нет
// в магазине, а у того, кто уже носит такой, ничего не сломалось.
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

function seed(armorType, strength) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
          background: '', characterClass: 'Воин', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 5, heroPoints: 0,
          strength: ${strength}, dexterity: 12, constitution: 12,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: ${JSON.stringify(armorType)},
          shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 60, hpMax: 60, hpCurrent: 60, hpTemp: 0, dying: 0, wounded: 0,
          speed: 25, perception: 0, skills: [], feats: [],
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

/** Число рядом со значком скорости на листе. */
function speedOnSheet(win) {
  return js(win, `
    (function () {
      const m = document.body.innerText.match(/(\\d+)\\s*фт/);
      return m ? Number(m[1]) : null;
    })()
  `);
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- 1. Без брони --- */
    await js(win, seed("", 12));
    await go(win, "/character");
    ok("без брони скорость своя", (await speedOnSheet(win)) === 25);

    /* --- 2. Тяжёлая броня при слабой Силе: −10 --- */
    await js(win, seed("Латы", 12));
    await go(win, "/character");
    ok("в латах со слабой Силой скорость 15", (await speedOnSheet(win)) === 15);

    /* --- 3. Сила по требованию доспеха смягчает штраф до −5 --- */
    await js(win, seed("Латы", 18));
    await go(win, "/character");
    ok("в латах при Силе 18 скорость 20", (await speedOnSheet(win)) === 20);

    /* --- 4. Средняя броня при нужной Силе штрафа не даёт --- */
    await js(win, seed("Кольчатый доспех", 16));
    await go(win, "/character");
    ok("кольчуга при Силе 16 скорость не трогает",
      (await speedOnSheet(win)) === 25);

    /* --- 5. В редактировании видно и базовую, и итоговую --- */
    await js(win, seed("Латы", 12));
    await go(win, "/character/edit");
    const edit = await text(win);
    ok("в редактировании подписана скорость в броне",
      /→\s*15\s*фт в броне/.test(edit),
      edit.slice(Math.max(0, edit.indexOf("Скорость")), edit.indexOf("Скорость") + 60));
    const field = await js(win, `
      (function () {
        const i = [...document.querySelectorAll("input[type=number]")]
          .find((x) => Number(x.value) === 25);
        return i ? Number(i.value) : null;
      })()
    `);
    ok("в поле по-прежнему базовая скорость", field === 25, String(field));

    /* --- 6. Броня первой редакции ушла из магазина --- */
    await go(win, "/shop");
    const shop = await text(win);
    ok("полосатого доспеха в магазине нет", !shop.includes("Полосатый доспех"));
    ok("эльфийской кольчуги в магазине нет",
      !shop.includes("Эльфийская кольчуга"));

    /* --- 7. …но у того, кто её носит, всё считается --- */
    await js(win, seed("Полосатый доспех", 12));
    await go(win, "/character");
    ok("полосатый доспех всё ещё отнимает 10 футов",
      (await speedOnSheet(win)) === 15);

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
