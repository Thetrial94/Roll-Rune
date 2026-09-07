// Боевой экран: фишки двигаются, мёртвые перечёркнуты, область заклинания
// ставится на поле, а ход боя уезжает игрокам вместе с картой.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (label, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await pause(100);
  }
  throw new Error("окно не появилось");
}
const js = (win, code) => win.webContents.executeJavaScript(code);
async function go(win, route, wait = 2400) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(wait);
}
const click = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

const SEED = `(function(){
  localStorage.setItem('rnr-app-mode','gm');
  // Карты живут внутри кампании: без активной кампании страница /gm/maps
  // показывает «Нет активной кампании» и заготовок не предлагает. Раньше
  // проверка проходила только потому, что кампанию оставлял после себя
  // соседний прогон, — то есть зависела от порядка запуска.
  localStorage.setItem('rnr-gm', JSON.stringify({
    campaigns: [{
      id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
      members: [], encounters: [], notes: [], archived: false,
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
    }],
    activeCampaignId: 'c1'
  }));
  localStorage.setItem('rnr-rail', JSON.stringify({normal:true,battle:false}));
  const order=[
    {id:'p1',baseName:'Мираэль',name:'Мираэль',kind:'player',initiative:21,hp:41,hpMax:58,ac:21,conditions:[],dead:false,perception:12},
    {id:'f1',baseName:'Волк',name:'Волк',kind:'creature',initiative:19,hp:9,hpMax:16,ac:15,level:1,conditions:[],dead:false,perception:7},
    {id:'f2',baseName:'Гоблин',name:'Гоблин',kind:'creature',initiative:11,hp:0,hpMax:6,ac:16,level:-1,conditions:[],dead:true,perception:5}
  ];
  localStorage.setItem('rnr-battles', JSON.stringify({battles:[{id:'b1',campaignId:null,title:'Засада',
    createdAt:'2026-01-01T00:00:00.000Z',finishedAt:null,
    state:{id:'b1',title:'Засада',round:2,turnIndex:1,order,createdAt:'2026-01-01T00:00:00.000Z'}}],currentId:'b1'}));
})(); true;`;

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    win.setContentSize(1440, 900);
    await pause(1400);

    /* --- Готовим карту с фишками из боя --- */
    await go(win, "/gm/maps");
    await js(win, SEED);
    await go(win, "/gm/maps");
    // Ряд заготовок свёрнут, если карты уже есть, и раскрывается не мгновенно:
    // ждём кнопку, а не надеемся на одну попытку.
    const makeDungeon = async () => {
      for (let i = 0; i < 6; i += 1) {
        const clicked = await js(win, `
          (function () {
            const b = [...document.querySelectorAll("button")].find(
              (x) => x.textContent.trim() === "Подземелье");
            if (b) { b.click(); return true; }
            const open = [...document.querySelectorAll("button")].find(
              (x) => x.textContent.trim().startsWith("Новая карта по заготовке"));
            if (open) open.click();
            return false;
          })()
        `);
        if (clicked) return true;
        await pause(600);
      }
      return false;
    };
    ok("заготовка карты создана", (await makeDungeon()) === true);
    await pause(1600);

    // Ставим фишки участников боя на карту напрямую: кнопка расстановки живёт
    // в разных местах, а проверяем мы не её.
    await js(win, `
      (function () {
        const raw = JSON.parse(localStorage.getItem('rnr-maps'));
        const map = raw.maps.find(m => m.id === raw.currentId) || raw.maps[0];
        map.tokens = [
          { id:'t1', name:'Мираэль', kind:'player', size:'medium', x:2, y:2,
            combatantId:'p1', hp:41, hpMax:58, level:0 },
          { id:'t2', name:'Волк', kind:'foe', size:'medium', x:5, y:4,
            combatantId:'f1', hp:9, hpMax:16, level:0 },
          { id:'t3', name:'Гоблин', kind:'foe', size:'medium', x:7, y:6,
            combatantId:'f2', hp:0, hpMax:6, dead:true, level:0 }
        ];
        localStorage.setItem('rnr-maps', JSON.stringify(raw));
      })(); true;
    `);

    /* --- 1. Карта видна на боевом экране --- */
    await go(win, "/encounter/run", 2800);
    ok("поле боя показано", (await js(win,
      `!!document.querySelector('[data-testid="table-canvas"]')`)) === true);
    ok("фишки на месте", (await js(win,
      `document.querySelectorAll('[data-testid^="token-"]').length`)) === 3);

    /* --- 2. Мёртвая фишка перечёркнута --- */
    const crossed = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-t3"]');
        return g ? g.querySelectorAll("line").length : 0;
      })()
    `);
    ok("мёртвая фишка перечёркнута", crossed === 2, String(crossed));

    const alive = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-t2"]');
        return g ? g.querySelectorAll("line").length : -1;
      })()
    `);
    ok("живая фишка не перечёркнута", alive === 0, String(alive));

    /* --- 3. Фишка двигается прямо на боевом экране --- */
    const before = await js(win,
      `document.querySelector('[data-testid="token-t2"]').getAttribute("data-cell")`);
    await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-t2"]');
        const svg = g.ownerSVGElement;
        const r = svg.getBoundingClientRect();
        const ev = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, {
          clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 7 }));
        ev(g, "pointerdown", 5 * 48 + 24, 4 * 48 + 24);
        ev(g, "pointermove", 8 * 48 + 24, 4 * 48 + 24);
        ev(g, "pointerup", 8 * 48 + 24, 4 * 48 + 24);
      })(); true;
    `);
    await pause(900);
    const after = await js(win,
      `document.querySelector('[data-testid="token-t2"]').getAttribute("data-cell")`);
    ok("фишка переехала", before !== after, `${before} → ${after}`);

    const saved = await js(win, `
      (function () {
        const raw = JSON.parse(localStorage.getItem('rnr-maps'));
        const map = raw.maps.find(m => m.id === raw.currentId) || raw.maps[0];
        const t = map.tokens.find(t => t.id === 't2');
        return t ? t.x + "," + t.y : "нет";
      })()
    `);
    ok("новая клетка сохранена", saved === after, `${saved} против ${after}`);

    /* --- 4. Область заклинания ставится на поле --- */
    ok("фигура выбирается", (await click(win, "Фигура: Конус")) === true);
    await pause(300);
    ok("размер выбирается", (await click(win, "Размер: 30 футов")) === true);
    await pause(300);
    await js(win, `
      (function () {
        const svg = document.querySelector('[data-testid="table-canvas"] svg');
        const r = svg.getBoundingClientRect();
        const ev = (type, x, y) => svg.dispatchEvent(new PointerEvent(type, {
          clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 9 }));
        ev("pointerdown", 100, 100);
        ev("pointermove", 300, 260);
        ev("pointerup", 300, 260);
      })(); true;
    `);
    await pause(600);
    ok("конус нарисован на поле", (await js(win,
      `!!document.querySelector('[data-testid="table-canvas"] svg polygon')`)) === true);

    // Клетки под областью — то, ради чего область и рисуют: спор «я в конусе
    // или нет» решается клеткой, а не пикселем на краю фигуры.
    const cells = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="area-cells"]');
        return g ? g.querySelectorAll("rect").length : -1;
      })()
    `);
    ok("клетки под конусом подсвечены", cells > 0, String(cells));

    ok("область убирается", (await click(win, "Убрать область")) === true);
    await pause(400);
    ok("после уборки фигуры нет", (await js(win,
      `!document.querySelector('[data-testid="table-canvas"] svg polygon')`)) === true);
    ok("подсветка клеток тоже снята", (await js(win,
      `!document.querySelector('[data-testid="area-cells"]')`)) === true);

    /* --- 4б. Кольцо активного и значки состояний --- */
    // Очередь отвечает «когда», карта — «кто и в каком виде». До этого чей ход
    // и что на ком висит жило только в списках сбоку.
    const rings = await js(win,
      `document.querySelectorAll('[data-testid^="turn-ring-"]').length`);
    ok("фишка того, чей ход, обведена", rings === 1, String(rings));

    /* --- 5. Кровь под павшим --- */
    const blood = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-t3"]');
        return g ? g.querySelectorAll("circle[fill='#7a1f14']").length : 0;
      })()
    `);
    ok("под мёртвой фишкой кровь", blood > 0, String(blood));
    const aliveBlood = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-t2"]');
        return g ? g.querySelectorAll("circle[fill='#7a1f14']").length : -1;
      })()
    `);
    ok("под живой фишкой крови нет", aliveBlood === 0, String(aliveBlood));

    /* --- 6. Состояния мастера несут ключ общего словаря --- */
    // Выбор переключается, а фишку выше уже таскали — она сама выбрала этого
    // участника. Поэтому не «нажать», а «добиться выбранного».
    const selectWolf = async () => {
      for (let i = 0; i < 3; i += 1) {
        const has = await js(win, `
          [...document.querySelectorAll("button")].some(
            (x) => x.textContent.trim() === "+ Напуган")
        `);
        if (has) return true;
        await click(win, "Подробности: Волк");
        await pause(500);
      }
      return false;
    };
    ok("участник выбран", (await selectWolf()) === true);
    const applied = await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.textContent.trim() === "+ Напуган");
        if (!b) return "нет кнопки";
        b.click();
        return "ок";
      })()
    `);
    ok("состояние повешено", applied === "ок", String(applied));
    await pause(800);
    const stored = await js(win, `
      (function () {
        const j = JSON.parse(localStorage.getItem('rnr-battles'));
        const c = j.battles[0].state.order.find((c) => c.id === 'f1');
        const cond = (c.conditions || [])[0];
        return cond ? cond.key + "/" + cond.name : "нет";
      })()
    `);
    ok("у состояния есть ключ общего словаря",
      stored === "frightened/Напуган", String(stored));

    ok("«Ошеломлён» есть в быстром списке", (await js(win, `
      [...document.querySelectorAll("button")].some(
        (x) => x.textContent.trim() === "+ Ошеломлён")
    `)) === true);

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", String(e).slice(0, 160)));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
  }
  app.exit(failures === 0 ? 0 : 1);
});
