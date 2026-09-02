// Уровень предмета отдельным полем: виден в магазине и фильтрует список
// под уровень активного персонажа. Заодно предел умирания от «Живучего».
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
const clickContains = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.includes(${JSON.stringify(label)}));
    if (b) b.click();
    return !!b;
  })()
`);

function seed(level, feats) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
          background: '', characterClass: 'Воин', size: 'Средний', alignment: '',
          traits: '', deity: '', level: ${level}, heroPoints: 0,
          strength: 12, dexterity: 12, constitution: 12,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 40, hpMax: 40, hpCurrent: 40, hpTemp: 0, dying: 0, wounded: 0,
          speed: 25, perception: 0, skills: [], feats: ${JSON.stringify(feats)},
          meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: 'Воин', level: ${level}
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

    /* --- 1. Уровень предмета виден в магазине --- */
    await js(win, seed(3, []));
    await go(win, "/shop");
    let body = await text(win);
    ok("уровень предмета показан на карточке", /Ур\.\s*\d/.test(body),
      body.slice(0, 120));

    const total = await js(win, `
      (function () {
        const m = document.body.innerText.match(/Найдено:\\s*(\\d+)\\s*из\\s*(\\d+)/);
        return m ? [Number(m[1]), Number(m[2])] : null;
      })()
    `);
    ok("счётчик найден", Array.isArray(total), JSON.stringify(total));
    // 106: полосатый доспех и эльфийская кольчуга убраны из каталога —
    // это броня первой редакции, которой в PF2e нет.
    ok("до фильтра показаны все 106", total && total[0] === 106,
      JSON.stringify(total));

    /* --- 2. Фильтр по уровню персонажа --- */
    ok("кнопка фильтра по уровню есть",
      (await clickContains(win, "По уровню")) === true);
    await pause(600);
    const after = await js(win, `
      (function () {
        const m = document.body.innerText.match(/Найдено:\\s*(\\d+)\\s*из\\s*(\\d+)/);
        return m ? Number(m[1]) : null;
      })()
    `);
    ok("список сократился", after !== null && after < 106, String(after));
    // Персонаж 3 уровня: обычное снаряжение (0) плюс предметы 1–3 уровня.
    ok("осталось больше нуля", after > 70, String(after));

    body = await text(win);
    ok("дорогие вещи высокого уровня ушли",
      !body.includes("Пояс силы великана"),
      body.includes("Пояс силы великана") ? "остался" : "");

    /* --- 3. Предел умирания и «Живучий» --- */
    await js(win, seed(3, []));
    await go(win, "/character");
    await js(win, `
      localStorage.setItem('rnr-conditions', JSON.stringify({
        hero: [{ key: 'dying', value: 2 }]
      }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'rnr-conditions' }));
      true;
    `);
    await pause(800);
    body = await text(win);
    ok("предел умирания показан числом", /Умирает 2 из 4/.test(body),
      body.slice(Math.max(0, body.indexOf("Умирает")), body.indexOf("Умирает") + 80));

    await js(win, seed(3, ["diehard"]));
    await go(win, "/character");
    await js(win, `
      localStorage.setItem('rnr-conditions', JSON.stringify({
        hero: [{ key: 'dying', value: 2 }]
      }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'rnr-conditions' }));
      true;
    `);
    await pause(800);
    body = await text(win);
    ok("«Живучий» поднимает предел до 5", /Умирает 2 из 5/.test(body),
      body.slice(Math.max(0, body.indexOf("Умирает")), body.indexOf("Умирает") + 90));
    ok("сказано, что предел поднят чертой",
      body.includes("Живучий"), "");

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    for (const e of errors.slice(0, 5)) console.log("  ", String(e).slice(0, 160));
    console.log("");
    console.log(failures === 0 ? "ИТОГ: всё зелёное" : `ИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("СБОЙ:", e);
    app.exit(1);
  }
});
