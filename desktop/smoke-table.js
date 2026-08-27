// Мелочи за столом: инициатива за существ одним нажатием и наборы снаряжения
// «походный / боевой».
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
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);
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

const order = (win) => js(win, `
  (function () {
    const raw = localStorage.getItem('rnr-battles');
    if (!raw) return [];
    return JSON.parse(raw).battles[0].state.order
      .map((c) => ({ id: c.id, initiative: c.initiative }));
  })()
`);

const inventory = (win) => js(win, `
  (function () {
    const raw = localStorage.getItem('pfc-db:inventory');
    if (!raw) return [];
    return Object.values(JSON.parse(raw))
      .map((i) => ({ id: i.id, name: i.name, state: i.state }));
  })()
`);

function seedBattle() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      const c = (id, name, kind, perception) => ({
        id, baseName: name, name, kind, initiative: null,
        hp: kind === 'hazard' ? 0 : 20, hpMax: kind === 'hazard' ? 0 : 20,
        conditions: [], dead: false, perception, ac: 16, level: 1
      });
      localStorage.setItem('rnr-battles', JSON.stringify({
        battles: [{ id: 'b1', campaignId: null, title: 'Засада',
          state: { id: 'e1', title: 'Засада', round: 1, turnIndex: 0,
                   createdAt: '2026-01-01T00:00:00.000Z',
                   order: [
                     c('p1', 'Мираэль', 'player', 9),
                     c('g1', 'Гоблин', 'creature', 5),
                     c('h1', 'Ловушка', 'hazard', undefined)
                   ] },
          xpAward: 0, status: 'active',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z' }],
        currentId: 'b1' }));
    })();
    true;
  `;
}

function seedInventory() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.removeItem('rnr-gear');
      const item = (id, name, category, state, equipSlot) => ({
        id, name, quantity: 1, weight: 1, price: 10, description: '',
        category, icon: 'Package', equipSlot: equipSlot || null, state,
        bulkTenths: 10, updatedAt: '2026-01-01T00:00:00.000Z'
      });
      localStorage.setItem('pfc-db:inventory', JSON.stringify({
        sword: item('sword', 'Длинный меч', 'weapon', 'STOWED', 'melee'),
        shield: item('shield', 'Щит', 'armor', 'STOWED', null),
        rope: item('rope', 'Верёвка', 'other', 'STOWED', null)
      }));
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Мираэль', playerName: '', heritage: 'Эльф',
          background: '', characterClass: 'Следопыт', size: 'Средний',
          alignment: '', traits: '', deity: '', level: 3, heroPoints: 0,
          strength: 14, dexterity: 14, constitution: 12,
          intelligence: 10, wisdom: 12, charisma: 10,
          classDc: 0, initiative: 0, ac: 18, acBase: 10, acArmor: 2, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 30, hpMax: 30, hpCurrent: 30, hpTemp: 0, dying: 0, wounded: 0,
          featHpBonus: 0, featSpeedBonus: 0, resistances: '', immunities: '',
          conditions: '', perception: 7, senses: '', speed: 25, speedTypes: '',
          meleeAttacks: [], rangedAttacks: [], weaponProficiency: '',
          weaponProficiencies: [], armorProficiencies: [], skills: [],
          spells: [], focuses: [], spellDc: 0, spellSlots: {}, languages: '',
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Мираэль', heritage: 'Эльф',
        characterClass: 'Следопыт', level: 3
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

    /* --- 1. Инициатива за существ --- */
    await js(win, seedBattle());
    await go(win, "/encounter/run");
    let body = await text(win);
    ok("бой открыт", body.includes("Засада"), body.slice(0, 60));

    await forceDie(win, 12);
    ok("кнопка инициативы нажата",
      (await clickText(win, "Инициатива")) === true);
    await new Promise((r) => setTimeout(r, 1000));

    let list = await order(win);
    const byId = Object.fromEntries(list.map((c) => [c.id, c.initiative]));
    ok("за гоблина брошено с Восприятием", byId.g1 === 17, String(byId.g1));
    ok("за опасность брошено без модификатора", byId.h1 === 12, String(byId.h1));
    ok("за игрока мастер не бросает", byId.p1 === null, String(byId.p1));
    ok("очередь пересортирована", list[0].id === "g1",
      JSON.stringify(list.map((c) => c.id)));

    body = await text(win);
    ok("подсказка объясняет правило",
      body.includes("игроки называют свои числа сами") ||
      body.includes("Игроки называют свои числа сами") ||
      body.toLowerCase().includes("игроки называют"), body.slice(0, 200));

    await restoreDie(win);
    await js(win, `localStorage.removeItem('rnr-battles'); true;`);

    /* --- 2. Наборы снаряжения --- */
    await js(win, seedInventory());
    await go(win, "/inventory");
    body = await text(win);
    ok("инвентарь открыт", body.includes("Длинный меч"), body.slice(0, 80));
    ok("панель наборов на месте",
      (await js(win, `!!document.querySelector('[data-testid="gear-sets"]')`)) === true);
    ok("оба набора предложены",
      body.includes("Походный") && body.includes("Боевой"), body.slice(0, 200));

    // Всё в сумке — запоминаем как походный набор.
    ok("походный набор запомнен",
      (await clickAria(win, "Запомнить набор: Походный")) === true);
    await new Promise((r) => setTimeout(r, 800));
    let saved = await js(win, `JSON.parse(localStorage.getItem('rnr-gear'))`);
    ok("набор записан в память",
      saved && saved.travel && saved.travel.states.sword === "STOWED",
      JSON.stringify(saved));

    // Берём меч и щит в руки, запоминаем как боевой.
    await js(win, `
      (async function () {
        for (const id of ['sword', 'shield']) {
          const res = await fetch('/api/inventory');
          const items = await res.json();
          const item = items.find((i) => i.id === id);
          const { id: itemId, updatedAt, ...rest } = item;
          await fetch('/api/inventory', {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: itemId, ...rest, state: 'HELD' })
          });
        }
        return true;
      })()
    `);
    await go(win, "/inventory");
    let items = await inventory(win);
    ok("меч в руках",
      items.find((i) => i.id === "sword").state === "HELD",
      JSON.stringify(items));

    ok("боевой набор запомнен",
      (await clickAria(win, "Запомнить набор: Боевой")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await js(win, `JSON.parse(localStorage.getItem('rnr-gear'))`);
    ok("в боевом наборе меч в руках",
      saved.battle.states.sword === "HELD", JSON.stringify(saved.battle.states));

    /* --- 3. Переключение одним нажатием --- */
    ok("походный набор надет",
      (await clickAria(win, "Надеть набор: Походный")) === true);
    await new Promise((r) => setTimeout(r, 1600));
    items = await inventory(win);
    ok("меч убран в сумку",
      items.find((i) => i.id === "sword").state === "STOWED",
      JSON.stringify(items));
    ok("щит тоже убран",
      items.find((i) => i.id === "shield").state === "STOWED",
      JSON.stringify(items));

    ok("боевой набор надет",
      (await clickAria(win, "Надеть набор: Боевой")) === true);
    await new Promise((r) => setTimeout(r, 1600));
    items = await inventory(win);
    ok("меч снова в руках",
      items.find((i) => i.id === "sword").state === "HELD",
      JSON.stringify(items));
    ok("верёвка осталась в сумке",
      items.find((i) => i.id === "rope").state === "STOWED",
      JSON.stringify(items));

    /* --- 4. Наборы переживают перезапуск экрана --- */
    await go(win, "/");
    await go(win, "/inventory");
    body = await text(win);
    ok("сводка набора видна после возврата",
      body.includes("в руках"), body.slice(0, 200));

    await js(win, `
      (function () {
        localStorage.removeItem('pfc-db:inventory');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pf2e_active_character');
        localStorage.removeItem('rnr-gear');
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
