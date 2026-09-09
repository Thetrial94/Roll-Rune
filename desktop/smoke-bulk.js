// Инвентарь по системе Груза (Bulk): суммарная нагрузка, лимиты по Силе,
// скидка надетой брони, монеты и активация магических предметов.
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
  await new Promise((r) => setTimeout(r, 1300));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pick = (win, selector) =>
  js(win, `(document.querySelector(${JSON.stringify(selector)}) || {}).innerText || ""`);

// Таблицы эмулятора БД хранятся объектом «id → предмет».
function seed(items, strength) {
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
          strength: ${strength}, dexterity: 12, constitution: 12,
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

const storedItems = (win) =>
  js(win, "Object.values(JSON.parse(localStorage.getItem('pfc-db:inventory')))");

const item = (patch) => ({
  id: patch.id,
  name: patch.name,
  quantity: patch.quantity ?? 1,
  weight: patch.weight ?? 0,
  price: 0,
  description: "",
  category: patch.category ?? "other",
  icon: patch.icon ?? "Package",
  equipSlot: patch.equipSlot ?? null,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...patch,
});

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    // 1. Суммарная нагрузка складывается из Груза предметов.
    await js(
      win,
      seed(
        [
          item({ id: "i1", name: "Длинный меч", bulkTenths: 10, category: "weapon" }),
          item({ id: "i2", name: "Верёвка", bulkTenths: 10 }),
          item({ id: "i3", name: "Факел", bulkTenths: 1, quantity: 3 }),
        ],
        10
      )
    );
    await go(win, "/inventory");

    let bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("суммарный Груз посчитан", bulk.trim() === "2; 3 л", bulk);

    let status = await pick(win, '[data-testid="bulk-status"]');
    ok("нагрузка в норме", status.includes("Норма"), status);

    let body = await text(win);
    ok("порог по Силе 10 равен 5", body.includes("/ 5"));
    ok("килограммов на экране больше нет", !body.includes("Общий вес"));

    // 2. Перебор Груза даёт перегрузку и штрафы.
    await js(
      win,
      seed([item({ id: "i1", name: "Наковальня", bulkTenths: 10, quantity: 6 })], 10)
    );
    await go(win, "/inventory");
    status = await pick(win, '[data-testid="bulk-status"]');
    ok("перегрузка распознана", status.includes("Перегружен"), status);
    ok("штрафы названы", status.includes("Неуклюжий") && status.includes("−10"), status);

    // 3. Сила поднимает лимиты — тот же груз становится нормой.
    await js(
      win,
      seed([item({ id: "i1", name: "Наковальня", bulkTenths: 10, quantity: 6 })], 16)
    );
    await go(win, "/inventory");
    status = await pick(win, '[data-testid="bulk-status"]');
    body = await text(win);
    ok("при Силе 16 груз в норме", status.includes("Норма"), status);
    ok("порог вырос до 8", body.includes("/ 8"));

    // 4. Надетая броня весит на 1 Груз меньше убранной.
    await js(
      win,
      seed(
        [
          item({
            id: "a1",
            name: "Кольчуга",
            category: "armor",
            bulkTenths: 20,
            state: "WORN",
          }),
        ],
        10
      )
    );
    await go(win, "/inventory");
    bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("надетая броня легче на 1 Груз", bulk.trim() === "1", bulk);

    // Переключение состояния сохраняется и пересчитывает нагрузку.
    ok(
      "кнопка «В сумке» найдена",
      (await js(
        win,
        `(function () {
          const b = document.querySelector('button[aria-label="В сумке: Кольчуга"]');
          if (b) b.click();
          return !!b;
        })();`
      )) === true
    );
    await new Promise((r) => setTimeout(r, 900));
    bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("убранная броня весит полностью", bulk.trim() === "2", bulk);

    const stored = await storedItems(win);
    ok("состояние сохранено в базу", stored[0].state === "STOWED", String(stored[0].state));

    await go(win, "/inventory");
    bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("после перезагрузки состояние на месте", bulk.trim() === "2", bulk);

    // 5. Монеты: 1000 монет = 1 Груз.
    await js(
      win,
      seed(
        [item({ id: "c1", name: "Золотые монеты", icon: "Coins", quantity: 2500 })],
        10
      )
    );
    await go(win, "/inventory");
    bulk = await pick(win, '[data-testid="bulk-total"]');
    ok("2500 монет дают 2 Груза", bulk.trim() === "2", bulk);

    // 6. Активация магического предмета сохраняется.
    await js(
      win,
      seed(
        [
          item({
            id: "m1",
            name: "Плащ эльфийского вида",
            category: "magic_item",
            bulkTenths: 1,
          }),
        ],
        10
      )
    );
    await go(win, "/inventory");
    ok(
      "кнопка активации есть",
      (await js(
        win,
        `(function () {
          const b = document.querySelector('button[aria-label="Активировать: Плащ эльфийского вида"]');
          if (b) b.click();
          return !!b;
        })();`
      )) === true
    );
    await new Promise((r) => setTimeout(r, 900));
    const invested = await storedItems(win);
    ok("активация записана", invested[0].invested === true, String(invested[0].invested));
    body = await text(win);
    ok("статус активации показан", body.includes("Активирован"));

    // Убираем тестовые данные, чтобы не мешать другим прогонам.
    await js(
      win,
      `(function () {
        localStorage.removeItem('pfc-db:inventory');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pf2e_active_character');
      })();
      true;`
    );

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
