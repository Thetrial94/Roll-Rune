// Ночной отдых: хиты по формуле, умирание снимается, «Ранен» уходит при полных
// хитах. И требования черт по мировоззрению и божеству.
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
const hero = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:characters')).hero");

function seed(over = {}) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const hero = Object.assign({
        id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
        background: '', characterClass: 'Воин', size: 'Средний',
        alignment: 'ЗД', traits: '', deity: '', level: 5, heroPoints: 0,
        strength: 14, dexterity: 12, constitution: 16,
        intelligence: 10, wisdom: 10, charisma: 10,
        classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
        acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
        fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
        reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
        will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
        hp: 60, hpMax: 60, hpCurrent: 10, hpTemp: 5, dying: 2, wounded: 1,
        speed: 25, perception: 0, skills: [], feats: [],
        meleeAttacks: [], rangedAttacks: [], spells: [], focuses: [],
        weaponProficiencies: [], armorProficiencies: [],
        updatedAt: '2026-01-01T00:00:00.000Z'
      }, ${JSON.stringify(over)});
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: hero.characterClass, level: hero.level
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

    /* --- 1. Отдых лечит по формуле и снимает умирание --- */
    await js(win, seed());
    await go(win, "/character/edit");
    ok("кнопка отдыха есть", (await clickAria(win, "Ночной отдых")) === true);
    await pause(1500);
    let h = await hero(win);
    // Телосложение 16 (+3) × 5 уровень = 15 хитов сверх десяти.
    ok("хиты выросли по формуле", h.hpCurrent === 25, String(h.hpCurrent));
    ok("умирание снято", h.dying === 0, String(h.dying));
    ok("временные хиты пропали", h.hpTemp === 0, String(h.hpTemp));
    ok("«Ранен» держится, пока хиты не полные", h.wounded === 1, String(h.wounded));

    /* --- 2. До полных хитов — «Ранен» уходит --- */
    await js(win, seed({ hpCurrent: 55, wounded: 2, dying: 0 }));
    await go(win, "/character/edit");
    await clickAria(win, "Ночной отдых");
    await pause(1500);
    h = await hero(win);
    ok("выше максимума не поднимает", h.hpCurrent === 60, String(h.hpCurrent));
    ok("«Ранен» снят при полных хитах", h.wounded === 0, String(h.wounded));

    /* --- 3. Отдых восстанавливает ячейки заклинаний --- */
    await js(win, seed({ characterClass: 'Волшебник', hpCurrent: 30 }));
    await js(win, `
      (function () {
        const st = {
          characterId: 'hero',
          entry: { id: 'hero-primary', characterId: 'hero', tradition: 'arcane',
            castingType: 'prepared', ability: 'intelligence', proficiency: 'trained',
            slotsPerRank: { 1: 3, 2: 3, 3: 2 } },
          cantrips: [], prepared: [
            { rank: 1, index: 0, spellId: 'fireball', expended: true },
            { rank: 1, index: 1, spellId: 'shield', expended: true }
          ],
          spont: [], repertoire: [],
          focus: { characterId: 'hero', max: 2, current: 0 },
          focusSpells: []
        };
        localStorage.setItem('rnr-magic-hero', JSON.stringify(st));
      })(); true;
    `);
    await go(win, "/character/edit");
    await clickAria(win, "Ночной отдых");
    await pause(1500);
    const magic = await js(win, `JSON.parse(localStorage.getItem('rnr-magic-hero'))`);
    ok("ячейки заклинаний вернулись",
      magic.prepared.every((p) => p.expended === false),
      JSON.stringify(magic.prepared.map((p) => p.expended)));
    ok("фокус восстановлен", magic.focus.current === magic.focus.max,
      `${magic.focus.current} / ${magic.focus.max}`);

    /* --- 4. Требование мировоззрения видно в справочнике черт --- */
    await go(win, "/development");
    const dev = await text(win);
    ok("справочник открылся", dev.includes("Развитие") || dev.includes("Найдено"));
    const found = await js(win, `
      (function () {
        const el = document.getElementById('feat-command-undead');
        return el ? el.innerText.replace(/\\n+/g, " | ") : null;
      })()
    `);
    ok("у «Власти над нежитью» указано мировоззрение",
      found !== null && /мировоззрение/i.test(found),
      String(found).slice(0, 140));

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
