// Лист считает спасброски и Внимание сам, а не показывает вписанные нули.
// Заодно проверяем строку быстрых значений над шапкой: за столом спрашивают
// именно эти числа, и они должны быть на первом экране.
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
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(1600);
}

// Следопыт 5 уровня: Тел 12 (+1), Лвк 18 (+4), Мдр 16 (+3), все спасброски и
// Внимание — эксперт (4 + 5 = 9). Все числовые поля листа пустые: именно так
// выглядит персонаж, заведённый руками, а не мастером повышения.
const SEED = `(function () {
  localStorage.setItem('rnr-app-mode', 'player');
  localStorage.setItem('pfc-db:characters', JSON.stringify({
    hero: {
      id: 'hero', name: 'Мираэль', playerName: '', heritage: 'Эльф',
      background: '', characterClass: 'Следопыт', size: 'Средний', alignment: '',
      traits: '', deity: '', level: 5, heroPoints: 0,
      strength: 14, dexterity: 18, constitution: 12,
      intelligence: 10, wisdom: 16, charisma: 8,
      classDc: 21, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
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

/** Подписи строки быстрых значений: «Стойкость: 10». */
const quickValues = (win) =>
  js(win, `
    (function () {
      const out = {};
      document.querySelectorAll('[aria-label]').forEach((el) => {
        const m = el.getAttribute('aria-label').match(/^([А-Яа-яё ]+): (-?\\d+)$/);
        if (m) out[m[1]] = Number(m[2]);
      });
      return out;
    })()
  `);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);
    await js(win, SEED);

    /* --- Просмотр листа --- */
    await go(win, "/character");
    const quick = await quickValues(win);
    ok("строка быстрых значений на месте", Object.keys(quick).length >= 5,
      JSON.stringify(quick));
    ok("Стойкость посчитана", quick["Стойкость"] === 10, String(quick["Стойкость"]));
    ok("Реакция посчитана", quick["Реакция"] === 13, String(quick["Реакция"]));
    ok("Воля посчитана", quick["Воля"] === 12, String(quick["Воля"]));
    ok("Внимание посчитано", quick["Внимание"] === 12, String(quick["Внимание"]));
    // Без брони: 10 + Лвк +4 + владение (изучено 2 + уровень 5) = 21.
    ok("КД посчитан", quick["КД"] === 21, String(quick["КД"]));

    const view = await js(win, "document.body.innerText");
    ok("в карточке спасбросков те же числа",
      view.includes("Стойкость") && view.includes("10") && view.includes("13"));

    /* --- Редактирование: владение и модификатор не правятся руками --- */
    await go(win, "/character/edit");
    const edit = await js(win, "document.body.innerText");
    ok("в редактировании владение подписано", edit.includes("База"));
    const editable = await js(win, `
      (function () {
        // Полей ввода для «База» и «Способн» быть не должно: их задают класс,
        // уровень и характеристика.
        const labels = [...document.querySelectorAll('div')].filter((d) =>
          /^(База|Способн)\\s*[+−-]?\\d+$/.test(d.innerText.trim()));
        return labels.some((d) => d.querySelector('input'));
      })()
    `);
    ok("владение и модификатор не редактируются", editable === false);

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", e));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
  }
  app.quit();
});
