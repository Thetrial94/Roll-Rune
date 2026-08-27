// Проверка подготовки боёв: параметры из кампании, сохранение заготовки,
// запуск в трекер вместе с игроками.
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
  await new Promise((r) => setTimeout(r, 1000));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Готовим кампанию с тремя игроками 5 уровня прямо в хранилище.
    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'gm');
        localStorage.removeItem('rnr-tracker');
        localStorage.removeItem('rnr-battles');
        const mk = (id, player, character) => ({
          id, playerName: player, characterName: character,
          ancestry: '', characterClass: '', level: 5, notes: ''
        });
        localStorage.setItem('rnr-gm', JSON.stringify({
          campaigns: [{
            id: 'c1', name: 'Гробница', summary: '', partyLevel: 5,
            members: [mk('m1','Аня','Мираэль'), mk('m2','Борис','Ксандр'), mk('m3','Вика','Тарн')],
            encounters: [], archived: false,
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          activeCampaignId: 'c1'
        }));
      })();
      true;
    `);

    // 1. Генератор берёт параметры из активной кампании.
    await go(win, "/encounter");
    let body = await text(win);
    ok("генератор знает про кампанию", body.includes("Гробница"));
    const params = await js(win, `
      (function () {
        const inputs = [...document.querySelectorAll('input[type="number"]')];
        return { level: inputs[0].value, size: inputs[1].value };
      })()
    `);
    ok("уровень партии подставлен", params.level === "5", params.level);
    ok("число игроков подставлено", params.size === "3", params.size);

    // 2. Генерация и сохранение заготовки.
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Сгенерировать")).click()
    `);
    await new Promise((r) => setTimeout(r, 900));
    body = await text(win);
    ok("варианты сгенерированы", /XP/.test(body));

    const saveClicked = await js(win, `
      (function () {
        const btn = [...document.querySelectorAll("button")]
          .find((b) => b.innerText.trim() === "Сохранить");
        if (btn) btn.click();
        return !!btn;
      })()
    `);
    ok("кнопка сохранения есть", saveClicked === true);
    await new Promise((r) => setTimeout(r, 800));

    let saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    const encounters = saved.campaigns[0].encounters;
    ok("заготовка сохранена в кампанию", encounters.length === 1, String(encounters.length));
    ok("у заготовки есть состав", encounters[0].entries.length > 0);
    ok("параметры записаны", encounters[0].partyLevel === 5 && encounters[0].partySize === 3);

    // 3. Библиотека заготовок.
    await go(win, "/gm/encounters");
    body = await text(win);
    ok("заготовка видна в библиотеке", body.includes("Гробница") && /XP/.test(body));
    ok("показан состав боя", /ур\. /.test(body));

    // 4. Запуск в трекер вместе с игроками.
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.includes("Запустить")).click()
    `);
    await new Promise((r) => setTimeout(r, 1200));

    // Бой уходит в журнал боёв: там же лежит и состояние трекера.
    const journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    const current = journal.battles.find((b) => b.id === journal.currentId);
    ok("бой попал в журнал", !!current, String(journal.battles.length));
    const tracker = current.state;
    ok("трекер создан", !!tracker && Array.isArray(tracker.order));
    const players = tracker.order.filter((c) => c.kind === "player");
    ok("игроки попали в очередь", players.length === 3, String(players.length));
    ok("имена персонажей в очереди",
      players.map((p) => p.baseName).join(",") === "Мираэль,Ксандр,Тарн",
      players.map((p) => p.baseName).join(","));
    const monsters = tracker.order.filter((c) => c.kind !== "player");
    ok("противники в очереди", monsters.length > 0, String(monsters.length));

    const url = await js(win, "location.pathname");
    ok("перешли в трекер", url === "/encounter/run", url);
    body = await text(win);
    ok("трекер показывает участников", body.includes("Мираэль"));

    // 5. Удаление заготовки.
    await go(win, "/gm/encounters");
    await js(win, `
      document.querySelector('button[aria-label="Удалить заготовку"]').click()
    `);
    await new Promise((r) => setTimeout(r, 500));
    await js(win, `
      [...document.querySelectorAll("button")]
        .find((b) => b.innerText.trim() === "Удалить").click()
    `);
    await new Promise((r) => setTimeout(r, 700));
    saved = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("заготовка удалена", saved.campaigns[0].encounters.length === 0,
      String(saved.campaigns[0].encounters.length));

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 8).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.message);
    app.exit(2);
  }
});
