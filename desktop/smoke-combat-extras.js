// Зелья и черты на боевом экране: их применяют в бою, а лежали они в других
// разделах — сумка и справочник развития.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (label, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await pause(100);
  }
  throw new Error("окно не появилось");
}
const js = (win, code) => win.webContents.executeJavaScript(code);

/**
 * Ждёт, пока текст появится на экране, вместо глухой паузы.
 *
 * Экран рисуется после ответа хранилища, и под нагрузкой это дольше, чем любая
 * выбранная наугад пауза: проверка падала не по делу — журнал боя и текст черты
 * появлялись через секунду после того, как их спросили.
 */
async function waitText(win, needle, ms = 6000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const body = await js(win, "document.body.innerText");
    if (body.includes(needle)) return body;
    await pause(200);
  }
  return js(win, "document.body.innerText");
}
async function go(win, route, wait = 2600) {
  try {
    await win.loadURL(`app://roll-and-rune${route}`);
  } catch {
    /* редирект — не ошибка снимка */
  }
  await pause(wait);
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
      speed: 25, perception: 0, skills: [], feats: ['fleet'],
      meleeAttacks: [], rangedAttacks: [],
      updatedAt: '2026-01-01T00:00:00.000Z'
    }
  }));
  localStorage.setItem('pf2e_active_character', JSON.stringify({
    id: 'hero', name: 'Мираэль', heritage: 'Эльф',
    characterClass: 'Следопыт', level: 5
  }));
  localStorage.setItem('pfc-db:inventory', JSON.stringify({
    i1: { id: 'i1', name: 'Зелье лечения (малое)', quantity: 3, weight: 0.1,
      price: 4, description: '', category: 'potion', icon: 'FlaskConical',
      equipSlot: null, bulkTenths: 1 },
    i2: { id: 'i2', name: 'Верёвка', quantity: 1, weight: 5, price: 5,
      description: '', category: 'other', icon: 'Package',
      equipSlot: null, bulkTenths: 10 }
  }));
})(); true;`;

const quantity = (win) => js(win, `
  (JSON.parse(localStorage.getItem('pfc-db:inventory')) || {}).i1.quantity
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);
    await js(win, SEED);
    await go(win, "/combat");

    const body = await js(win, "document.body.innerText");
    ok("зелья на боевом экране", body.includes("Зелье лечения (малое)"));
    ok("не-зелья туда не попали", !body.includes("Верёвка"));
    ok("количество показано", body.includes("×3"));
    ok("черты на боевом экране", body.includes("Черты"));

    /* Выпитое зелье уходит из сумки и попадает в журнал боя. */
    ok("зелье использовано",
      (await clickAria(win, "Использовать: Зелье лечения (малое)")) === true);
    await waitText(win, "×2");
    ok("количество уменьшилось", (await quantity(win)) === 2,
      String(await quantity(win)));

    const after = await waitText(win, "Использовано: Зелье лечения");
    ok("запись в журнале боя", after.includes("Использовано: Зелье лечения"));

    /* Текст черты разворачивается прямо здесь. */
    await js(win, `
      (function () {
        const d = [...document.querySelectorAll('details')]
          .find((x) => x.innerText.includes('Черты'));
        if (d) d.open = true;
        const b = [...document.querySelectorAll('button')]
          .find((x) => x.innerText.includes('Быстроногий'));
        if (b) b.click();
        return !!b;
      })()
    `);
    const feats = await waitText(win, "Ваша Скорость растёт");
    ok("текст черты показан", /Скорость/i.test(feats));

    await js(win, `
      (function () {
        localStorage.removeItem('rnr-combat');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pfc-db:inventory');
        localStorage.removeItem('pf2e_active_character');
      })(); true;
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
