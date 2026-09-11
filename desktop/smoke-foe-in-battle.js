// Противник посреди боя: приходит в очередь и встаёт на карту.
//
// За столом это обычное дело: партия нашумела, и на шум пришли ещё двое.
// Добавить их было нечем — кнопка в трекере заводила только своего, с именем и
// хитами вручную, без статблока и без портрета. Мастер уходил в раздел
// «Карты», ставил фишку там и вёл хиты отдельно от трекера.
require("./main.js");

const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];

function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (win) => js(win, "document.body.innerText");

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await pause(100);
  }
  throw new Error("окно не появилось");
}

async function go(win, route, wait = 1800) {
  try {
    await win.loadURL(`app://roll-and-rune${route}`);
  } catch {
    /* редирект — не ошибка */
  }
  await pause(wait);
}

/** Бой из одного игрока и карта восемь на восемь под него. */
const SEED = `
  (function () {
    localStorage.setItem('rnr-app-mode', 'gm');
    const order = [{ id: 'p1', baseName: 'Мираэль', name: 'Мираэль', kind: 'player',
      initiative: 18, hp: 20, hpMax: 20, conditions: [], dead: false }];
    localStorage.setItem('rnr-battles', JSON.stringify({
      battles: [{ id: 'b1', campaignId: null, title: 'Засада',
        state: { id: 'e1', title: 'Засада', round: 1, turnIndex: 0,
                 createdAt: '2026-01-01T00:00:00.000Z', order },
        xpAward: 0, status: 'active',
        createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
      currentId: 'b1' }));
    localStorage.setItem('rnr-maps', JSON.stringify({
      maps: [{ id: 'm1', name: 'Поляна', cols: 8, rows: 8, cell: 5, floor: 0,
        tokens: [], walls: [], terrain: [], areas: [], images: [], notes: [],
        createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
      currentId: 'm1' }));
  })(); true;
`;

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    win.setContentSize(1280, 900);
    await pause(1500);

    await js(win, SEED);
    await go(win, "/encounter/run");
    let body = await text(win);
    ok("бой открыт", body.includes("Засада"));

    ok("кнопка «Добавить противника» на экране",
      (await js(win, `!!document.querySelector('[data-testid="add-foe"]')`)) === true);

    await js(win, `document.querySelector('[data-testid="add-foe"]').click(); true`);
    await pause(600);

    // Без поиска показывается короткий список, а не весь бестиарий.
    const shown = await js(win, `
      document.querySelectorAll('button[aria-label^="Добавить противника: "]').length
    `);
    ok("список короткий, а не весь бестиарий", shown > 0 && shown <= 12, `${shown} шт.`);

    // Поиск по имени.
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Поиск противника"]');
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'Гоблин');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })(); true;
    `);
    await pause(600);
    const names = await js(win, `
      [...document.querySelectorAll('button[aria-label^="Добавить противника: "]')]
        .map((b) => b.getAttribute('aria-label').replace('Добавить противника: ', ''))
    `);
    ok("поиск нашёл гоблинов", names.length > 0 && names.every((n) => n.includes("Гоблин")),
      names.join(", ").slice(0, 100));

    const picked = names[0];
    await js(win, `
      document.querySelector('button[aria-label="Добавить противника: ${picked}"]').click(); true
    `);
    await pause(1500);

    const journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    const order = journal.battles[0].state.order;
    const foe = order.find((c) => c.baseName === picked);
    ok("противник в очереди боя", !!foe, order.map((c) => c.name).join(", "));
    ok("пришёл со статблоком", !!foe && typeof foe.creatureId === "string",
      foe ? String(foe.creatureId) : "нет");
    ok("пришёл с хитами", !!foe && foe.hpMax > 0, foe ? `${foe.hp}/${foe.hpMax}` : "нет");
    ok("пришёл с уровнем и КД",
      !!foe && typeof foe.level === "number" && typeof foe.ac === "number",
      foe ? `ур. ${foe.level}, КД ${foe.ac}` : "нет");

    const maps = await js(win, "JSON.parse(localStorage.getItem('rnr-maps'))");
    const tokens = maps.maps[0].tokens;
    ok("фишка встала на карту", tokens.length === 1, `${tokens.length} шт.`);
    const token = tokens[0];
    ok("фишка связана с участником боя",
      !!token && !!foe && token.combatantId === foe.id,
      token ? String(token.combatantId) : "нет");
    ok("фишка знает хиты", !!token && token.hpMax === foe.hpMax,
      token ? `${token.hp}/${token.hpMax}` : "нет");
    ok("фишка стоит в поле карты",
      !!token && token.x >= 0 && token.y >= 0 && token.x < 8 && token.y < 8,
      token ? `${token.x}:${token.y}` : "нет");
    ok("у фишки портрет из набора", !!token && !!token.art, token ? String(token.art) : "нет");
    ok("у фишки размер существа", !!token && token.size === "small",
      token ? String(token.size) : "нет");

    /* Крупное существо занимает больше клетки. */
    await js(win, `document.querySelector('[data-testid="add-foe"]').click(); true`);
    await pause(500);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Поиск противника"]');
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'Холмовой');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })(); true;
    `);
    await pause(600);
    const giant = await js(win, `
      (function () {
        const b = document.querySelector('button[aria-label^="Добавить противника: Холмовой"]');
        if (b) b.click();
        return !!b;
      })()
    `);
    ok("великан найден и поставлен", giant === true);
    await pause(1500);
    const withGiant = await js(win, "JSON.parse(localStorage.getItem('rnr-maps'))");
    const big = withGiant.maps[0].tokens.find((t) => t.name.indexOf("Холмовой") === 0);
    ok("великан занимает две клетки на две", !!big && big.size === "large",
      big ? String(big.size) : "нет");

    /* Второй такой же получает номер, а не сливается с первым. */
    await js(win, `document.querySelector('[data-testid="add-foe"]').click(); true`);
    await pause(500);
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Поиск противника"]');
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, ${JSON.stringify(picked)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })(); true;
    `);
    await pause(600);
    await js(win, `
      document.querySelector('button[aria-label="Добавить противника: ${picked}"]').click(); true
    `);
    await pause(1500);

    const after = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    const twins = after.battles[0].state.order.filter((c) => c.baseName === picked);
    ok("двое одинаковых — двое в очереди", twins.length === 2, `${twins.length} шт.`);
    ok("у них разные имена", twins.length === 2 && twins[0].name !== twins[1].name,
      twins.map((c) => c.name).join(", "));
    ok("у них разные идентификаторы",
      twins.length === 2 && twins[0].id !== twins[1].id);

    const maps2 = await js(win, "JSON.parse(localStorage.getItem('rnr-maps'))");
    const t2 = maps2.maps[0].tokens;
    const same = t2.filter((t) => t.name.indexOf(picked) === 0);
    ok("на карте тоже двое одинаковых", same.length === 2, `${same.length} шт.`);
    ok("фишки не сели друг на друга",
      same.length === 2 && !(same[0].x === same[1].x && same[0].y === same[1].y),
      same.map((t) => `${t.x}:${t.y}`).join(" и "));

    await js(win, `
      ['rnr-battles','rnr-maps','rnr-app-mode'].forEach((k) => localStorage.removeItem(k));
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
