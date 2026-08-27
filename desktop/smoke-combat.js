// Боевой экран игрока: бой переживает закрытие программы, между сохранёнными
// боями можно переключаться, завершённый бой можно открыть заново.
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
  await new Promise((r) => setTimeout(r, 1500));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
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
const journal = (win) =>
  js(win, "JSON.parse(localStorage.getItem('rnr-combat') || 'null')");

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.removeItem('rnr-combat');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Мираэль', playerName: '', heritage: 'Эльф',
          background: '', characterClass: 'Следопыт', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 3, heroPoints: 0,
          strength: 12, dexterity: 18, constitution: 12,
          intelligence: 10, wisdom: 14, charisma: 10,
          classDc: 0, initiative: 0, ac: 18, acBase: 10, acArmor: 2, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 34, hpMax: 34, hpCurrent: 34, hpTemp: 0, speed: 25, perception: 9,
          skills: [], feats: [], meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Мираэль', heritage: 'Эльф',
        characterClass: 'Следопыт', level: 3
      }));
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
    await go(win, "/combat");

    let body = await text(win);
    ok("бой открылся", body.includes("Раунд 1"), body.slice(0, 60));

    let saved = await journal(win);
    ok("бой записан в журнал", !!saved && saved.combats.length === 1);
    ok("бой привязан к персонажу", saved.combats[0].characterId === "hero");
    ok("бой открыт", saved.currentId === saved.combats[0].id);

    // 1. Урон и конец хода меняют состояние — и оно уходит в журнал.
    ok("урон нанесён", (await clickAria(win, "Получить урон")) === true);
    await new Promise((r) => setTimeout(r, 600));
    saved = await journal(win);
    let self = saved.combats[0].state.order.find((c) => c.isSelf);
    ok("хиты записаны", self.hp === 31, String(self.hp));

    ok("ход завершён", (await clickText(win, "Завершить свой ход")) === true);
    await new Promise((r) => setTimeout(r, 700));
    saved = await journal(win);
    ok("раунд записан", saved.combats[0].state.round === 2,
      String(saved.combats[0].state.round));

    // 2. Главное: бой переживает закрытие экрана.
    await go(win, "/inventory");
    await go(win, "/combat");
    body = await text(win);
    ok("вернулись в тот же бой", body.includes("Раунд 2"), body.slice(0, 60));
    saved = await journal(win);
    self = saved.combats[0].state.order.find((c) => c.isSelf);
    ok("хиты не сбросились", self.hp === 31, String(self.hp));
    ok("новый бой не завёлся", saved.combats.length === 1,
      String(saved.combats.length));

    // 3. Панель сохранённых боёв: заводим второй бой.
    ok("панель открыта", (await clickText(win, "Локально")) === true);
    await new Promise((r) => setTimeout(r, 600));
    body = await text(win);
    // Заголовки-рубрики выводятся заглавными через CSS, а innerText это учитывает.
    ok("список боёв виден", body.toLowerCase().includes("сохранённые бои"));

    ok("новый бой создан", (await clickText(win, "Новый бой")) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await journal(win);
    ok("боёв стало два", saved.combats.length === 2, String(saved.combats.length));
    body = await text(win);
    ok("новый бой с первого раунда", body.includes("Раунд 1"), body.slice(0, 60));

    const first = saved.combats.find((c) => c.state.round === 2);
    ok("прежний бой цел", !!first && first.state.order.find((c) => c.isSelf).hp === 31);

    // 4. Переключение обратно на прежний бой.
    await clickText(win, "Локально");
    await new Promise((r) => setTimeout(r, 600));
    ok("прежний бой открыт", (await clickAria(win, `Открыть бой: ${first.title}`)) === true);
    await new Promise((r) => setTimeout(r, 900));
    body = await text(win);
    ok("вернулись к раунду 2", body.includes("Раунд 2"), body.slice(0, 60));

    // 5. Завершение боя и возврат к нему.
    await clickText(win, "Локально");
    await new Promise((r) => setTimeout(r, 600));
    ok("бой завершён", (await clickAria(win, `Завершить бой: ${first.title}`)) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await journal(win);
    const finished = saved.combats.find((c) => c.id === first.id);
    ok("статус завершённого", finished.status === "finished", finished.status);
    ok("завершённый бой закрыт", saved.currentId !== first.id);

    await go(win, "/combat");
    body = await text(win);
    ok("после завершения открыт другой бой", body.includes("Раунд 1"), body.slice(0, 60));

    // Завершённый бой сохранился и открывается заново.
    await clickText(win, "Локально");
    await new Promise((r) => setTimeout(r, 600));
    body = await text(win);
    ok("завершённый виден в списке", body.includes("завершён"));
    ok("завершённый открыт заново",
      (await clickAria(win, `Открыть бой: ${first.title}`)) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await journal(win);
    ok("бой снова идёт",
      saved.combats.find((c) => c.id === first.id).status === "active");

    await js(win, `
      (function () {
        localStorage.removeItem('rnr-combat');
        localStorage.removeItem('pfc-db:characters');
        localStorage.removeItem('pf2e_active_character');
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
