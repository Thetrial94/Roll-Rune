// Выбор внутри классовых особенностей: он даётся, без него дальше не пускают,
// и выбранное доходит до листа персонажа.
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
  await new Promise((r) => setTimeout(r, 1600));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const clickTestId = (win, id) => js(win, `
  (function () {
    const el = document.querySelector('[data-testid=' + JSON.stringify(${JSON.stringify("")} + ${JSON.stringify(id)}) + ']');
    if (el) el.click();
    return !!el;
  })()
`);
const hasTestId = (win, id) => js(win, `
  !!document.querySelector('[data-testid=' + JSON.stringify(${JSON.stringify(id)}) + ']')
`);
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim().startsWith(${JSON.stringify(label)}));
    if (b) b.click();
    return !!b;
  })()
`);

function seed(characterClass, level) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
          background: '', characterClass: arguments[0],
          size: 'Средний', alignment: '',
          traits: '', deity: '', level: arguments[1], heroPoints: 0,
          strength: 12, dexterity: 14, constitution: 12,
          intelligence: 10, wisdom: 12, charisma: 12,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 60, hpMax: 60, hpCurrent: 60, hpTemp: 0, dying: 0, wounded: 0,
          speed: 25, perception: 0, feats: [],
          skills: [
            { name: 'Акробатика', total: 0, proficiencyLevel: 'trained', ability: 2, item: 0, temp: 0 },
            { name: 'Атлетика', total: 0, proficiencyLevel: 'trained', ability: 1, item: 0, temp: 0 },
            { name: 'Скрытность', total: 0, proficiencyLevel: 'untrained', ability: 2, item: 0, temp: 0 }
          ],
          meleeAttacks: [], rangedAttacks: [],
          weaponProficiencies: [], armorProficiencies: [],
          spells: [], focuses: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: arguments[0], level: arguments[1]
      }));
    })(${JSON.stringify(characterClass)}, ${level}); true;
  `;
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- Монах 6 → 7: «Путь к совершенству» требует выбрать спасбросок --- */
    await js(win, seed("Монах", 6));
    await go(win, "/character/edit");
    ok("кнопка повышения уровня есть", await clickText(win, "Повысить уровень"));
    await pause(1200);

    // Первый шаг — «Уровень», второй — классовые особенности.
    await clickText(win, "Далее");
    await pause(900);
    const body = await text(win);
    ok("шаг классовых особенностей открылся",
      body.includes("Классовые особенности"), body.slice(0, 80));
    ok("выбор пути показан",
      await hasTestId(win, "class-choice-monk-path-1"));

    const nextDisabled = () => js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.trim().startsWith("Далее"));
        return b ? b.disabled : null;
      })()
    `);
    ok("без выбора дальше не пускают", (await nextDisabled()) === true);
    ok("подсказка называет, чего не хватает",
      (await text(win)).toLowerCase().includes("путь к совершенству"));

    ok("вариант «Воля» выбирается",
      await clickTestId(win, "class-choice-option-path-will"));
    await pause(500);
    ok("после выбора кнопка ожила", (await nextDisabled()) === false);

    /* --- Доводим мастер до конца, отвечая на встречные шаги --- */
    for (let i = 0; i < 16; i++) {
      const t = await text(win);
      if (t.includes("Подтвердить повышение")) break;
      if ((await nextDisabled()) === true) {
        // Шаг требует выбора — берём первый предложенный вариант.
        const picked = await js(win, `
          (function () {
            const dlg = document.querySelector('[role=dialog]') || document.body;
            const btn = [...dlg.querySelectorAll("button")].find((b) => {
              const t = b.innerText.trim();
              return t && !t.startsWith("Далее") && !t.startsWith("Назад") &&
                !t.startsWith("Отмена") && !b.disabled && b.offsetParent !== null;
            });
            if (btn) btn.click();
            return btn ? btn.innerText.trim().slice(0, 30) : null;
          })()
        `);
        if (picked === null) break;
        await pause(400);
        continue;
      }
      if (!(await clickText(win, "Далее"))) break;
      await pause(600);
    }
    const applied = await clickText(win, "Подтвердить повышение");
    ok("повышение применено", applied);
    await pause(2200);

    /* --- Выбор доехал до персонажа и поднял спасбросок --- */
    const saved = await js(win, `
      (function () {
        const db = JSON.parse(localStorage.getItem('pfc-db:characters') || '{}');
        const h = db.hero || {};
        return JSON.stringify({
          level: h.level,
          choices: h.classChoices || null,
          willBase: h.willBase,
          reflexBase: h.reflexBase
        });
      })()
    `);
    const parsed = JSON.parse(saved);
    ok("выбор записан в персонажа",
      parsed.choices && parsed.choices["monk-path-1"] === "path-will", saved);
    // Монах 7 уровня: Воля по таблице класса — эксперт (7 + 4 = 11), а с
    // выбранным путём — мастер (7 + 6 = 13).
    ok("Воля поднялась до мастера", parsed.willBase === 13, String(parsed.willBase));
    ok("остальные спасброски не тронуты", parsed.reflexBase !== 13,
      String(parsed.reflexBase));

    /* --- Выбор виден на листе --- */
    await go(win, "/character");
    const sheet = await text(win);
    ok("на листе написан путь", /Путь к совершенству/i.test(sheet));
    ok("и выбранный вариант", /Воля/.test(sheet));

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
