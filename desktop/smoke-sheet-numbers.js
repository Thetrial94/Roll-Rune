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

    /* --- Раскладка на широком экране: три столбца стандартного листа --- */
    // Проверка в обратную сторону: мерим не классы, а то, чем страница вышла.
    // Пока всё, кроме навыков, лежало одним столбцом, лист уезжал на две тысячи
    // восемьсот точек, а правая половина экрана пустовала полторы тысячи из них.
    // Мерить надо заполненный лист: у пустого персонажа средний столбец
    // короткий по делу, и порог ловил бы не ленту, а пустоту данных.
    await js(win, `(function () {
      const db = JSON.parse(localStorage.getItem('pfc-db:characters'));
      const c = db.hero;
      const defs = [['Акробатика',4],['Аркана',0],['Атлетика',2],['Дипломатия',-1],
        ['Запугивание',-1],['Знание',0],['Изготовление',0],['Ловкость рук',4],
        ['Оккультизм',0],['Медицина',3],['Обман',-1],['Общество',0],['Природа',3],
        ['Религия',3],['Скрытность',4],['Спектакль',-1],['Выживание',3]];
      const ranks = { 'Скрытность':'expert', 'Выживание':'expert', 'Природа':'trained',
        'Акробатика':'trained', 'Медицина':'trained', 'Атлетика':'trained' };
      c.skills = defs.map(([name, ability]) => ({ name, ability, item: 0, temp: 0,
        total: 0, proficiencyLevel: ranks[name] || 'untrained' }));
      c.meleeAttacks = [{ name: 'Короткий меч', bonus: 13, damage: '1к6+2', traits: 'ловкое' }];
      c.rangedAttacks = [{ name: 'Составной лук', bonus: 14, damage: '1к8+2', traits: 'дальность 100 фт' }];
      c.weaponProficiencies = [{ name: 'Простое', level: 'expert' }, { name: 'Воинское', level: 'expert' }];
      c.armorProficiencies = [{ name: 'Лёгкая', level: 'expert' }, { name: 'Средняя', level: 'trained' }];
      c.feats = ['diehard', 'toughness', 'fleet', 'assurance'];
      localStorage.setItem('pfc-db:characters', JSON.stringify(db));
      return c.skills.length;
    })()`);
    await go(win, "/character");
    win.setContentSize(1600, 1000);
    await pause(900);
    await go(win, "/character");
    const cols = await js(win, `
      (function () {
        const box = document.querySelector('[data-testid="sheet-columns"]');
        if (!box) return null;
        const cs = [...box.querySelectorAll('[data-sheet-col]')].map((c) => {
          const r = c.getBoundingClientRect();
          return { tag: c.getAttribute('data-sheet-col'), top: Math.round(r.top),
            bottom: Math.round(r.bottom), h: Math.round(r.height),
            cards: c.children.length };
        });
        return { cs, pageH: document.documentElement.scrollHeight };
      })()
    `);
    ok("три столбца листа на широком экране", cols && cols.cs.length === 3,
      cols ? `${cols.cs.length}` : "сетки нет");
    if (cols && cols.cs.length === 3) {
      ok("в каждом столбце есть карты", cols.cs.every((c) => c.cards > 0),
        cols.cs.map((c) => `${c.tag}:${c.cards}`).join(" "));
      ok("столбцы стоят в один ряд",
        new Set(cols.cs.map((c) => c.top)).size === 1,
        cols.cs.map((c) => c.top).join(" "));
      // Лентой лист выглядит, когда один столбец вдвое длиннее самого короткого
      // и рядом с ним пусто. Порог вдвое — не вкус: до правки было 2300 против
      // 560, то есть вчетверо.
      const hs = cols.cs.map((c) => c.h);
      const max = Math.max(...hs), min = Math.min(...hs);
      ok("ни один столбец не вдвое длиннее прочих", max <= min * 2.2,
        `самый длинный ${max}, самый короткий ${min}`);
      ok("лист умещается в два экрана", cols.pageH < 2100, String(cols.pageH));
    }
    win.setContentSize(1280, 900);
    await pause(400);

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
