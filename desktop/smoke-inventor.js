// Изобретатель: класс вернулся в создание персонажа, и всё, что нужно листу и
// мастеру повышения, у него есть. Класс долго был заведён наполовину —
// особенности и портрет были, а классовых черт не было, — поэтому его прятали.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (l, c, e = "") => {
  if (!c) failures++;
  console.log(`${c ? "OK  " : "FAIL"} ${l}${e ? " — " + e : ""}`);
};
async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(2000);
}
const type = (win, value) => js(win, `
  (function () {
    const i = document.querySelector('input[aria-label="Поиск черт"]');
    if (!i) return false;
    const set = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, 'value').set;
    set.call(i, ${JSON.stringify(value)});
    i.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()
`);
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

/** Изобретатель нужного уровня с выбранной инновацией. */
function seed(level, innovation) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const skills = [
        { name: 'Изготовление', total: 11, proficiencyLevel: 'expert', ability: 4, item: 0, temp: 0 },
        { name: 'Атлетика', total: 4, proficiencyLevel: 'untrained', ability: 1, item: 0, temp: 0 }
      ];
      const classChoices = { 'inventor-innovation': ${JSON.stringify(innovation)} };
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Тибальт', playerName:'', heritage:'Гном', background:'',
        characterClass:'Изобретатель', size:'Малый', alignment:'', traits:'', deity:'',
        level:${level}, heroPoints:1, strength:12, dexterity:14, constitution:14,
        intelligence:18, wisdom:10, charisma:10, classDc:20, initiative:6,
        ac:20, acBase:10, acArmor:4, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:10, fortitudeBase:0, fortitudeAbility:2,
        fortitudeItem:0, fortitudeTemp:0, reflex:8, reflexBase:0, reflexAbility:2,
        reflexItem:0, reflexTemp:0, will:10, willBase:0, willAbility:0, willItem:0,
        willTemp:0, hp:46, hpMax:46, hpCurrent:46, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:6, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills, feats:[], meleeAttacks:[],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:[], focuses:[], spellDc:0, spellSlots:{}, languages:'Общий',
        classChoices,
        updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Тибальт', heritage:'Гном', characterClass:'Изобретатель',
        level:${level}, skills, classChoices }));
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
    await js(win, seed(3, 'innovation-armor'));

    /* --- 1. Класс есть в создании персонажа --- */
    await go(win, "/characters");
    await clickText(win, "Создать персонажа");
    await pause(1200);
    let body = await text(win);
    ok("изобретатель предлагается при создании",
      body.includes("Изобретатель"),
      body.includes("Изобретатель") ? "" : body.slice(0, 200).replace(/\n/g, " "));

    /* --- 2. Справочник развития знает классовые черты --- */
    await go(win, "/development");
    await type(win, "Мегатонный удар");
    await pause(900);
    body = await text(win);
    ok("классовая черта изобретателя есть в справочнике",
      body.includes("Мегатонный удар") && body.includes("Megaton Strike"),
      body.slice(Math.max(0, body.indexOf("Мегатонный удар")),
        body.indexOf("Мегатонный удар") + 150).replace(/\n/g, " "));

    await type(win, "Водолазная броня");
    await pause(900);
    body = await text(win);
    ok("черта под инновацию-броню доступна тому, у кого броня",
      body.includes("Можно взять"),
      body.slice(Math.max(0, body.indexOf("Водолазная броня")),
        body.indexOf("Водолазная броня") + 200).replace(/\n/g, " "));

    await type(win, "Захват цели");
    await pause(900);
    body = await text(win);
    ok("черта под конструкта помечена требованием",
      /инновац/i.test(body.slice(body.indexOf("Захват цели"),
        body.indexOf("Захват цели") + 220)),
      body.slice(Math.max(0, body.indexOf("Захват цели")),
        body.indexOf("Захват цели") + 220).replace(/\n/g, " "));

    await type(win, "Обратная разработка");
    await pause(900);
    body = await text(win);
    ok("в книге «Обратная разработка» требует эксперта, и это видно",
      /Изготовление — эксперт/.test(body),
      body.slice(Math.max(0, body.indexOf("Обратная разработка")),
        body.indexOf("Обратная разработка") + 200).replace(/\n/g, " "));

    await type(win, "");
    await pause(500);

    /* --- 3. Лист персонажа --- */
    await go(win, "/character");
    body = await text(win);
    ok("лист изобретателя открывается", body.includes("Тибальт"));
    // Владения на листе считаются по таблице класса: до сегодня таблицы у
    // изобретателя не было и подставлялась следопытская.
    const prof = body.slice(body.indexOf("ВЛАДЕНИЕ ОРУЖИЕМ"));
    ok("владение оружием по таблице изобретателя",
      /Простое оружие\nИзучено/.test(prof) && /Воинское оружие\nИзучено/.test(prof),
      prof.slice(0, 120).replace(/\n/g, " "));
    ok("тяжёлой брони у изобретателя нет",
      /Средняя броня\nИзучено/.test(prof) && /Тяжёлая броня\nНеизучено/.test(prof),
      prof.slice(prof.indexOf("ВЛАДЕНИЕ БРОНЁЙ"), prof.indexOf("ВЛАДЕНИЕ БРОНЁЙ") + 140).replace(/\n/g, " "));

    /* --- 4. Мастер повышения предлагает классовую черту --- */
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(1200);
    const INVENTOR_FEATS =
      /Взрывной прыжок|Встроенные инструменты|Порча снаряжения|Переменное ядро|Починка на скорую руку|Опытный образец спутника|Складная броня|Прижигающее исцеление|Обратная разработка/;
    const picks = [];
    for (let i = 0; i < 20; i++) {
      const disabled = await js(win, `
        (function () {
          const b = [...document.querySelectorAll("button")]
            .find((x) => x.innerText.trim().startsWith("Далее"));
          return b ? b.disabled : null;
        })()
      `);
      if (disabled === null) break;
      if (disabled === true) {
        const picked = await js(win, `
          (function () {
            const dlg = document.querySelector('[role=dialog]') || document.body;
            const btn = [...dlg.querySelectorAll("button")].find((b) => {
              const t = b.innerText.trim();
              return t && !t.startsWith("Далее") && !t.startsWith("Назад") &&
                !t.startsWith("Отмена") && !b.disabled && b.offsetParent !== null;
            });
            if (btn) btn.click();
            return btn ? btn.innerText.trim().slice(0, 40) : null;
          })()
        `);
        if (picked === null) break;
        picks.push(picked);
        await pause(400);
        continue;
      }
      if (!(await clickText(win, "Далее"))) break;
      await pause(600);
    }
    ok("мастер дошёл до выбора и что-то предложил", picks.length > 0,
      picks.join(" / ").replace(/\n/g, " "));
    ok("среди предложенного есть классовая черта изобретателя",
      picks.some((p) => INVENTOR_FEATS.test(p)),
      picks.join(" / ").replace(/\n/g, " "));


    /* --- 5. Модификация инновации: список зависит от того, что построено --- */
    // Особенности «Инновация» и «Прорывная инновация» обещают модификацию, а
    // списка модификаций в приложении не было вовсе — обещание висело в
    // воздухе.
    await js(win, seed(6, "innovation-construct"));
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(1200);
    let modText = "";
    for (let i = 0; i < 20; i++) {
      modText = await js(win, `
        (function () {
          const el = document.querySelector('[data-testid="class-choice-inventor-modification-breakthrough"]');
          return el ? el.innerText : "";
        })()
      `);
      if (modText) break;
      const disabled = await js(win, `
        (function () {
          const b = [...document.querySelectorAll("button")]
            .find((x) => x.innerText.trim().startsWith("Далее"));
          return b ? b.disabled : null;
        })()
      `);
      if (disabled === null) break;
      if (disabled === true) {
        const picked = await js(win, `
          (function () {
            const dlg = document.querySelector('[role=dialog]') || document.body;
            const btn = [...dlg.querySelectorAll("button")].find((b) => {
              const t = b.innerText.trim();
              return t && !t.startsWith("Далее") && !t.startsWith("Назад") &&
                !t.startsWith("Отмена") && !b.disabled && b.offsetParent !== null;
            });
            if (btn) btn.click();
            return btn ? btn.innerText.trim().slice(0, 30) : null;
          })()
        `);
        if (picked === null) break;
        await pause(400);
        continue;
      }
      if (!(await clickText(win, "Далее"))) break;
      await pause(600);
    }
    ok("прорывная модификация предлагается на 7 уровне", Boolean(modText),
      modText.slice(0, 120).replace(/\n/g, " "));
    ok("предлагаются модификации конструкта",
      /Лазающие конечности|Турельная конфигурация|Прочная сборка/.test(modText),
      modText.slice(0, 200).replace(/\n/g, " "));
    ok("модификаций брони и оружия в списке нет",
      !/Плотные пластины|Составной сплав|Тросовый выстрел/.test(modText),
      modText.slice(0, 200).replace(/\n/g, " "));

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
