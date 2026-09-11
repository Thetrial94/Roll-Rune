// Путь покупки: витрина → сумка → боевой экран.
//
// Магазин вырос со ста десяти позиций до двухсот шестидесяти пяти, и почти
// ничего из нового до игры не доезжало: талисманы, свитки и алхимия ложились
// в сумке разрядом «прочее», а боевой экран показывал только зелья. Набор
// проходит путь целиком на настоящих экранах.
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

async function go(win, route, wait = 1500) {
  try {
    await win.loadURL(`app://roll-and-rune${route}`);
  } catch {
    /* редирект — не ошибка */
  }
  await pause(wait);
}

/** Ждём появления строки на экране: сеть и перерисовка не мгновенны. */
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

const SEED = `(function () {
  localStorage.setItem('rnr-app-mode', 'player');
  localStorage.removeItem('rnr-combat');
  localStorage.removeItem('pfc-db:inventory');
  localStorage.setItem('pfc-db:characters', JSON.stringify({
    hero: {
      id: 'hero', name: 'Мираэль', playerName: '', heritage: 'Эльф',
      background: '', characterClass: 'Следопыт', size: 'Средний', alignment: '',
      traits: '', deity: '', level: 5, heroPoints: 0,
      strength: 14, dexterity: 18, constitution: 12,
      intelligence: 10, wisdom: 16, charisma: 8,
      classDc: 21, initiative: 0, ac: 21, acBase: 10, acArmor: 2, acShield: 0,
      acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
      fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
      reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
      will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
      hp: 58, hpMax: 58, hpCurrent: 58, hpTemp: 0, dying: 0, wounded: 0,
      speed: 25, perception: 0, skills: [], feats: [],
      meleeAttacks: [], rangedAttacks: [],
      updatedAt: '2026-01-01T00:00:00.000Z'
    }
  }));
  localStorage.setItem('pf2e_active_character', JSON.stringify({
    id: 'hero', name: 'Мираэль', heritage: 'Эльф',
    characterClass: 'Следопыт', level: 5
  }));
})(); true;`;

const bag = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:inventory') || '{}')");

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);
    await js(win, SEED);

    /* --- 1. Витрина: разряды на месте и не слиплись --- */
    await go(win, "/shop");
    const shop = await waitText(win, "Талисманы");
    for (const label of ["Талисманы", "Свитки и жезлы", "Яды", "Алхимия", "Снаряжение"]) {
      ok(`разряд «${label}» в витрине`, shop.includes(label));
    }
    ok("разряда «Расходники» больше нет", !shop.includes("Расходники"));

    /* --- 2. Покупка талисмана кладёт его в свой разряд, а не в «прочее» --- */
    await go(win, "/shop/owlbear-claw");
    const card = await waitText(win, "Коготь совомеда");
    ok("карточка талисмана открылась", card.includes("Коготь совомеда"));
    // Подписи разрядов идут рубрикой, а рубрика в оформлении набрана
    // прописными: `innerText` отдаёт их уже преобразованными.
    ok("на карточке видно разряд", /талисман/i.test(card), card.slice(0, 120));

    ok("талисман добавлен в сумку",
      (await clickAria(win, "Добавить в инвентарь: Коготь совомеда")) === true);
    await pause(1200);
    let items = Object.values(await bag(win));
    const talisman = items.find((i) => i.name === "Коготь совомеда");
    ok("талисман лежит в сумке", !!talisman,
      items.map((i) => i.name).join(", "));
    ok("разряд сумки — талисман", talisman && talisman.category === "talisman",
      talisman ? talisman.category : "нет предмета");

    /* --- 3. Свиток и яд туда же, каждый в свой разряд --- */
    await go(win, "/shop/scroll-1");
    await waitText(win, "Свиток первого круга");
    await clickAria(win, "Добавить в инвентарь: Свиток первого круга");
    await pause(1000);
    await go(win, "/shop/arsenic");
    await waitText(win, "Мышьяк");
    await clickAria(win, "Добавить в инвентарь: Мышьяк");
    await pause(1200);

    items = Object.values(await bag(win));
    const scroll = items.find((i) => i.name === "Свиток первого круга");
    const poison = items.find((i) => i.name === "Мышьяк");
    ok("свиток в разряде свитков", scroll && scroll.category === "scroll",
      scroll ? scroll.category : "нет предмета");
    ok("яд лежит в алхимии", poison && poison.category === "alchemical",
      poison ? poison.category : "нет предмета");

    /* --- 4. Сумка: разряды видны игроку --- */
    await go(win, "/inventory");
    const bagScreen = await waitText(win, "Коготь совомеда");
    // Заголовки разрядов рисуются и пустыми, поэтому смотрим на предметы.
    ok("талисман виден в сумке", bagScreen.includes("Коготь совомеда"));
    ok("свиток виден в сумке", bagScreen.includes("Свиток первого круга"));
    ok("яд виден в сумке", bagScreen.includes("Мышьяк"));

    /* --- 5. Боевой экран: купленное видно и тратится --- */
    await go(win, "/combat");
    const combat = await waitText(win, "Коготь совомеда");
    ok("талисман на боевом экране", combat.includes("Коготь совомеда"));
    ok("свиток на боевом экране", combat.includes("Свиток первого круга"));
    ok("яд на боевом экране", combat.includes("Мышьяк"));
    ok("разделы боевого экрана подписаны",
      /талисманы/i.test(combat) && /свитки/i.test(combat),
      combat.replace(/\n/g, " · ").slice(0, 300));

    const groups = await js(win, `
      document.querySelectorAll('[data-testid^="combat-use-"]').length
    `);
    ok("кнопки расхода на месте", groups >= 3, String(groups));

    ok("талисман израсходован",
      (await clickAria(win, "Использовать: Коготь совомеда")) === true);
    await waitText(win, "Использовано: Коготь совомеда");
    items = Object.values(await bag(win));
    const spent = items.find((i) => i.name === "Коготь совомеда");
    ok("количество уменьшилось", spent && spent.quantity === 0,
      spent ? String(spent.quantity) : "нет предмета");

    const log = await text(win);
    ok("запись в журнале боя", log.includes("Использовано: Коготь совомеда"));

    await js(win, `
      localStorage.removeItem('pfc-db:inventory');
      localStorage.removeItem('pfc-db:characters');
      localStorage.removeItem('rnr-combat');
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
