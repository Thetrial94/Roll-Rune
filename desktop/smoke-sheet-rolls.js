// Броски прямо с листа персонажа: навык, спасбросок, Внимание, степень успеха,
// удача и неудача, журнал бросков.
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
const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

/** Подменяем кость: Math.random даёт нужный натуральный результат к20. */
const forceDie = (win, value) => js(win, `
  (function () {
    window.__realRandom = window.__realRandom || Math.random;
    Math.random = () => (${value} - 1 + 0.5) / 20;
    return true;
  })()
`);

const restoreDie = (win) => js(win, `
  (function () {
    if (window.__realRandom) Math.random = window.__realRandom;
    return true;
  })()
`);

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Мираэль', playerName: 'Игрок', heritage: 'Эльф',
          background: 'Следопыт', characterClass: 'Следопыт', size: 'Средний',
          alignment: '', traits: '', deity: '', level: 5, heroPoints: 0,
          strength: 12, dexterity: 18, constitution: 12,
          intelligence: 10, wisdom: 14, charisma: 10,
          classDc: 0, initiative: 0, ac: 21, acBase: 10, acArmor: 3, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: 'Кожаная', shield: '',
          fortitude: 11, fortitudeBase: 9, fortitudeAbility: 1, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 15, reflexBase: 11, reflexAbility: 4, reflexItem: 0, reflexTemp: 0,
          will: 11, willBase: 9, willAbility: 2, willItem: 0, willTemp: 0,
          hp: 55, hpMax: 55, hpCurrent: 55, hpTemp: 0, dying: 0, wounded: 0,
          featHpBonus: 0, featSpeedBonus: 0, resistances: '', immunities: '',
          conditions: '', perception: 12, senses: '', speed: 25, speedTypes: '',
          meleeAttacks: [], rangedAttacks: [],
          weaponProficiency: '', weaponProficiencies: [], armorProficiencies: [],
          skills: [
            { name: 'Атлетика', proficiencyLevel: 'trained', ability: 1, item: 0, temp: 0 },
            { name: 'Скрытность', proficiencyLevel: 'expert', ability: 4, item: 0, temp: 0 }
          ],
          spells: [], focuses: [], spellDc: 0, spellSlots: {}, languages: '',
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Мираэль', heritage: 'Эльф',
        characterClass: 'Следопыт', level: 5
      }));
    })();
    true;
  `;
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, seed());
    await go(win, "/character");

    let body = await text(win);
    ok("лист открылся", body.includes("Мираэль"), body.slice(0, 60));
    ok("панель бросков есть", (await js(win,
      `!!document.querySelector('[data-testid="roll-panel"]')`)) === true);

    // 1. Бросок навыка: кость 14, Атлетика у следопыта 5 уровня — тренирован.
    ok("панель раскрыта", (await clickAria(win, "Показать броски")) === true);
    await new Promise((r) => setTimeout(r, 500));
    await forceDie(win, 14);
    ok("бросок навыка", (await clickAria(win, "Бросок: Атлетика")) === true);
    await new Promise((r) => setTimeout(r, 600));

    let log = await js(win, `
      [...document.querySelectorAll('[data-testid="roll-log"] li')]
        .map((li) => li.innerText.replace(/\\n/g, ' | '))
    `);
    ok("бросок попал в журнал", log.length === 1, JSON.stringify(log));
    ok("в записи видно название", String(log[0]).includes("Атлетика"), String(log[0]));
    ok("кость записана", String(log[0]).includes("к20: 14"), String(log[0]));

    // 2. Сложность превращает бросок в степень успеха.
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Сложность проверки"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, "15");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    await forceDie(win, 20);
    ok("бросок спасброска", (await clickAria(win, "Бросок: Реакция")) === true);
    await new Promise((r) => setTimeout(r, 600));
    log = await js(win, `
      [...document.querySelectorAll('[data-testid="roll-log"] li')]
        .map((li) => li.innerText.replace(/\\n/g, ' | '))
    `);
    ok("спасбросок сверху", String(log[0]).includes("Реакция"), String(log[0]));
    ok("против сложности", String(log[0]).includes("против 15"), String(log[0]));
    ok("двадцатка даёт крит. успех",
      String(log[0]).includes("Крит. успех"), String(log[0]));

    // 3. Единица против той же сложности — критический провал.
    await forceDie(win, 1);
    await clickAria(win, "Бросок: Внимание");
    await new Promise((r) => setTimeout(r, 600));
    log = await js(win, `
      [...document.querySelectorAll('[data-testid="roll-log"] li')]
        .map((li) => li.innerText.replace(/\\n/g, ' | '))
    `);
    ok("Внимание бросается", String(log[0]).includes("Внимание"), String(log[0]));
    ok("единица роняет степень",
      String(log[0]).includes("провал"), String(log[0]));

    // 4. Удача: бросаем дважды, берём лучший. Кость подменена на 7 —
    //    оба броска одинаковы, но в записи должны быть оба.
    ok("режим удачи включён",
      (await clickAria(win, "Режим броска: Удача")) === true);
    await new Promise((r) => setTimeout(r, 400));
    await forceDie(win, 7);
    await clickAria(win, "Бросок: Скрытность");
    await new Promise((r) => setTimeout(r, 600));
    log = await js(win, `
      [...document.querySelectorAll('[data-testid="roll-log"] li')]
        .map((li) => li.innerText.replace(/\\n/g, ' | '))
    `);
    ok("в записи видно оба броска", String(log[0]).includes("из 7 и 7"),
      String(log[0]));

    // 5. Журнал копится и чистится.
    ok("бросков в журнале четыре", log.length === 4, String(log.length));
    ok("журнал очищен",
      (await clickAria(win, "Очистить журнал бросков")) === true);
    await new Promise((r) => setTimeout(r, 500));
    const cleared = await js(win,
      `document.querySelectorAll('[data-testid="roll-log"] li').length`);
    ok("журнал пуст", cleared === 0, String(cleared));

    // 6. Свёрнутая панель показывает последний бросок.
    //
    // Подпись есть только там, где для неё хватает места: на телефоне
    // свёрнутая панель — кружок со значком, потому что широкая плашка
    // закрывала первую плитку характеристик. Поэтому проверяем на той ширине,
    // о которой утверждение и говорит.
    win.setContentSize(1200, 900);
    await new Promise((r) => setTimeout(r, 400));
    await forceDie(win, 11);
    await clickAria(win, "Бросок: Атлетика");
    await new Promise((r) => setTimeout(r, 500));
    ok("панель свёрнута", (await clickAria(win, "Свернуть броски")) === true);
    await new Promise((r) => setTimeout(r, 500));
    const collapsed = await js(win, `
      (document.querySelector('[data-testid="roll-panel"]') || {}).innerText || ""
    `);
    ok("на свёрнутой панели видно последний бросок",
      collapsed.includes("Атлетика"), collapsed);

    await restoreDie(win);
    await js(win, `
      (function () {
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pf2e_active_character');
      })();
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
