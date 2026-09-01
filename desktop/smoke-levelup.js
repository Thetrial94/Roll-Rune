// Мастер повышения уровня: повышения от происхождения, недостаток
// характеристики, обязательность шага классовых особенностей и запись
// боевых чисел с учётом владения.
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
  await new Promise((r) => setTimeout(r, 1300));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

/** Кнопка «Далее» доступна? (disabled = шаг не пускает дальше) */
const nextEnabled = (win) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim().startsWith("Далее"));
    return b ? !b.disabled : null;
  })()
`);

/** Плитка характеристики внутри мастера: выбрана / заблокирована. */
const abilityTile = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll('[role="dialog"] button')]
      .find((x) => x.innerText.includes(${JSON.stringify(label)}));
    if (!b) return null;
    return { disabled: b.disabled, selected: b.className.includes("ring-accent") };
  })()
`);

const clickAbility = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll('[role="dialog"] button')]
      .find((x) => x.innerText.includes(${JSON.stringify(label)}) && !x.disabled);
    if (b) b.click();
    return !!b;
  })()
`);

function seed(heritage, characterClass, level) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '',
          heritage: ${JSON.stringify(heritage)},
          background: '', characterClass: ${JSON.stringify(characterClass)},
          size: 'Средний', alignment: '', traits: '', deity: '',
          level: ${level}, heroPoints: 0,
          strength: 10, dexterity: 10, constitution: 10,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 0, hpMax: 0, hpTemp: 0, speed: 25, perception: 0,
          skills: [], feats: [],
          meleeAttacks: [{ name: 'Длинный меч', bonus: 0, damage: '1к8', traits: '' }],
          rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: ${JSON.stringify(heritage)},
        characterClass: ${JSON.stringify(characterClass)}, level: ${level}
      }));
    })();
    true;
  `;
}

const storedHero = (win) =>
  js(win, "JSON.parse(localStorage.getItem('pfc-db:characters')).hero");

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    /* --- 1. Эльф: два фиксированных повышения и недостаток --- */
    await js(win, seed("Эльф", "Следопыт", 0));
    await go(win, "/character/edit");
    ok("кнопка повышения найдена", (await clickText(win, "Повысить уровень")) === true);
    await pause(900);

    let body = await text(win);
    ok("мастер открылся", body.includes("Уровень"), body.slice(0, 60));

    // Шаг «Уровень» → «Повышение характеристик: Происхождение».
    await clickText(win, "Далее");
    await pause(700);
    body = await text(win);
    ok(
      "набор происхождения назван народом, а не человеком",
      body.includes("Происхождение (эльф)") || body.includes("Происхождение (Эльф)"),
      body.slice(body.indexOf("Набор"), body.indexOf("Набор") + 120)
    );
    ok(
      "фиксированные повышения эльфа названы",
      body.includes("ЛОВ") && body.includes("ИНТ"),
    );
    ok("недостаток эльфа показан", body.includes("−2 к ТЕЛ"), body.slice(0, 200));

    const dex = await abilityTile(win, "ЛОВ");
    const con = await abilityTile(win, "ТЕЛ");
    ok("Ловкость уже выбрана и снять нельзя", dex && dex.selected && dex.disabled,
      JSON.stringify(dex));
    ok("Телосложение (недостаток) выбрать нельзя", con && con.disabled,
      JSON.stringify(con));

    ok("без свободного повышения дальше не пускает", (await nextEnabled(win)) === false);
    ok("свободное повышение выбирается", (await clickAbility(win, "СИЛ")) === true);
    await pause(400);
    ok("после выбора пускает дальше", (await nextEnabled(win)) === true);

    /* --- 2. Человек: два свободных, недостатка нет --- */
    await js(win, seed("Человек", "Воин", 0));
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(900);
    await clickText(win, "Далее");
    await pause(700);
    body = await text(win);
    ok("у человека набор свободный", body.includes("свободных повышения"),
      body.slice(body.indexOf("Происхождение"), body.indexOf("Происхождение") + 100));
    ok("у человека недостатка нет", !body.includes("недостаток:"),
      body.includes("недостаток:") ? "недостаток показан" : "");

    /* --- 3. Бонус атаки считается по рангу владения --- */
    // Волшебник не владеет воинским оружием, воин — эксперт с 1 уровня.
    // Раньше обоим подставлялся «мастер», и числа совпадали.
    const attackBonusFor = async (cls) => {
      await js(win, seed(cls, cls, 1));
      await js(win, `
        (function () {
          localStorage.setItem('pfc-db:inventory', JSON.stringify({
            w1: { id: 'w1', name: 'Длинный меч', quantity: 1, weight: 0, price: 0,
              description: '', category: 'weapon', icon: 'Sword', equipSlot: 'melee',
              damageDice: '1к8', damageType: 'рубящий', bulkTenths: 10,
              updatedAt: '2026-01-01T00:00:00.000Z' }
          }));
          localStorage.setItem('pfc-db:equipment', JSON.stringify({
            default: { id: 'default', slots: { armor: null, melee_1: 'w1', melee_2: null,
              ranged: null, amulet: null, boots: null, gloves: null, belt: null,
              hat: null, ring_1: null, ring_2: null }, runes: {},
              updatedAt: '2026-01-01T00:00:00.000Z' }
          }));
        })(); true;
      `);
      await go(win, "/character");
      await pause(900);
      return js(win, `
        (async function () {
          const r = await fetch('/api/character?characterId=hero');
          const d = await r.json();
          const a = (d.meleeAttacks || [])[0];
          return a ? a.bonus : null;
        })()
      `);
    };

    const wizardBonus = await attackBonusFor("Волшебник");
    const fighterBonus = await attackBonusFor("Воин");
    ok("волшебник не владеет воинским оружием", wizardBonus === 0, String(wizardBonus));
    ok("воин — эксперт с первого уровня", fighterBonus === 5, String(fighterBonus));
    ok("ранги разошлись, а не совпали", wizardBonus !== fighterBonus,
      `${wizardBonus} против ${fighterBonus}`);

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
