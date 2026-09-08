// Экран ведения игры: отсчёт состояний по раундам и заметки в журнал сессии.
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

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Готовый бой в журнале: воин и гоблин, привязка к кампании.
    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'gm');
        localStorage.removeItem('rnr-tracker');
        localStorage.setItem('rnr-gm', JSON.stringify({
          campaigns: [{
            id: 'c1', name: 'Гробница', summary: '', partyLevel: 3,
            members: [], encounters: [], notes: [], archived: false,
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          activeCampaignId: 'c1'
        }));
        const mk = (id, name, kind) => ({
          id, baseName: name, name, kind, initiative: 15,
          hp: 20, hpMax: 20, conditions: [], dead: false
        });
        const tracker = {
          id: 'enc-1', title: 'Бой в склепе', round: 1, turnIndex: 0,
          createdAt: '2026-01-01T00:00:00.000Z',
          order: [mk('a','Воин','player'), mk('b','Гоблин','creature')]
        };
        localStorage.setItem('rnr-battles', JSON.stringify({
          battles: [{
            id: 'b1', campaignId: 'c1', title: 'Бой в склепе', state: tracker,
            status: 'active', createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          currentId: 'b1'
        }));
      })();
      true;
    `);

    await go(win, "/encounter/run");
    let body = await text(win);
    ok("бой открыт", body.includes("Бой в склепе"));

    // 1. Вешаем состояние на две раунда.
    await js(win, `
      (function () {
        // Ищем в списке участников, а не в очереди хода: с общим боевым
        // каркасом имена встречаются и там, и там.
        const list = document.querySelector('[data-testid="combatant-list"]');
        const li = [...list.querySelectorAll("li")]
          .find((x) => x.innerText.includes("Воин"));
        [...li.querySelectorAll("button")].find((b) => b.innerText.includes("Воин")).click();
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 500));
    await js(win, TYPE);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Длительность состояния в раундах"]');
        window.__type(input, "2");
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    ok("состояние навешено", (await clickText(win, "+ Замедлен")) === true);
    await new Promise((r) => setTimeout(r, 600));

    let journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    let warrior = journal.battles[0].state.order.find((c) => c.id === "a");
    ok("длительность записана", warrior.conditions[0].rounds === 2,
      String(warrior.conditions[0].rounds));
    body = await text(win);
    ok("остаток раундов показан", body.includes("2р"));

    // 2. Конец хода воина — остаётся один раунд.
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 600));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    warrior = journal.battles[0].state.order.find((c) => c.id === "a");
    ok("после хода остался раунд", warrior.conditions[0].rounds === 1,
      String(warrior.conditions[0].rounds));

    // 3. Ход гоблина чужие состояния не трогает.
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 600));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    warrior = journal.battles[0].state.order.find((c) => c.id === "a");
    ok("чужой ход не тикает", warrior.conditions[0].rounds === 1,
      String(warrior.conditions[0].rounds));

    // 4. Следующий ход воина — состояние снимается само.
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 700));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    warrior = journal.battles[0].state.order.find((c) => c.id === "a");
    ok("состояние снялось само", warrior.conditions.length === 0,
      String(warrior.conditions.length));

    // 5. Заметка по ходу игры уходит в журнал сессии.
    await go(win, "/encounter/run");
    body = await text(win);
    ok("панель заметок есть", body.includes("Заметки по игре"));
    ok("панель раскрылась", (await clickText(win, "Заметки по игре")) === true);
    await new Promise((r) => setTimeout(r, 500));

    await js(win, TYPE);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Заметка по ходу игры"]');
        window.__type(input, "Гоблин сбежал через люк");
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    ok("кнопка записи сработала", (await clickText(win, "Записать")) === true);
    await new Promise((r) => setTimeout(r, 800));

    let gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    const sessionNote = gm.campaigns[0].notes.find((n) => n.kind === "session");
    ok("создана запись сессии", !!sessionNote);
    ok("строка помечена раундом",
      /Раунд \d+: Гоблин сбежал через люк/.test(sessionNote.body), sessionNote.body);
    ok("заголовок с датой", /^Сессия от \d{4}-\d{2}-\d{2}$/.test(sessionNote.title),
      sessionNote.title);

    // 6. Вторая заметка дописывается в ту же запись.
    await js(win, TYPE);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Заметка по ходу игры"]');
        window.__type(input, "Нашли ключ от склепа");
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 400));
    await clickText(win, "Записать");
    await new Promise((r) => setTimeout(r, 800));
    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    const sessions = gm.campaigns[0].notes.filter((n) => n.kind === "session");
    ok("запись за день одна", sessions.length === 1, String(sessions.length));
    ok("обе строки на месте",
      sessions[0].body.includes("Гоблин сбежал") && sessions[0].body.includes("Нашли ключ"));

    // 6.5. Заготовленная запись кампании читается прямо в трекере: во время
    // боя мастеру нужна зацепка и реплика NPC, а не поход в другой раздел.
    await js(win, `
      (function () {
        const gm = JSON.parse(localStorage.getItem('rnr-gm'));
        gm.campaigns[0].notes.unshift({
          id: 'n-hook', title: 'Зацепка: письмо в сапоге',
          body: 'У главаря письмо с печатью барона.',
          kind: 'plot', pinned: true, date: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z'
        });
        localStorage.setItem('rnr-gm', JSON.stringify(gm));
      })(); true;
    `);
    await go(win, "/encounter/run");
    // Заголовок панели к этому моменту несёт счётчик «· N за сегодня»,
    // поэтому ищем по вхождению, а не по точному совпадению.
    await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.includes("Заметки по игре"));
        if (b) b.click();
        return !!b;
      })()
    `);
    await new Promise((r) => setTimeout(r, 500));
    body = await text(win);
    ok("заготовленная запись видна в трекере",
      body.includes("Зацепка: письмо в сапоге"));
    // В строке записи рядом с заголовком стоит вид («Сюжет»), поэтому опять
    // по вхождению.
    ok("текст записи раскрывается", (await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.includes("Зацепка: письмо в сапоге"));
        if (b) b.click();
        return !!b;
      })()
    `)) === true);
    await new Promise((r) => setTimeout(r, 400));
    body = await text(win);
    ok("текст записи показан",
      body.includes("письмо с печатью барона"));

    // 7. Записи видны в разделе «Записи».
    await go(win, "/gm/notes");
    body = await text(win);
    ok("журнал сессии виден в записях", body.includes("Сессия от"));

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
