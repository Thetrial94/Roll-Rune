// Щит: твёрдость гасит урон, остаток бьёт и бойца, и щит; на пороге поломки
// щит сломан и бонуса к КД не даёт. И бонус считается только поднятым щитом —
// «Поднять щит» это отдельное действие, а не свойство предмета.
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
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await new Promise((r) => setTimeout(r, 1400));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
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
const hero = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:characters')).hero");

const acFromText = async (win) => {
  const t = (await text(win)).replace(/\n+/g, " | ");
  // На листе число стоит перед подписью: «… | 18 | КД | База: …».
  const m = t.match(/\| (\d+) \| КД \|/);
  return m ? Number(m[1]) : null;
};

function seed(over = {}) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const hero = Object.assign({
        id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
        background: '', characterClass: 'Воин', size: 'Средний',
        alignment: 'ЗД', traits: '', deity: '', level: 3, heroPoints: 0,
        strength: 14, dexterity: 12, constitution: 12,
        intelligence: 10, wisdom: 10, charisma: 10,
        classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 2,
        acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: 'Тяжёлый стальной щит',
        shieldRaised: true,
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

    /* --- 1. Блок: твёрдость 5, урон 12 --- */
    await js(win, seed());
    await go(win, "/character/edit");
    const body = await text(win);
    ok("характеристики щита показаны",
      body.includes("Твёрдость 5") && body.includes("Порог 10"),
      body.slice(body.indexOf("Твёрдость"), body.indexOf("Твёрдость") + 60));
    ok("поле урона по щиту есть", (await setNumber(win, "Урон по щиту", 12)) === true);
    await pause(400);
    ok("блок сработал", (await clickAria(win, "Блок щитом")) === true);
    await pause(3000);
    let h = await hero(win);
    // Твёрдость 5 гасит пять, остаток семь получают и боец, и щит.
    ok("боец получил остаток", h.hpCurrent === 33, String(h.hpCurrent));
    ok("щит получил тот же остаток", h.shieldHp === 13, String(h.shieldHp));

    /* --- 2. Второй удар ломает щит и снимает бонус к КД --- */
    await setNumber(win, "Урон по щиту", 8);
    await pause(400);
    await clickAria(win, "Блок щитом");
    await pause(3000);
    h = await hero(win);
    ok("щит на пороге поломки", h.shieldHp === 10, String(h.shieldHp));
    const broken = await text(win);
    ok("щит подписан сломанным", /сломан/i.test(broken));

    await go(win, "/character");
    const acShown = await acFromText(win);
    // Воин 3 уровня без брони: 10 + владение (изучено, 2+3) + Ловкость 1 = 16.
    // Было бы 18, если бы сломанный щит по-прежнему давал свои +2.
    ok("сломанный щит не даёт КД", acShown === 16, String(acShown));

    /* --- 3. Починка возвращает щит и бонус --- */
    await go(win, "/character/edit");
    ok("щит чинится", (await clickAria(win, "Починить щит")) === true);
    await pause(3000);
    h = await hero(win);
    ok("ОЗ щита восстановлены", h.shieldHp === 20, String(h.shieldHp));

    await go(win, "/character");
    await pause(1500);
    const acRepaired = await acFromText(win);
    ok("починенный щит снова даёт +2 к КД", acRepaired === 18, String(acRepaired));

    /* --- 4. Не поднятый щит бонуса не даёт --- */
    await go(win, "/character/edit");
    ok("кнопка щита подписана поднятой",
      (await js(win, `
        (function () {
          const b = document.querySelector('button[aria-label="Поднять щит"]');
          return b ? b.getAttribute("aria-pressed") : null;
        })()
      `)) === "true");
    ok("щит опускается", (await clickAria(win, "Поднять щит")) === true);
    await pause(3000);
    h = await hero(win);
    ok("щит записан опущенным", h.shieldRaised === false, String(h.shieldRaised));

    await go(win, "/character");
    await pause(1500);
    const acLowered = await acFromText(win);
    ok("опущенный щит не даёт КД", acLowered === 16, String(acLowered));

    /* --- 5. Щит поднимается прямо с листа для чтения --- */
    ok("кнопка щита есть на листе", (await clickAria(win, "Поднять щит")) === true);
    await pause(3000);
    const acRaisedAgain = await acFromText(win);
    ok("поднятый с листа щит снова даёт +2", acRaisedAgain === 18, String(acRaisedAgain));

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
