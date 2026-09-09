// Контейнеры и руны в инвентаре: скидка рюкзака, переполнение сумки хранения,
// перенос рун между предметами и то, что снятие оружия рун не стирает.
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
  await new Promise((r) => setTimeout(r, 1400));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pick = (win, sel) =>
  js(win, `(document.querySelector(${JSON.stringify(sel)}) || {}).innerText || ""`);
const selectOption = (win, label, value) => js(win, `
  (function () {
    const el = document.querySelector('select[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (!el) return false;
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()
`);
const storedItems = (win) =>
  js(win, "Object.values(JSON.parse(localStorage.getItem('pfc-db:inventory')))");

const item = (patch) => ({
  id: patch.id,
  name: patch.name,
  quantity: patch.quantity ?? 1,
  weight: 0,
  price: patch.price ?? 0,
  description: "",
  category: patch.category ?? "other",
  icon: patch.icon ?? "Package",
  equipSlot: patch.equipSlot ?? null,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...patch,
});

function seed(items) {
  const table = {};
  for (const it of items) table[it.id] = it;
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:inventory', JSON.stringify(${JSON.stringify(table)}));
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Тестовый герой', playerName: '', heritage: 'Человек',
          background: '', characterClass: 'Воин', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 3, heroPoints: 0,
          strength: 10, dexterity: 12, constitution: 12,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 30, hpMax: 30, hpTemp: 0, speed: 25, perception: 0,
          skills: [], feats: [], meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Тестовый герой', heritage: 'Человек',
        characterClass: 'Воин', level: 3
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

    /* --- 1. Рюкзак: первые 2 Груза содержимого не в счёт --- */
    await js(win, seed([
      item({ id: "bp", name: "Рюкзак", bulkTenths: 1, isContainer: true,
             containerKind: "backpack", state: "WORN" }),
      item({ id: "rope", name: "Верёвка", bulkTenths: 10, quantity: 5 }),
    ]));
    await go(win, "/inventory");

    let bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("без контейнера считается весь груз", bulk.trim() === "5; 1 л", bulk);

    ok("верёвка убрана в рюкзак",
      (await selectOption(win, "Куда убрать: Верёвка", "bp")) === true);
    await new Promise((r) => setTimeout(r, 900));
    bulk = await pick(win, '[data-testid="bulk-total"]');
    // 5 Груза содержимого − 2 Груза скидки + 1 л сам рюкзак
    ok("рюкзак снял 2 Груза", bulk.trim() === "3; 1 л", bulk);

    let stored = await storedItems(win);
    ok("вложение сохранено",
      stored.find((i) => i.id === "rope").containerId === "bp");

    await go(win, "/inventory");
    bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("после перезагрузки скидка на месте", bulk.trim() === "3; 1 л", bulk);

    /* --- 2. Сумка хранения: содержимое невесомо, но не бездонно --- */
    await js(win, seed([
      item({ id: "bag", name: "Сумка хранения", bulkTenths: 10,
             isContainer: true, containerKind: "bagOfHolding", state: "WORN" }),
      item({ id: "load", name: "Слитки", bulkTenths: 10, quantity: 20,
             containerId: "bag" }),
    ]));
    await go(win, "/inventory");
    bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("сумка хранения не считает содержимое", bulk.trim() === "1", bulk);
    let body = await text(win);
    ok("переполнения нет", !body.includes("переполнена"));

    await js(win, seed([
      item({ id: "bag", name: "Сумка хранения", bulkTenths: 10,
             isContainer: true, containerKind: "bagOfHolding", state: "WORN" }),
      item({ id: "load", name: "Слитки", bulkTenths: 10, quantity: 30,
             containerId: "bag" }),
    ]));
    await go(win, "/inventory");
    body = await text(win);
    ok("переполнение замечено", body.includes("переполнена"), body.slice(0, 60));

    /* --- 3. Руны: перенос между предметами --- */
    await js(win, seed([
      item({ id: "sw", name: "Длинный меч (Огня)", baseName: "Длинный меч",
             category: "weapon", equipSlot: "melee", bulkTenths: 10,
             runes: { elemental: "fire" } }),
      item({ id: "ax", name: "Боевой топор", baseName: "Боевой топор",
             category: "weapon", equipSlot: "melee", bulkTenths: 10 }),
      item({ id: "ar", name: "Кольчуга", category: "armor",
             equipSlot: "armor", bulkTenths: 20 }),
    ]));
    await go(win, "/inventory");
    body = await text(win);
    ok("руна показана на предмете", body.includes("Стихия: Огня"), body.slice(0, 80));

    // Броня в список целей не попадает: оружейную руну на неё не нанести.
    const options = await js(win, `
      (function () {
        const el = document.querySelector('select[aria-label="Перенести руны: Длинный меч (Огня)"]');
        return el ? [...el.options].map((o) => o.value).filter(Boolean) : [];
      })()
    `);
    ok("целью предложен только топор", JSON.stringify(options) === '["ax"]',
      JSON.stringify(options));

    ok("перенос запущен",
      (await selectOption(win, "Перенести руны: Длинный меч (Огня)", "ax")) === true);
    await new Promise((r) => setTimeout(r, 1400));

    stored = await storedItems(win);
    const sword = stored.find((i) => i.id === "sw");
    const axe = stored.find((i) => i.id === "ax");
    ok("руны ушли с меча",
      !sword.runes || Object.keys(sword.runes).length === 0,
      JSON.stringify(sword.runes));
    ok("меч вернул исходное имя", sword.name === "Длинный меч", sword.name);
    ok("руны на топоре", axe.runes && axe.runes.elemental === "fire",
      JSON.stringify(axe.runes));
    ok("имя топора отражает руну", axe.name !== "Боевой топор", axe.name);

    /* --- 4. Снятие оружия не стирает руны --- */
    const equipped = await js(win, `
      (async function () {
        await fetch('/api/equipment', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'equip', slot: 'melee_1', itemId: 'ax' })
        });
        const res = await fetch('/api/equipment');
        const state = await res.json();
        return JSON.stringify(state.runes.melee_1);
      })()
    `);
    ok("надетое оружие отдаёт свои руны в слот",
      String(equipped).includes("fire"), String(equipped));

    const afterUnequip = await js(win, `
      (async function () {
        await fetch('/api/equipment', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'unequip', slot: 'melee_1' })
        });
        const res = await fetch('/api/inventory');
        const items = await res.json();
        const axe = items.find((i) => i.id === 'ax');
        return JSON.stringify(axe.runes);
      })()
    `);
    ok("после снятия руны остались на предмете",
      String(afterUnequip).includes("fire"), String(afterUnequip));

    await js(win, `
      (function () {
        localStorage.removeItem('pfc-db:inventory');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pfc-db:equipment');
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
