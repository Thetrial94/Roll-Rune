// Опыт партии: начисление за бой, рост уровня, ручное начисление, запись в журнал.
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
const TYPE = `
window.__type = function (el, value) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};
true;
`;

function seedCampaign() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-tracker');
      const mk = (id, ch, lvl) => ({
        id, playerName: 'Игрок', characterName: ch, ancestry: '', characterClass: '',
        level: lvl, notes: ''
      });
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [mk('m1','Мираэль',3), mk('m2','Ксандр',3)],
          encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
    })();
    true;
  `;
}

/** Кладёт в журнал новый открытый бой с заданной наградой. */
function seedBattle(id, xpAward) {
  return `
    (function () {
      const c = (cid, name) => ({
        id: cid, baseName: name, name, kind: 'creature', initiative: 10,
        hp: 6, hpMax: 6, conditions: [], dead: false
      });
      const journal = JSON.parse(localStorage.getItem('rnr-battles') || '{"battles":[],"currentId":null}');
      journal.battles.unshift({
        id: '${id}', campaignId: 'c1', title: 'Бой в склепе',
        state: { id: 'enc-${id}', title: 'Бой в склепе', round: 2, turnIndex: 0,
                 createdAt: '2026-01-01T00:00:00.000Z', order: [c('x','Гоблин')] },
        xpAward: ${xpAward}, status: 'active',
        createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
      });
      journal.currentId = '${id}';
      localStorage.setItem('rnr-battles', JSON.stringify(journal));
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

    // 1. Небольшая награда: опыт копится, уровень не растёт.
    await js(win, `localStorage.removeItem('rnr-battles'); true;`);
    await js(win, seedCampaign());
    await js(win, seedBattle("b1", 120));
    await go(win, "/encounter/run");
    ok("бой открыт", (await text(win)).includes("Бой в склепе"));
    ok("завершение сработало", (await clickText(win, "Завершить")) === true);
    await new Promise((r) => setTimeout(r, 1000));

    let gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("опыт начислен", gm.campaigns[0].xp === 120, String(gm.campaigns[0].xp));
    ok("уровень партии не изменился", gm.campaigns[0].partyLevel === 3);
    ok("уровни участников не изменились",
      gm.campaigns[0].members.every((m) => m.level === 3));
    const log = gm.campaigns[0].notes.find((n) => n.kind === "session");
    ok("бой записан в журнал сессии", !!log && log.body.includes("+120 опыта"),
      log ? log.body : "нет записи");

    // 2. Крупная награда поверх накопленного поднимает уровень.
    await js(win, seedBattle("b2", 900));
    await go(win, "/encounter/run");
    await clickText(win, "Завершить");
    await new Promise((r) => setTimeout(r, 1000));
    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("уровень партии вырос", gm.campaigns[0].partyLevel === 4,
      String(gm.campaigns[0].partyLevel));
    ok("опыт обнулился с остатком", gm.campaigns[0].xp === 20,
      String(gm.campaigns[0].xp));
    ok("участники выросли",
      gm.campaigns[0].members.every((m) => m.level === 4),
      gm.campaigns[0].members.map((m) => m.level).join(","));

    // 3. Прогресс виден в карточке кампании.
    await go(win, "/gm/campaigns");
    let body = await text(win);
    ok("виден переключатель прогрессии", body.includes("Опыт") && body.includes("Вехи"));
    ok("показан остаток до уровня", body.includes("до уровня 5"), body.slice(0, 0));

    // 4. Ручное начисление за неболевые достижения.
    await js(win, TYPE);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Сколько опыта начислить"]');
        window.__type(input, "80");
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    ok("ручное начисление сработало", (await clickText(win, "Начислить")) === true);
    await new Promise((r) => setTimeout(r, 900));
    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("ручной опыт добавился", gm.campaigns[0].xp === 100, String(gm.campaigns[0].xp));

    // 5. Обзор мастера показывает опыт.
    await go(win, "/gm");
    body = await text(win);
    ok("обзор показывает опыт", /опыт 100\/1000/.test(body));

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
