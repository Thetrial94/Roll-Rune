// Врождённые заклинания от черт: они появляются у персонажа, тратятся, помнят
// расход и возвращаются ночным отдыхом. И у класса без заклинаний тоже —
// «Ангельскую магию» даёт народ, а не класс.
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
  await new Promise((r) => setTimeout(r, 1600));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const clickText = (win, label) => js(win, `
  (function () {
    const want = ${JSON.stringify(label)};
    const b = [...document.querySelectorAll('button')]
      .find((x) => (x.textContent || '').trim() === want && !x.disabled);
    if (b) b.click();
    return !!b;
  })()
`);
const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

function seed(over = {}) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const hero = Object.assign({
        id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Аазимары',
        background: '', characterClass: 'Воин', size: 'Средний',
        alignment: 'ЗД', traits: '', deity: '', level: 9, heroPoints: 0,
        strength: 14, dexterity: 12, constitution: 16,
        intelligence: 10, wisdom: 10, charisma: 10,
        classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
        acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
        fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
        reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
        will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
        hp: 90, hpMax: 90, hpCurrent: 40, hpTemp: 0, dying: 0, wounded: 0,
        speed: 25, perception: 0, skills: [],
        feats: ['angelkin-aasimar', 'angelic-magic-aasimar', 'first-world-magic'],
        meleeAttacks: [], rangedAttacks: [], spells: [], focuses: [],
        weaponProficiencies: [], armorProficiencies: [],
        updatedAt: '2026-01-01T00:00:00.000Z'
      }, ${JSON.stringify(over)});
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Аазимары',
        characterClass: hero.characterClass, level: hero.level
      }));
      localStorage.removeItem('rnr-innate-hero');
    })(); true;
  `;
}

const innate = (win) =>
  js(win, "JSON.parse(localStorage.getItem('rnr-innate-hero') || 'null')");

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- 1. Воин-аазимар видит врождённые на экране магии --- */
    await js(win, seed());
    await go(win, "/magic");
    let body = await text(win);
    ok("панель врождённых есть у класса без заклинаний",
      body.includes("Врождённые заклинания"));
    ok("названы оба заклинания «Ангельской магии»",
      body.includes("Облик гуманоида") && body.includes("Снятие страха"));
    ok("виден источник — сама черта", body.includes("Ангельская магия"));
    ok("сказано, сколько осталось", /Осталось 1 из 1 в день/.test(body), body.slice(0, 0));
    ok("заговор «по желанию» не просит считать",
      body.includes("По желанию — считать нечего"));
    ok("класс без заклинаний по-прежнему честно об этом говорит",
      body.includes("Класс без заклинаний"));

    /* --- 2. Заклинание тратится и расход переживает переход --- */
    ok("кнопка «Сотворить» нашлась", (await clickText(win, "Сотворить")) === true);
    await pause(600);
    body = await text(win);
    ok("осталось стало нулём", /Осталось 0 из 1/.test(body));
    let st = await innate(win);
    ok("расход записан в хранилище",
      st && st.spells.some((s) => s.used === 1), JSON.stringify(st && st.spells.map((s) => [s.name, s.used])));

    await go(win, "/character");
    body = await text(win);
    ok("лист персонажа тоже показывает врождённые",
      body.includes("Врождённые заклинания") && body.includes("Облик гуманоида"));
    ok("расход виден и на листе", /Осталось 0 из 1/.test(body));

    /* --- 3. Ночной отдых возвращает --- */
    await go(win, "/character/edit");
    ok("кнопка отдыха есть", (await clickAria(win, "Ночной отдых")) === true);
    await pause(1600);
    st = await innate(win);
    ok("ночь вернула врождённое",
      st && st.spells.every((s) => s.used === 0),
      JSON.stringify(st && st.spells.map((s) => [s.name, s.used])));

    /* --- 4. Выбор игрока сохраняется --- */
    await go(win, "/magic");
    const typed = await js(win, `
      (function () {
        const input = document.querySelector('input[id^="choice-first-world-magic"]');
        if (!input) return 'нет поля';
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'Свет');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return 'ок';
      })()
    `);
    ok("поле выбора у черты с выбором есть", typed === "ок", String(typed));
    await pause(700);
    st = await innate(win);
    ok("выбор записан",
      st && st.spells.some((s) => s.chosen === "Свет"),
      JSON.stringify(st && st.spells.map((s) => [s.name, s.chosen])));
    await go(win, "/magic");
    body = await text(win);
    ok("выбранное показывается вместо заглушки", body.includes("Свет"));

    /* --- 5. Персонаж без таких черт панели не видит --- */
    await js(win, seed({ feats: ['toughness'] }));
    await go(win, "/magic");
    body = await text(win);
    ok("без нужных черт панели нет", !body.includes("Врождённые заклинания"));

    /* --- 6. Заклинатель видит панель рядом со своими ячейками --- */
    await js(win, seed({ characterClass: 'Волшебник' }));
    await go(win, "/magic");
    body = await text(win);
    ok("у заклинателя панель рядом с ячейками",
      body.includes("Врождённые заклинания") && body.includes("Облик гуманоида"));

    console.log(`\nОшибки консоли: ${errors.length}`);
    errors.slice(0, 5).forEach((e) => console.log("  " + e));
    console.log(
      failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`
    );
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.error("СБОЙ:", e);
    app.exit(1);
  }
});
