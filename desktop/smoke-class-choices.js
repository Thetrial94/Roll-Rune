// Выбор внутри классовой особенности доходит до игрока.
//
// Чемпион три года не получал божественного союзника: особенность 3 уровня
// звалась «Благословением преданного», а мастер повышения искал «Божественного
// союзника» — и молча не показывал выбор. Расхождение с книгой было только в
// названии, поэтому и не бросалось в глаза.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (l, c, e = "") => {
  if (!c) failures++;
  console.log(`${c ? "OK  " : "FAIL"} ${l}${e ? " — " + e : ""}`);
};
async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(2000);
}
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

function seed(characterClass, level, classChoices) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const skills = [
        { name: 'Религия', total: 8, proficiencyLevel: 'trained', ability: 2, item: 0, temp: 0 }
      ];
      const classChoices = ${JSON.stringify(classChoices)};
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Аделия', playerName:'', heritage:'Человек', background:'',
        characterClass:${JSON.stringify(characterClass)}, size:'Средний',
        alignment:'Законопослушно-добрый', traits:'', deity:'Иомедай',
        level:${level}, heroPoints:1, strength:16, dexterity:12, constitution:14,
        intelligence:10, wisdom:12, charisma:14, classDc:18, initiative:6,
        ac:20, acBase:10, acArmor:5, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:9, fortitudeBase:0, fortitudeAbility:2,
        fortitudeItem:0, fortitudeTemp:0, reflex:7, reflexBase:0, reflexAbility:1,
        reflexItem:0, reflexTemp:0, will:9, willBase:0, willAbility:1, willItem:0,
        willTemp:0, hp:34, hpMax:34, hpCurrent:34, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:6, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills, feats:[], meleeAttacks:[],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:[], focuses:[], spellDc:0, spellSlots:{}, languages:'Общий',
        classChoices, updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Аделия', heritage:'Человек',
        characterClass:${JSON.stringify(characterClass)},
        level:${level}, skills, classChoices }));
    })(); true;
  `;
}

/** Идёт по мастеру, пока не появится выбор с нужным ключом. */
async function walkTo(win, testid) {
  for (let i = 0; i < 20; i++) {
    const found = await js(win, `
      (function () {
        const el = document.querySelector('[data-testid="class-choice-${testid}"]');
        return el ? el.innerText : "";
      })()
    `);
    if (found) return found;
    const disabled = await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.trim().startsWith("Далее"));
        return b ? b.disabled : null;
      })()
    `);
    if (disabled === null) return "";
    if (disabled === true) {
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
      if (picked === null) return "";
      await pause(400);
      continue;
    }
    if (!(await clickText(win, "Далее"))) return "";
    await pause(600);
  }
  return "";
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- Чемпион 2 → 3: божественный союзник --- */
    await js(win, seed("Чемпион", 2, { "champion-cause": "cause-paladin" }));
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(1200);
    const ally = await walkTo(win, "champion-divine-ally");
    ok("чемпион получает выбор божественного союзника", Boolean(ally),
      ally.slice(0, 120).replace(/\n/g, " "));
    ok("предлагаются все три союзника из книги",
      /Священное оружие/.test(ally) && /Священный щит/.test(ally) &&
        /Священный скакун/.test(ally),
      ally.slice(0, 220).replace(/\n/g, " "));

    /* --- Особенности зовутся так же, как в книге --- */
    await js(win, seed("Варвар", 2, { "barbarian-instinct": "instinct-animal" }));
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(1200);
    let seen = "";
    for (let i = 0; i < 12; i++) {
      const body = await text(win);
      if (/Классовые особенности/.test(body)) { seen = body; break; }
      if (!(await clickText(win, "Далее"))) break;
      await pause(600);
    }
    ok("варвар получает на 3 уровне «Отказ в преимуществе», а не классовую черту",
      /Deny Advantage/.test(seen) && !/Furious Footfalls/.test(seen),
      seen.slice(Math.max(0, seen.indexOf("Классовые особенности")),
        seen.indexOf("Классовые особенности") + 220).replace(/\n/g, " "));


    /* --- Доктрина жреца меняет владения на листе --- */
    // Раньше числа капеллана стояли у всех жрецов: затворник получал броню и
    // Стойкость эксперта, которых у него по книге нет.
    for (const [doctrine, label] of [
      ["doctrine-cloistered", "затворник"],
      ["doctrine-warpriest", "капеллан"],
    ]) {
      await js(win, seed("Жрец", 5, { "cleric-doctrine": doctrine }));
      await go(win, "/character");
      const body = await text(win);
      const profs = body.slice(body.indexOf("ВЛАДЕНИЕ БРОНЁЙ"));
      const wearsArmor = /Лёгкая броня\nИзучено/.test(profs);
      ok(`жрец-${label}: броня по своей доктрине`,
        doctrine === "doctrine-warpriest" ? wearsArmor : !wearsArmor,
        profs.slice(0, 130).replace(/\n/g, " "));
    }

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
