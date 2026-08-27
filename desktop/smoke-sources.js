// Источники заклинаний из инвентаря: посох с зарядами, жезл раз в день,
// свитки со списанием из инвентаря, ежедневная подготовка.
require("./main.js");

const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];

function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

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
const pick = (win, sel) =>
  js(win, `(document.querySelector(${JSON.stringify(sel)}) || {}).innerText || ""`);
const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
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

const item = (id, name, quantity) => ({
  id, name, quantity, weight: 0, price: 0, description: "",
  category: "magic_item", icon: "Sparkles", equipSlot: null,
  updatedAt: "2026-01-01T00:00:00.000Z",
});

// Волшебник 9 уровня: высший круг ячеек — пятый, значит посох получит 5 зарядов.
function seed() {
  const inv = {};
  for (const it of [
    item("st1", "Посох Огненный шар", 1),
    item("wd1", "Жезл Излечение", 1),
    item("sc1", "Свиток Молния", 2),
    item("sw1", "Длинный меч", 1),
  ]) inv[it.id] = it;

  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:inventory', JSON.stringify(${JSON.stringify(inv)}));
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Тестовый маг', playerName: '', heritage: 'Человек',
          background: '', characterClass: 'Волшебник', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 9, heroPoints: 0,
          strength: 10, dexterity: 12, constitution: 12,
          intelligence: 18, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 50, hpMax: 50, hpTemp: 0, speed: 25, perception: 0,
          skills: [], feats: [], meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Тестовый маг', heritage: 'Человек',
        characterClass: 'Волшебник', level: 9
      }));
      localStorage.removeItem('rnr-magic-hero');
    })();
    true;
  `;
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, seed());
    await go(win, "/magic");

    let body = await text(win);
    ok("панель источников есть", body.includes("Источники-предметы"));
    ok("посох найден", body.includes("Посох Огненный шар"));
    ok("жезл найден", body.includes("Жезл Излечение"));
    ok("свиток найден", body.includes("Свиток Молния"));
    ok("обычное оружие источником не считается", !body.includes("Длинный меч"));

    // 1. До подготовки посох пуст.
    let charges = await pick(win, '[data-testid="staff-charges-st1"]');
    ok("посох изначально без зарядов", charges.trim() === "0/0", charges);

    // 2. Ежедневная подготовка заряжает посох по высшему кругу (9 ур. → 5).
    ok("подготовка нажата", (await clickText(win, "Ежедневная подготовка")) === true);
    await new Promise((r) => setTimeout(r, 800));
    charges = await pick(win, '[data-testid="staff-charges-st1"]');
    ok("посох заряжен по высшему кругу", charges.trim() === "5/5", charges);

    // 3. Каст с посоха тратит заряды, равные кругу заклинания (Огненный шар — 3).
    ok("каст с посоха", (await clickAria(win, "Скастовать с посоха: Посох Огненный шар")) === true);
    await new Promise((r) => setTimeout(r, 700));
    charges = await pick(win, '[data-testid="staff-charges-st1"]');
    ok("списано три заряда", charges.trim() === "2/5", charges);

    // Второй каст невозможен: осталось два заряда из трёх нужных.
    const disabled = await js(win, `
      (function () {
        const b = document.querySelector('button[aria-label="Скастовать с посоха: Посох Огненный шар"]');
        return !!(b && b.disabled);
      })()
    `);
    ok("на второй каст зарядов не хватает", disabled === true);

    // Возврат заряда работает.
    ok("возврат заряда", (await clickAria(win, "Вернуть заряд: Посох Огненный шар")) === true);
    await new Promise((r) => setTimeout(r, 700));
    charges = await pick(win, '[data-testid="staff-charges-st1"]');
    ok("заряды вернулись", charges.trim() === "5/5", charges);

    // 4. Жезл: одно применение в день.
    let wand = await pick(win, '[data-testid="wand-state-wd1"]');
    ok("жезл готов", wand.includes("готов"), wand);
    ok("круг жезла из заклинания", wand.includes("1 круг"), wand);
    ok("жезл использован", (await clickAria(win, "Использовать жезл: Жезл Излечение")) === true);
    await new Promise((r) => setTimeout(r, 700));
    wand = await pick(win, '[data-testid="wand-state-wd1"]');
    ok("жезл помечен использованным", wand.includes("уже использован"), wand);

    // 5. Состояние переживает перезагрузку экрана.
    await go(win, "/magic");
    charges = await pick(win, '[data-testid="staff-charges-st1"]');
    wand = await pick(win, '[data-testid="wand-state-wd1"]');
    ok("заряды посоха сохранились", charges.trim() === "5/5", charges);
    ok("расход жезла сохранился", wand.includes("уже использован"), wand);

    // 6. Свиток списывается из инвентаря.
    let left = await pick(win, '[data-testid="consumable-left-sc1"]');
    ok("свитков двое", left.includes("осталось 2"), left);
    ok("свиток использован", (await clickAria(win, "Использовать: Свиток Молния")) === true);
    await new Promise((r) => setTimeout(r, 900));
    left = await pick(win, '[data-testid="consumable-left-sc1"]');
    ok("остался один свиток", left.includes("осталось 1"), left);

    let stored = await js(win, "Object.values(JSON.parse(localStorage.getItem('pfc-db:inventory')))");
    const scroll = stored.find((i) => i.id === "sc1");
    ok("списание ушло в инвентарь", scroll && scroll.quantity === 1,
      scroll ? String(scroll.quantity) : "нет предмета");

    // Последний свиток исчезает из инвентаря целиком.
    await clickAria(win, "Использовать: Свиток Молния");
    await new Promise((r) => setTimeout(r, 900));
    stored = await js(win, "Object.values(JSON.parse(localStorage.getItem('pfc-db:inventory')))");
    ok("кончившийся свиток удалён", !stored.some((i) => i.id === "sc1"));
    body = await text(win);
    ok("свитка больше нет на экране", !body.includes("Свиток Молния"));

    // 7. Новая подготовка обнуляет расход жезла.
    ok("вторая подготовка", (await clickText(win, "Ежедневная подготовка")) === true);
    await new Promise((r) => setTimeout(r, 800));
    wand = await pick(win, '[data-testid="wand-state-wd1"]');
    ok("жезл снова готов", wand.includes("готов"), wand);

    await js(win, `
      (function () {
        localStorage.removeItem('pfc-db:inventory');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pf2e_active_character');
        localStorage.removeItem('rnr-magic-hero');
      })();
      true;
    `);

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 8).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.error("СБОЙ:", e);
    app.exit(1);
  }
});
