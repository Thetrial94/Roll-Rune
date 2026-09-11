// Вложенные выборы внутри черт: перенастройка изобретателя и продвинутое
// оружие от третьего взятия «Владения оружием».
//
// Обе вещи были описаны словами и не работали: модификация инновации
// оставалась с персонажем навсегда, а третья ступень владения не давала
// ничего, потому что спросить, какое именно оружие, было негде.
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

const js = (win, code) => win.webContents.executeJavaScript(code);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (win) => js(win, "document.body.innerText");

async function go(win, route, wait = 1600) {
  try {
    await win.loadURL(`app://roll-and-rune${route}`);
  } catch {
    /* редирект — не ошибка */
  }
  await pause(wait);
}

async function waitText(win, needle, ms = 6000) {
  const until = Date.now() + ms;
  let body = "";
  while (Date.now() < until) {
    body = await text(win);
    if (body.includes(needle)) return body;
    await pause(250);
  }
  return body;
}

const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

const hero = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:characters') || '{}').hero");

/** Изобретатель третьего уровня с бронёй, формой и начальной модификацией. */
function seedInventor() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const skills = [
        { name: 'Изготовление', total: 11, proficiencyLevel: 'expert', ability: 4, item: 0, temp: 0 }
      ];
      const classChoices = {
        'inventor-innovation': 'innovation-armor',
        'inventor-armor-form': 'armor-power',
        'inventor-modification': 'mod-speed-boosters'
      };
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Тибальт', playerName:'', heritage:'Гном', background:'',
        characterClass:'Изобретатель', size:'Малый', alignment:'', traits:'', deity:'',
        level:3, heroPoints:1, strength:12, dexterity:14, constitution:14,
        intelligence:18, wisdom:10, charisma:10, classDc:20, initiative:6,
        ac:20, acBase:10, acArmor:4, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:10, fortitudeBase:0, fortitudeAbility:2,
        fortitudeItem:0, fortitudeTemp:0, reflex:8, reflexBase:0, reflexAbility:2,
        reflexItem:0, reflexTemp:0, will:10, willBase:0, willAbility:0, willItem:0,
        willTemp:0, hp:46, hpMax:46, hpCurrent:46, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:6, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills, feats:[], meleeAttacks:[],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:[], focuses:[], spellDc:0, spellSlots:{}, languages:'Общий',
        classChoices,
        updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Тибальт', heritage:'Гном', characterClass:'Изобретатель',
        level:3, skills, classChoices }));
    })(); true;
  `;
}

/** Воин, уже дважды взявший «Владение оружием»: третье пойдёт на продвинутое. */
function seedFighter() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const skills = [
        { name: 'Атлетика', total: 9, proficiencyLevel: 'expert', ability: 4, item: 0, temp: 0 }
      ];
      const feats = ['weapon-proficiency', 'weapon-proficiency-2'];
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Гром', playerName:'', heritage:'Дварф', background:'',
        characterClass:'Воин', size:'Средний', alignment:'', traits:'', deity:'',
        level:2, heroPoints:1, strength:18, dexterity:12, constitution:14,
        intelligence:10, wisdom:12, charisma:10, classDc:18, initiative:4,
        ac:19, acBase:10, acArmor:4, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:9, fortitudeBase:0, fortitudeAbility:2,
        fortitudeItem:0, fortitudeTemp:0, reflex:6, reflexBase:0, reflexAbility:1,
        reflexItem:0, reflexTemp:0, will:7, willBase:0, willAbility:1, willItem:0,
        willTemp:0, hp:34, hpMax:34, hpCurrent:34, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:6, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills, feats, meleeAttacks:[],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:[], focuses:[], spellDc:0, spellSlots:{}, languages:'Общий',
        updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Гром', heritage:'Дварф', characterClass:'Воин',
        level:2, skills }));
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

    /* ===== 1. Перенастройка изобретателя ===== */
    await js(win, seedInventor());
    await go(win, "/character/edit");
    const sheet = await waitText(win, "Перенастройка");
    ok("панель перенастройки на экране", sheet.includes("Перенастройка"));
    ok("нынешняя модификация названа", sheet.includes("Ускорители"),
      sheet.slice(0, 160).replace(/\n/g, " · "));

    ok("открылся выбор замены",
      (await clickAria(win, "Перенастроить: Начальная модификация")) === true);
    await pause(600);
    const options = await js(win, `
      [...document.querySelectorAll('button[aria-label^="Поставить модификацию: "]')]
        .map((b) => b.getAttribute("aria-label").replace("Поставить модификацию: ", ""))
    `);
    ok("замены предложены", options.length > 0, `вариантов ${options.length}`);
    ok("нынешняя среди замен не предлагается",
      !options.includes("Ускорители"), options.join(", ").slice(0, 120));

    const target = options[0];
    ok("модификация заменена",
      (await clickAria(win, `Поставить модификацию: ${target}`)) === true);
    await pause(1500);
    let saved = await hero(win);
    ok("новая модификация записана",
      saved && saved.classChoices["inventor-modification"] !== "mod-speed-boosters",
      saved ? String(saved.classChoices["inventor-modification"]) : "нет листа");
    ok("прочие выборы не тронуты",
      saved && saved.classChoices["inventor-innovation"] === "innovation-armor" &&
      saved.classChoices["inventor-armor-form"] === "armor-power");

    /* Панели нет у того, кому она не положена. */
    await js(win, seedFighter());
    await go(win, "/character/edit");
    const fighterSheet = await waitText(win, "Экспорт в PDF");
    ok("воину перенастройка не показывается",
      !fighterSheet.includes("Перенастройка"));

    /* ===== 2. Продвинутое оружие от третьего «Владения оружием» ===== */
    //
    // Всё внутри мастера ищем строго в диалоге: лист персонажа за ним тоже
    // перечисляет «Владение оружием» (у Грома их два), и первая проверка
    // раньше находила черту на листе, так и не дойдя до шага общей черты.
    await go(win, "/character/edit");
    await waitText(win, "Повысить уровень");
    ok("мастер повышения открыт",
      (await js(win, `
        (function () {
          const b = [...document.querySelectorAll("button")]
            .find((x) => x.innerText.trim().includes("Повысить уровень"));
          if (b) b.click();
          return !!b;
        })()
      `)) === true);
    await pause(1800);

    /* Доходим до шага общей черты и берём «Владение оружием». */
    const reached = await js(win, `
      (async function () {
        function dlg() { return document.querySelector('[role="dialog"]'); }
        var seen = [];
        for (var i = 0; i < 16; i++) {
          var d = dlg();
          if (!d) return "диалог не открылся";
          var body = d.innerText;
          if (body.indexOf("Общий талант") >= 0 &&
              [...d.querySelectorAll("button")].some(function (b) {
                return b.innerText.indexOf("Владение оружием") >= 0;
              })) return true;
          seen.push(body.slice(0, 30).split("\\n").join(" "));
          var next = null;
          var all = d.querySelectorAll("button");
          for (var j = 0; j < all.length; j++) {
            var t = all[j].innerText || "";
            if (!all[j].disabled && (t.indexOf("Далее") >= 0 || t.indexOf("Продолжить") >= 0 || t.indexOf("Дальше") >= 0)) { next = all[j]; break; }
          }
          if (!next) return "кнопки нет; шаги: " + seen.join(" | ");
          next.click();
          await new Promise(function (r) { setTimeout(r, 800); });
        }
        return "не дошли; шаги: " + seen.join(" | ");
      })()
    `);
    ok("дошли до шага общей черты", reached === true, String(reached).slice(0, 200));

    if (reached === true) {
      const picked = await js(win, `
        (function () {
          const d = document.querySelector('[role="dialog"]');
          const b = [...d.querySelectorAll("button")]
            .find((x) => x.innerText.includes("Владение оружием"));
          if (b) b.click();
          return !!b;
        })()
      `);
      ok("черта «Владение оружием» выбрана", picked === true);
      await pause(1200);
      const picker = await js(win, `
        !!document.querySelector('[role="dialog"] [data-testid="advanced-weapon-picker"]')
      `);
      ok("появился выбор продвинутого оружия", picker === true);
      const weapons = await js(win, `
        [...document.querySelectorAll('[role="dialog"] button[aria-label^="Продвинутое оружие: "]')]
          .map((b) => b.getAttribute("aria-label").replace("Продвинутое оружие: ", ""))
      `);
      ok("предложено только продвинутое", weapons.length > 0,
        weapons.join(", ").slice(0, 120));

      /* Выбранное оружие должно дойти до листа персонажа. */
      if (weapons.length > 0) {
        await clickAria(win, `Продвинутое оружие: ${weapons[0]}`);
        await pause(500);
        const confirmed = await js(win, `
          (async function () {
            var d = document.querySelector('[role="dialog"]');
            for (var i = 0; i < 20; i++) {
              d = document.querySelector('[role="dialog"]');
              if (!d) return "диалог закрылся";
              var done = [...d.querySelectorAll("button")]
                .find(function (b) { return b.innerText.indexOf("Подтвердить повышение") >= 0; });
              if (done && !done.disabled) { done.click(); return true; }
              var next = [...d.querySelectorAll("button")]
                .find(function (b) { return !b.disabled && b.innerText.indexOf("Далее") >= 0; });
              if (!next) return "тупик на шаге: " + d.innerText.slice(0, 60).split("\\n").join(" ");
              next.click();
              await new Promise(function (r) { setTimeout(r, 700); });
            }
            return "не добрались до подтверждения";
          })()
        `);
        ok("повышение подтверждено", confirmed === true, String(confirmed).slice(0, 140));
        await pause(2200);
        const after = await hero(win);
        ok("третье владение записано",
          !!after && (after.feats || []).includes("weapon-proficiency-3"),
          after ? (after.feats || []).join(", ") : "нет листа");
        ok("продвинутое оружие попало в лист",
          !!after && JSON.stringify(after.weaponProficiencies || []).includes(weapons[0]),
          after ? JSON.stringify(after.weaponProficiencies || []).slice(0, 160) : "нет листа");
      }
    }

    await js(win, `
      localStorage.removeItem('pfc-db:characters');
      localStorage.removeItem('pf2e_active_character');
      true;
    `);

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
