// Пустое гнездо экипировки — не тупик: оно предлагает подходящее из магазина
// и покупает с надеванием в одно нажатие.
//
// Проверка идёт до конца в обе стороны: монеты списались ровно на цену,
// предмет лёг в сумку с тем же гнездом, и гнездо перестало быть пустым.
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

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, code) => win.webContents.executeJavaScript(code);
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(1600);
}

const SEED = `(function () {
  localStorage.setItem('rnr-app-mode', 'player');
  // Тысяча медных монет: на сапоги и лёгкую броню хватит, на артефакт нет.
  localStorage.setItem('pfc-db:inventory', JSON.stringify({
    coins: { id: 'coins', name: 'Золотые монеты', quantity: 1000, weight: 0,
      price: 0, description: '', category: 'other', icon: 'Coins',
      equipSlot: null, updatedAt: '2026-01-01T00:00:00.000Z' }
  }));
  localStorage.removeItem('pfc-db:equipment');
  localStorage.setItem('pfc-db:characters', JSON.stringify({
    hero: {
      id: 'hero', name: 'Покупатель', playerName: '', heritage: 'Человек',
      background: '', characterClass: 'Воин', size: 'Средний', alignment: '',
      traits: '', deity: '', level: 1, heroPoints: 0,
      strength: 12, dexterity: 12, constitution: 12,
      intelligence: 10, wisdom: 10, charisma: 10,
      classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
      acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
      fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
      reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
      will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
      hp: 20, hpMax: 20, hpTemp: 0, speed: 25, perception: 0,
      skills: [], feats: [], meleeAttacks: [], rangedAttacks: [],
      updatedAt: '2026-01-01T00:00:00.000Z'
    }
  }));
  localStorage.setItem('pf2e_active_character', JSON.stringify({
    id: 'hero', name: 'Покупатель', heritage: 'Человек',
    characterClass: 'Воин', level: 1
  }));
})(); true;`;

/** Нажимает кнопку по её подписи для читалки. */
const clickLabel = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll('button')]
      .find((e) => e.getAttribute('aria-label') === ${JSON.stringify(label)});
    if (!b || b.disabled) return false;
    b.click();
    return true;
  })()
`);

const items = (win) =>
  js(win, "Object.values(JSON.parse(localStorage.getItem('pfc-db:inventory') || '{}'))");

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    await go(win, "/");
    await js(win, SEED);
    await go(win, "/inventory");

    /* --- 1. Пустое гнездо открывает выбор и показывает витрину --- */
    ok("гнездо брони открылось",
      (await clickLabel(win, "Экипировать: Броня")) === true);
    await pause(900);

    const dialog = await js(win, `
      (function () {
        const d = document.querySelector('[role="dialog"]');
        if (!d) return null;
        const offers = [...d.querySelectorAll('button[aria-label^="Купить и надеть: "]')];
        return {
          text: d.innerText,
          offers: offers.length,
          affordable: offers.filter((b) => !b.disabled).length,
          first: offers.length ? offers[0].getAttribute('aria-label') : null,
        };
      })()
    `);
    ok("выбор открылся", dialog !== null);
    ok("сказано, что в сумке пусто",
      dialog && dialog.text.includes("Подходящего в сумке нет"));
    ok("витрина под гнездо не пуста", dialog && dialog.offers > 0,
      dialog ? String(dialog.offers) : "");
    ok("по карману не всё", dialog && dialog.affordable < dialog.offers,
      dialog ? `${dialog.affordable} из ${dialog.offers}` : "");

    /* --- 2. Покупка с надеванием --- */
    const before = await items(win);
    const purseBefore = before.find((i) => i.id === "coins").quantity;
    ok("кошелёк заполнен", purseBefore === 1000, String(purseBefore));

    const bought = dialog.first.replace("Купить и надеть: ", "");
    ok("куплено и надето", (await clickLabel(win, dialog.first)) === true, bought);
    await pause(1800);

    const after = await items(win);
    const purseAfter = after.find((i) => i.id === "coins").quantity;
    const added = after.find((i) => i.name === bought);
    ok("предмет лёг в сумку", !!added, bought);
    ok("гнездо у предмета — броня", added && added.equipSlot === "armor",
      added ? String(added.equipSlot) : "нет предмета");
    ok("монеты списаны, и не больше цены",
      purseAfter < purseBefore && purseBefore - purseAfter === added.price,
      `${purseBefore} → ${purseAfter}, цена ${added ? added.price : "?"}`);

    const equipment = await js(win,
      "JSON.parse(localStorage.getItem('pfc-db:equipment') || '{}')");
    const slots = equipment.slots || equipment;
    ok("гнездо брони занято куплённым",
      JSON.stringify(slots).includes(added.id),
      JSON.stringify(slots).slice(0, 120));

    /* --- 3. Гнездо больше не пустое: теперь предмет есть в сумке --- */
    await go(win, "/inventory");
    const sheet = await js(win, "document.body.innerText");
    ok("надетое показано в экипировке", sheet.includes(bought));

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", String(e).slice(0, 160)));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
    console.log(`ИТОГ: провалов ${failures}`);
  }
  app.quit();
});
