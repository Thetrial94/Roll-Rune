// Состояния персонажа как данные: поправки входят в броски с листа,
// атаки бросаются со штрафом за серию, а броски пишутся в журнал боя.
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

const rollLog = (win) => js(win, `
  [...document.querySelectorAll('[data-testid="roll-log"] li')]
    .map((li) => li.innerText.replace(/\\n/g, ' | '))
`);

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.removeItem('rnr-conditions');
      localStorage.removeItem('rnr-combat');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Мираэль', playerName: 'Игрок', heritage: 'Эльф',
          background: 'Следопыт', characterClass: 'Следопыт', size: 'Средний',
          alignment: '', traits: '', deity: '', level: 5, heroPoints: 0,
          strength: 18, dexterity: 18, constitution: 12,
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
            { name: 'Атлетика', proficiencyLevel: 'trained', ability: 4, item: 0, temp: 0 },
            { name: 'Скрытность', proficiencyLevel: 'expert', ability: 4, item: 0, temp: 0 }
          ],
          spells: [], focuses: [], spellDc: 0, spellSlots: {}, languages: '',
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pfc-db:inventory', JSON.stringify({
        sword: {
          id: 'sword', name: 'Длинный меч', quantity: 1, weight: 1, price: 100,
          description: '', category: 'weapon', icon: 'Sword',
          equipSlot: 'melee', damageDice: '1к8', damageType: 'рубящий',
          damageBonus: 0, updatedAt: '2026-01-01T00:00:00.000Z'
        },
        bow: {
          id: 'bow', name: 'Длинный лук', quantity: 1, weight: 2, price: 60,
          description: '', category: 'weapon', icon: 'Crosshair',
          equipSlot: 'ranged', damageDice: '1к8', damageType: 'колющий',
          damageBonus: 0, updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pfc-db:equipment', JSON.stringify({
        default: {
          id: 'default',
          slots: {
            armor: null, melee_1: 'sword', melee_2: null, ranged: 'bow',
            amulet: null, boots: null, gloves: null, belt: null,
            hat: null, ring_1: null, ring_2: null
          },
          runes: {
            armor: null, melee_1: null, melee_2: null, ranged: null,
            amulet: null, boots: null, gloves: null, belt: null,
            hat: null, ring_1: null, ring_2: null
          },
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

/** Идущий бой этого персонажа — в него должны падать броски с листа. */
function seedCombat() {
  return `
    (function () {
      localStorage.setItem('rnr-combat', JSON.stringify({
        currentId: 'c1',
        combats: [{
          id: 'c1', characterId: 'hero', title: 'Стычка',
          status: 'active',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          state: {
            order: [{ id: 'hero', name: 'Мираэль', kind: 'player',
              initiative: 18, hp: 55, hpMax: 55, isSelf: true }],
            turnIndex: 0, round: 1, actionsSpent: 0, reactionSpent: false,
            strikeCount: 0, targetId: null, log: [], revision: 0
          }
        }]
      }));
    })();
    true;
  `;
}

const combatLog = (win) => js(win, `
  (function () {
    const raw = localStorage.getItem('rnr-combat');
    if (!raw) return [];
    return (JSON.parse(raw).combats[0].state.log || []).map((e) => e.text);
  })()
`);

const strikeCount = (win) => js(win, `
  (function () {
    const raw = localStorage.getItem('rnr-combat');
    if (!raw) return -1;
    return JSON.parse(raw).combats[0].state.strikeCount;
  })()
`);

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

    // 1. Панель состояний на листе.
    ok("панель состояний есть", (await js(win,
      `!!document.querySelector('[data-testid="conditions-panel"]')`)) === true);
    ok("пустая панель объясняет смысл",
      body.toLowerCase().includes("состояний нет"),
      body.slice(0, 40));

    // 2. Атака бросается прямо с листа, штраф за серию растёт.
    ok("панель бросков раскрыта",
      (await clickAria(win, "Показать броски")) === true);
    await new Promise((r) => setTimeout(r, 500));
    await forceDie(win, 10);
    ok("атака ближнего боя бросается",
      (await clickAria(win, "Бросок: Длинный меч")) === true);
    await new Promise((r) => setTimeout(r, 600));

    let log = await rollLog(win);
    ok("атака попала в журнал бросков", log.length === 1, JSON.stringify(log));
    // Следопыт 5 уровня — ЭКСПЕРТ в воинском оружии (мастер только с 13),
    // поэтому бонус +4 Силы + (4 + 5) = +13, а не +15: раньше движок всем
    // подставлял «мастера» независимо от класса и уровня.
    ok("первая атака без штрафа",
      String(log[0]).includes("+13") && String(log[0]).includes("23"),
      String(log[0]));

    // Вторая атака в той же серии — −5, третья — −10.
    await clickAria(win, "Бросок: Длинный меч");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    ok("вторая атака со штрафом −5",
      String(log[0]).includes("+8") && String(log[0]).includes("серия"),
      String(log[0]));

    await clickAria(win, "Бросок: Длинный меч");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    ok("третья атака со штрафом −10",
      String(log[0]).includes("+3"), String(log[0]));

    // Сброс серии возвращает атаку к полному бонусу.
    ok("серия сбрасывается",
      (await clickAria(win, "Сбросить серию атак")) === true);
    await new Promise((r) => setTimeout(r, 400));
    await clickAria(win, "Бросок: Длинный меч");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    ok("после сброса снова полный бонус",
      String(log[0]).includes("+13"), String(log[0]));

    // 3. Состояния меняют числа: «Ослаблен 2» бьёт по ближнему бою и Силе.
    await js(win, `
      localStorage.setItem('rnr-conditions', JSON.stringify({
        hero: [{ key: 'enfeebled', value: 3 }, { key: 'frightened', value: 1 }]
      }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'rnr-conditions' }));
      true;
    `);
    await new Promise((r) => setTimeout(r, 600));

    body = await text(win);
    ok("состояние видно на листе",
      body.includes("Ослаблен 3") && body.includes("Напуган 1"),
      body.slice(0, 60));

    await clickAria(win, "Очистить журнал бросков");
    await new Promise((r) => setTimeout(r, 300));
    await clickAria(win, "Сбросить серию атак");
    await new Promise((r) => setTimeout(r, 300));

    await clickAria(win, "Бросок: Длинный меч");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    // 13 − 3 (Ослаблен) − 1 (Напуган) = 9
    ok("ближний бой ослаблен состояниями",
      String(log[0]).includes("+9"), String(log[0]));
    ok("в записи видно вклад состояний",
      String(log[0]).includes("состояния"), String(log[0]));

    // Дальний бой Ослабленный не трогает. Серию сбрасываем: штраф за серию
    // общий для всех атак в ходу, а проверить надо именно состояния.
    await clickAria(win, "Сбросить серию атак");
    await new Promise((r) => setTimeout(r, 300));
    await clickAria(win, "Бросок: Длинный лук");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    // 13 − 1 (Напуган): Ослабление дальний бой не трогает.
    ok("дальний бой ослабление не трогает",
      String(log[0]).includes("+12"), String(log[0]));

    // Навык от Силы теряет 3, навык от Ловкости — только 1.
    await clickAria(win, "Бросок: Атлетика");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    // 11 − 3 − 1 = 7
    ok("Атлетика теряет и от Ослабления, и от Страха",
      String(log[0]).includes("+7"), String(log[0]));

    await clickAria(win, "Бросок: Скрытность");
    await new Promise((r) => setTimeout(r, 600));
    log = await rollLog(win);
    // 13 − 1 = 12
    ok("Скрытность теряет только от Страха",
      String(log[0]).includes("+12"), String(log[0]));

    // 4. Состояния снимаются кнопками на чипе.
    ok("значение состояния уменьшается",
      (await clickAria(win, "Уменьшить: Ослаблен")) === true);
    await new Promise((r) => setTimeout(r, 500));
    body = await text(win);
    ok("осталось Ослаблен 2", body.includes("Ослаблен 2"), body.slice(0, 40));

    ok("состояние снимается",
      (await clickAria(win, "Убрать: Ослаблен")) === true);
    await new Promise((r) => setTimeout(r, 500));
    body = await text(win);
    ok("Ослабления больше нет", !body.includes("Ослаблен"),
      body.slice(0, 40));

    ok("все состояния снимаются",
      (await clickAria(win, "Снять все состояния")) === true);
    await new Promise((r) => setTimeout(r, 500));
    const stored = await js(win, `localStorage.getItem('rnr-conditions')`);
    ok("хранилище состояний пусто", stored === "{}" || stored === null,
      String(stored));

    // 5. Броски с листа пишутся в журнал идущего боя.
    await js(win, seedCombat());
    await go(win, "/character");
    await new Promise((r) => setTimeout(r, 600));
    await clickAria(win, "Показать броски");
    await new Promise((r) => setTimeout(r, 400));
    await forceDie(win, 13);

    await clickAria(win, "Бросок: Атлетика");
    await new Promise((r) => setTimeout(r, 700));
    let journal = await combatLog(win);
    ok("бросок навыка попал в журнал боя",
      journal.length === 1 && String(journal[0]).includes("Атлетика"),
      JSON.stringify(journal));
    ok("удар не засчитан обычному броску",
      (await strikeCount(win)) === 0, String(await strikeCount(win)));

    await clickAria(win, "Бросок: Длинный меч");
    await new Promise((r) => setTimeout(r, 700));
    journal = await combatLog(win);
    ok("атака попала в журнал боя",
      String(journal[0]).includes("Длинный меч"), JSON.stringify(journal));
    ok("серия атак засчитана в бою",
      (await strikeCount(win)) === 1, String(await strikeCount(win)));

    await clickAria(win, "Бросок: Длинный меч");
    await new Promise((r) => setTimeout(r, 700));
    log = await rollLog(win);
    ok("в бою вторая атака тоже −5",
      String(log[0]).includes("+8"), String(log[0]));
    ok("счётчик серии дошёл до двух",
      (await strikeCount(win)) === 2, String(await strikeCount(win)));

    // 6. Журнал боя переживает переход на боевой экран.
    await go(win, "/combat");
    body = await text(win);
    ok("боевой экран показывает записи с листа",
      body.includes("Длинный меч"), body.slice(0, 200));

    await restoreDie(win);
    await js(win, `
      (function () {
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pfc-db:inventory');
        localStorage.removeItem('pfc-db:equipment');
        localStorage.removeItem('pf2e_active_character');
        localStorage.removeItem('rnr-conditions');
        localStorage.removeItem('rnr-combat');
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
