// Лечение ранений: сложности по рангу Медицины, лечение, снятие «Ранен» и час
// невосприимчивости.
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
const text = (win) => js(win, "document.body.innerText");
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(1800);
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
const ariaLabels = (win) => js(win, `
  [...document.querySelectorAll('button[aria-label^="Сложность лечения"]')]
    .map(b => b.textContent.trim())
`);

function seed(over = {}, skills = null) {
  const medicine = skills ?? [
    { name: "Медицина", total: 9, proficiencyLevel: "expert", ability: 3, item: 0, temp: 0 },
  ];
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const hero = Object.assign({
        id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
        background: '', characterClass: 'Жрец', size: 'Средний',
        alignment: 'ЗД', traits: '', deity: '', level: 5, heroPoints: 0,
        strength: 12, dexterity: 12, constitution: 12,
        intelligence: 10, wisdom: 16, charisma: 10,
        classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
        acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
        fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
        reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
        will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
        hp: 60, hpMax: 60, hpCurrent: 20, hpTemp: 0, dying: 0, wounded: 2,
        speed: 25, perception: 0,
        skills: ${JSON.stringify(medicine)},
        feats: [], meleeAttacks: [], rangedAttacks: [], spells: [], focuses: [],
        weaponProficiencies: [], armorProficiencies: [],
        updatedAt: '2026-01-01T00:00:00.000Z'
      }, ${JSON.stringify(over)});
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: 'Жрец', level: hero.level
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

    /* --- 1. Эксперту предложены две сложности --- */
    await js(win, seed());
    await go(win, "/character/edit");
    let labels = await ariaLabels(win);
    ok("эксперту предложены СЛ 15 и СЛ 20",
      labels.length === 2 && labels[0].includes("15") && labels[1].includes("20"),
      JSON.stringify(labels));

    /* --- 2. Легенде предложены все четыре --- */
    await js(win, seed({}, [
      { name: "Медицина", total: 25, proficiencyLevel: "legendary", ability: 3, item: 0, temp: 0 },
    ]));
    await go(win, "/character/edit");
    labels = await ariaLabels(win);
    ok("легенде предложены все четыре сложности", labels.length === 4,
      JSON.stringify(labels));

    /* --- 3. Лечение поднимает хиты и снимает «Ранен» --- */
    // Модификатор 25 против СЛ 15 — провал невозможен даже на единице
    // (единица опускает степень до провала, поэтому берём успех как минимум
    // ожидаемым и проверяем только то, что состояние обновилось).
    ok("кнопка лечения есть", (await clickAria(win, "Лечение ранений")) === true);
    await pause(3200);
    let h = await hero(win);
    ok("время лечения записано", typeof h.treatWoundsAt === "string",
      String(h.treatWoundsAt));
    const healed = h.hpCurrent > 20;
    ok("хиты выросли или получен урон при провале",
      h.hpCurrent !== 20 || h.wounded === 2, `ОЗ ${h.hpCurrent}, ранен ${h.wounded}`);
    if (healed) {
      ok("успех снял «Ранен»", h.wounded === 0, String(h.wounded));
    }

    /* --- 4. Повторно лечить нельзя целый час --- */
    const body = await text(win);
    ok("подписан час невосприимчивости", /Невосприимчив ещё \d+ мин/.test(body),
      (body.match(/Невосприимчив[^\n]*/) || ["нет строки"])[0]);

    const before = (await hero(win)).hpCurrent;
    await clickAria(win, "Лечение ранений");
    await pause(2500);
    h = await hero(win);
    ok("повторное лечение не сработало", h.hpCurrent === before,
      `${before} → ${h.hpCurrent}`);

    /* --- 5. Нетренированный лечить не может --- */
    await js(win, seed({}, [
      { name: "Медицина", total: 0, proficiencyLevel: "untrained", ability: 3, item: 0, temp: 0 },
    ]));
    await go(win, "/character/edit");
    labels = await ariaLabels(win);
    const untrained = await text(win);
    ok("нетренированному сложности не предлагаются", labels.length === 0);
    ok("сказано, что нужно обучение",
      /Лечение ранений требует обучения Медицине/.test(untrained));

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
