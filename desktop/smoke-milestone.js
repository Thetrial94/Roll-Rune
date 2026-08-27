// Режим вех: опыт не считается, уровень даёт мастер.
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
  await new Promise((r) => setTimeout(r, 1100));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);
const clickToast = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll('[data-sonner-toast] button')]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'gm');
        localStorage.removeItem('rnr-battles');
        localStorage.removeItem('rnr-tracker');
        const mk = (id, ch) => ({ id, playerName: 'Игрок', characterName: ch,
          ancestry: '', characterClass: '', level: 3, notes: '' });
        localStorage.setItem('rnr-gm', JSON.stringify({
          campaigns: [{
            id: 'c1', name: 'Гробница', summary: '', progression: 'xp',
            partyLevel: 3, xp: 0, members: [mk('m1','Мираэль'), mk('m2','Ксандр')],
            encounters: [], notes: [], archived: false,
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          activeCampaignId: 'c1'
        }));
      })();
      true;
    `);

    // 1. По умолчанию — опыт.
    await go(win, "/gm/campaigns");
    let body = await text(win);
    ok("виден выбор способа роста", body.includes("Рост партии"));
    ok("по умолчанию режим опыта", body.includes("до уровня 4 осталось"));

    // 2. Переключение на вехи.
    ok("переключение сработало", (await clickText(win, "Вехи")) === true);
    await new Promise((r) => setTimeout(r, 800));
    let gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("способ сохранён", gm.campaigns[0].progression === "milestone",
      gm.campaigns[0].progression);
    body = await text(win);
    ok("опыт скрыт", !body.includes("до уровня 4 осталось"));
    ok("видно пояснение про вехи", body.includes("опыт не считается"));

    // 3. Ручное повышение уровня.
    ok("кнопка повышения есть", (await clickText(win, "Поднять уровень")) === true);
    await new Promise((r) => setTimeout(r, 600));
    ok("подтверждение показано", (await clickToast(win, "Поднять")) === true);
    await new Promise((r) => setTimeout(r, 900));
    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("уровень партии вырос", gm.campaigns[0].partyLevel === 4,
      String(gm.campaigns[0].partyLevel));
    ok("участники выросли",
      gm.campaigns[0].members.every((m) => m.level === 4),
      gm.campaigns[0].members.map((m) => m.level).join(","));

    // 4. Понижение.
    await clickText(win, "Понизить");
    await new Promise((r) => setTimeout(r, 600));
    await clickToast(win, "Понизить");
    await new Promise((r) => setTimeout(r, 900));
    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("уровень понижен", gm.campaigns[0].partyLevel === 3,
      String(gm.campaigns[0].partyLevel));

    // 5. Бой в режиме вех не начисляет опыт, но пишется в журнал.
    await js(win, `
      (function () {
        const c = (id, name) => ({ id, baseName: name, name, kind: 'creature',
          initiative: 10, hp: 6, hpMax: 6, conditions: [], dead: false });
        localStorage.setItem('rnr-battles', JSON.stringify({
          battles: [{
            id: 'b1', campaignId: 'c1', title: 'Бой в склепе',
            state: { id: 'enc-1', title: 'Бой в склепе', round: 2, turnIndex: 0,
                     createdAt: '2026-01-01T00:00:00.000Z', order: [c('x','Гоблин')] },
            xpAward: 800, status: 'active',
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          currentId: 'b1'
        }));
      })();
      true;
    `);
    await go(win, "/encounter/run");
    ok("бой открыт", (await text(win)).includes("Бой в склепе"));
    await clickText(win, "Завершить");
    await new Promise((r) => setTimeout(r, 1000));

    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("опыт не начислен", gm.campaigns[0].xp === 0, String(gm.campaigns[0].xp));
    ok("уровень не изменился", gm.campaigns[0].partyLevel === 3);
    const log = gm.campaigns[0].notes.find((n) => n.kind === "session");
    ok("бой записан в журнал", !!log && log.body.includes("Бой «Бой в склепе» завершён"),
      log ? log.body : "нет записи");
    ok("в записи нет упоминания опыта", !!log && !log.body.includes("опыта"),
      log ? log.body : "");

    // 6. Возврат к опыту возвращает счётчик.
    await go(win, "/gm/campaigns");
    await clickText(win, "Опыт");
    await new Promise((r) => setTimeout(r, 800));
    body = await text(win);
    ok("счётчик опыта вернулся", body.includes("до уровня 4 осталось"));

    // 7. Обзор мастера отражает режим.
    await js(win, `
      (function () {
        const s = JSON.parse(localStorage.getItem('rnr-gm'));
        s.campaigns[0].progression = 'milestone';
        localStorage.setItem('rnr-gm', JSON.stringify(s));
      })();
      true;
    `);
    await go(win, "/gm");
    body = await text(win);
    ok("обзор показывает рост по вехам", body.includes("рост по вехам"));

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
