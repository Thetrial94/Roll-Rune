// Умирание и «Ранен» — одно число на всё приложение.
//
// Раньше их было два: числовые поля на листе и одноимённые состояния в панели,
// каждое со своим хранилищем. Здесь проверяется, что значение одно, что панель
// его меняет через лист, и что правила падения до нуля хитов работают: ноль
// хитов даёт «Умирает», подъём снимает его и поднимает «Ранен», а второе
// падение начинается с двойки.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (label, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
};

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
const text = (win) => js(win, "document.body.innerText");
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(1600);
}
const hero = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:characters')).hero");
const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);
const setNumber = (win, label, value) => js(win, `
  (function () {
    const i = document.querySelector('input[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (!i) return false;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, "value").set;
    setter.call(i, String(${value}));
    i.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()
`);

// Поле «Текущие» хиты подписи aria не имеет — ищем по подписи рядом.
const setCurrentHp = (win, value) => js(win, `
  (function () {
    const labels = [...document.querySelectorAll("label")];
    const label = labels.find((l) => l.textContent.trim() === "Текущие");
    const input = label && label.parentElement.querySelector("input");
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, "value").set;
    setter.call(input, String(${value}));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()
`);

function seed(over = {}) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      // Старая запись состояний со «своим» умиранием: она должна отпасть.
      localStorage.setItem('rnr-conditions', JSON.stringify({
        hero: [{ key: 'dying', value: 3 }, { key: 'frightened', value: 1 }]
      }));
      const hero = Object.assign({
        id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
        background: '', characterClass: 'Воин', size: 'Средний',
        alignment: 'ЗД', traits: '', deity: '', level: 3, heroPoints: 0,
        strength: 14, dexterity: 12, constitution: 12,
        intelligence: 10, wisdom: 10, charisma: 10,
        classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
        acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
        fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
        reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
        will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
        hp: 40, hpMax: 40, hpCurrent: 40, hpTemp: 0, dying: 0, wounded: 0,
        speed: 25, perception: 0, skills: [], feats: [],
        meleeAttacks: [], rangedAttacks: [], spells: [], focuses: [],
        weaponProficiencies: [], armorProficiencies: [],
        updatedAt: '2026-01-01T00:00:00.000Z'
      }, ${JSON.stringify(over)});
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: 'Воин', level: hero.level
      }));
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

    /* --- 1. Старое «умирание» из стола отбрасывается --- */
    await js(win, seed());
    await go(win, "/character");
    const stored = await js(
      win,
      "JSON.parse(localStorage.getItem('rnr-conditions')).hero.map(c => c.key).join(',')",
    );
    const shown = await text(win);
    ok("панель состояний не показывает чужое умирание",
      !/Умирает/.test(shown), shown.slice(0, 0) || "нашлось «Умирает»");
    ok("испуг из стола остался", /Напуган/.test(shown));
    ok("старая запись в столе не влияет", stored.includes("frightened"), stored);

    /* --- 2. Ноль хитов даёт «Умирает 1» --- */
    await go(win, "/character/edit");
    ok("поле текущих хитов найдено", (await setCurrentHp(win, 0)) === true);
    await pause(3000);
    let h = await hero(win);
    ok("ноль хитов: умирает 1", h.dying === 1, `умирание ${h.dying}`);
    ok("«Ранен» пока не вырос", h.wounded === 0, String(h.wounded));

    /* --- 3. Подъём снимает умирание и даёт «Ранен 1» --- */
    await setCurrentHp(win, 12);
    await pause(3000);
    h = await hero(win);
    ok("подъём снял умирание", h.dying === 0, String(h.dying));
    ok("подъём поднял «Ранен» до 1", h.wounded === 1, String(h.wounded));

    /* --- 4. Второе падение начинается с двойки --- */
    await setCurrentHp(win, 0);
    await pause(3000);
    h = await hero(win);
    ok("второе падение: умирает 2", h.dying === 2, String(h.dying));

    /* --- 5. Панель состояний показывает лист и меняет его --- */
    await go(win, "/character");
    const withDying = await text(win);
    ok("панель показывает «Умирает 2»", /Умирает 2/.test(withDying));
    ok("панель показывает «Ранен 1»", /Ранен 1/.test(withDying));
    ok("предел умирания подписан", /Смерть при 4/.test(withDying));
    ok("умирающий считается без сознания",
      /без сознания/i.test(withDying), withDying.match(/.{0,40}сознан.{0,30}/)?.[0] ?? "нет строки");

    ok("умирание убавляется из панели",
      (await clickAria(win, "Уменьшить: Умирает")) === true);
    await pause(3000);
    h = await hero(win);
    ok("лист получил новое значение", h.dying === 1, String(h.dying));
    const storedAfter = await js(
      win,
      "(JSON.parse(localStorage.getItem('rnr-conditions')).hero || []).map(c => c.key).join(',')",
    );
    ok("в столе умирания по-прежнему нет",
      !storedAfter.includes("dying"), storedAfter);

    /* --- 6. Снятие целиком --- */
    ok("умирание снимается", (await clickAria(win, "Убрать: Умирает")) === true);
    await pause(3000);
    h = await hero(win);
    ok("умирание обнулилось на листе", h.dying === 0, String(h.dying));

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", String(e).slice(0, 160)));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
  }
  app.exit(failures === 0 ? 0 : 1);
});
