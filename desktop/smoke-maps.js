// Карты боя: сетка, фишки из трекера и состава группы, перетаскивание,
// размер существа, расстояние по правилам и сохранение между запусками.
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
const clickTextNow = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);
const clickAriaNow = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

/**
 * Правая колонка карты разложена по вкладкам, поэтому нужной кнопки может не
 * быть на экране прямо сейчас. Обходим вкладки, пока кнопка не найдётся: набор
 * так не зависит от того, какая вкладка открыта по умолчанию.
 */
async function openTab(win, label) {
  return js(win, `
    (function () {
      const t = [...document.querySelectorAll('[data-testid="map-panel-tabs"] [role="tab"]')]
        .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
      if (t) t.click();
      return !!t;
    })()
  `);
}

async function acrossTabs(win, attempt) {
  if (await attempt()) return true;
  const tabs = await js(win, `
    [...document.querySelectorAll('[data-testid="map-panel-tabs"] [role="tab"]')]
      .map((t) => t.innerText.trim())
  `);
  for (const name of tabs) {
    await openTab(win, name);
    await new Promise((r) => setTimeout(r, 250));
    if (await attempt()) return true;
  }
  return false;
}

/** Открывает вкладку, на которой лежит нужный элемент, и говорит, нашёлся ли он. */
async function ensure(win, selector) {
  return acrossTabs(win, () =>
    js(win, `!!document.querySelector(${JSON.stringify(selector)})`),
  );
}

const clickText = (win, label) => acrossTabs(win, () => clickTextNow(win, label));
const clickAria = (win, label) => acrossTabs(win, () => clickAriaNow(win, label));
const maps = (win) =>
  js(win, "JSON.parse(localStorage.getItem('rnr-maps') || 'null')");

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-maps');
      const mk = (id, ch) => ({
        id, playerName: 'Игрок', characterName: ch, ancestry: '', characterClass: '',
        level: 3, notes: ''
      });
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [mk('m1','Мираэль'), mk('m2','Ксандр')],
          encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
      const c = (cid, name, kind) => ({
        id: cid, baseName: name, name, kind, initiative: 10,
        hp: 6, hpMax: 6, conditions: [], dead: false
      });
      localStorage.setItem('rnr-battles', JSON.stringify({
        battles: [{
          id: 'b1', campaignId: 'c1', title: 'Бой в склепе',
          state: { id: 'enc-1', title: 'Бой в склепе', round: 1, turnIndex: 0,
                   createdAt: '2026-01-01T00:00:00.000Z',
                   order: [c('p1','Мираэль','player'), c('g1','Гоблин','creature'),
                           c('g2','Гоблин 2','creature')] },
          xpAward: 0, status: 'active',
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        currentId: 'b1'
      }));
    })();
    true;
  `;
}

/**
 * Тащит фишку мышью на заданное число клеток. События шлём по одному с паузой,
 * как это делает настоящая мышь: между ними React успевает перерисовать поле.
 */
async function dragToken(win, tokenId, cellsX, cellsY) {
  const prepared = await js(win, `
    (function () {
      const g = document.querySelector('[data-testid="token-${tokenId}"]');
      if (!g) return null;
      const box = g.getBoundingClientRect();
      const svg = g.closest("svg");
      const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      window.__drag = {
        el: g,
        cell: 48 * scale,
        x: box.left + box.width / 2,
        y: box.top + box.height / 2
      };
      return true;
    })()
  `);
  if (!prepared) return "нет фишки";

  const send = (type, dx, dy) => js(win, `
    (function () {
      const d = window.__drag;
      d.el.dispatchEvent(new PointerEvent(${JSON.stringify(type)}, {
        bubbles: true, cancelable: true, pointerId: 1, isPrimary: true,
        pointerType: "mouse",
        clientX: d.x + d.cell * ${dx}, clientY: d.y + d.cell * ${dy}
      }));
    })();
    true;
  `);

  await send("pointerdown", 0, 0);
  await new Promise((r) => setTimeout(r, 150));
  await send("pointermove", cellsX / 2, cellsY / 2);
  await new Promise((r) => setTimeout(r, 150));
  await send("pointermove", cellsX, cellsY);
  await new Promise((r) => setTimeout(r, 150));
  await send("pointerup", cellsX, cellsY);
  return "ok";
}

/**
 * Открытый этаж карты. Местность, стены, предметы и туман переехали на этажи,
 * поэтому в наборе читаем их отсюда, а не с карты целиком.
 */
function level(map) {
  return map && map.levels ? map.levels[map.level || 0] : map;
}

/** Нажатие по клетке поля. */
function clickCell(win, cx, cy) {
  return js(win, `
    (function () {
      const svg = document.querySelector('[data-testid="map-canvas"] svg');
      const rect = svg.getBoundingClientRect();
      const scale = rect.width / svg.viewBox.baseVal.width;
      const cell = 48 * scale;
      const o = {
        bubbles: true, cancelable: true, pointerId: 5, isPrimary: true,
        clientX: rect.left + cell * (${cx} + 0.5),
        clientY: rect.top + cell * (${cy} + 0.5)
      };
      svg.dispatchEvent(new PointerEvent("pointerdown", o));
      svg.dispatchEvent(new PointerEvent("pointerup", o));
      return true;
    })()
  `);
}

/**
 * Нажатие в заданную точку клетки. Нужно для стен: они стоят на границах,
 * и приложение выбирает ближайшую по месту нажатия внутри клетки.
 */
function clickCellAt(win, cx, cy, fx, fy) {
  return js(win, `
    (function () {
      const svg = document.querySelector('[data-testid="map-canvas"] svg');
      const rect = svg.getBoundingClientRect();
      const scale = rect.width / svg.viewBox.baseVal.width;
      const cell = 48 * scale;
      const o = {
        bubbles: true, cancelable: true, pointerId: 6, isPrimary: true,
        clientX: rect.left + cell * (${cx} + ${fx}),
        clientY: rect.top + cell * (${cy} + ${fy})
      };
      svg.dispatchEvent(new PointerEvent("pointerdown", o));
      svg.dispatchEvent(new PointerEvent("pointerup", o));
      return true;
    })()
  `);
}

/** Протяжка прямоугольника по клеткам — для инструмента здания. */
async function dragCells(win, x0, y0, x1, y1) {
  const send = (type, cx, cy, buttons) => js(win, `
    (function () {
      const svg = document.querySelector('[data-testid="map-canvas"] svg');
      const rect = svg.getBoundingClientRect();
      const scale = rect.width / svg.viewBox.baseVal.width;
      const cell = 48 * scale;
      svg.dispatchEvent(new PointerEvent(${JSON.stringify(type)}, {
        bubbles: true, cancelable: true, pointerId: 6, isPrimary: true,
        buttons: ${buttons},
        clientX: rect.left + cell * (${cx} + 0.5),
        clientY: rect.top + cell * (${cy} + 0.5)
      }));
      return true;
    })()
  `);
  await send("pointerdown", x0, y0, 1);
  await new Promise((r) => setTimeout(r, 120));
  await send("pointermove", x1, y1, 1);
  await new Promise((r) => setTimeout(r, 120));
  await send("pointerup", x1, y1, 0);
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, seed());
    await go(win, "/gm/maps");

    let body = await text(win);
    ok("раздел карт открылся", body.includes("Карты"), body.slice(0, 60));
    ok("пустое состояние объяснено", body.includes("Карт пока нет"));

    // 1. Создание карты.
    ok("карта создана", (await clickText(win, "Пустая карта")) === true);
    await new Promise((r) => setTimeout(r, 900));
    let saved = await maps(win);
    ok("карта записана", !!saved && saved.maps.length === 1);
    ok("карта привязана к кампании", saved.maps[0].campaignId === "c1");
    ok("поле по умолчанию 20×15",
      saved.maps[0].cols === 20 && saved.maps[0].rows === 15,
      `${saved.maps[0].cols}×${saved.maps[0].rows}`);

    const mapId = saved.maps[0].id;

    // 2. Фишки из текущего боя.
    ok("фишки из боя поставлены", (await clickText(win, "Из текущего боя")) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    let tokens = saved.maps[0].tokens;
    ok("три участника на карте", tokens.length === 3, String(tokens.length));
    const hero = tokens.find((t) => t.name === "Мираэль");
    ok("игрок помечен игроком", hero && hero.kind === "player", hero && hero.kind);
    const goblin = tokens.find((t) => t.name === "Гоблин");
    ok("существо помечено противником", goblin && goblin.kind === "foe");
    ok("фишка помнит участника боя", goblin && goblin.combatantId === "g1");

    // Чей ход — видно и на мастерской карте, а не только на боевом экране.
    const ring = await js(win,
      `document.querySelectorAll('[data-testid^="turn-ring-"]').length`);
    ok("фишка того, чей ход, обведена и здесь", ring === 1, String(ring));

    // Состояние с боевого экрана — значком на фишке.
    await js(win, `
      (function () {
        const j = JSON.parse(localStorage.getItem('rnr-battles'));
        j.battles[0].state.order[1].conditions = [{ name: 'Напуган', value: 2 }];
        localStorage.setItem('rnr-battles', JSON.stringify(j));
        window.dispatchEvent(new StorageEvent('storage', { key: 'rnr-battles' }));
      })(); true;
    `);
    await new Promise((r) => setTimeout(r, 900));
    const marks = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-marks-' +
          document.querySelector('[data-testid^="token-"]').dataset.testid.slice(6) + '"]');
        return document.querySelectorAll('[data-testid^="token-marks-"]').length;
      })()
    `);
    ok("состояние показано значком на фишке", marks >= 1, String(marks));

    // Повторное нажатие дублей не создаёт.
    await clickText(win, "Из текущего боя");
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    ok("дублей не появилось", saved.maps[0].tokens.length === 3,
      String(saved.maps[0].tokens.length));

    // 3. Перетаскивание фишки мышью.
    const before = saved.maps[0].tokens.find((t) => t.id === goblin.id);
    const dragged = await dragToken(win, goblin.id, 3, 2);
    ok("перетаскивание сработало", dragged === "ok", String(dragged));
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    const after = saved.maps[0].tokens.find((t) => t.id === goblin.id);
    ok("фишка сместилась на три клетки вправо",
      after.x === before.x + 3, `${before.x} → ${after.x}`);
    ok("и на две вниз", after.y === before.y + 2, `${before.y} → ${after.y}`);

    // 4. Выбор фишки: размер, вид, расстояние.
    await dragToken(win, goblin.id, 0, 0);
    await new Promise((r) => setTimeout(r, 700));
    body = await text(win);
    ok("панель фишки открылась", body.includes("Фишка"), body.slice(0, 60));
    ok("расстояние посчитано", /до «.+» \d+ фт/.test(body), body.slice(0, 200));

    ok("размер сменён на большой",
      (await clickAria(win, "Размер фишки: Большой")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    ok("размер записан",
      saved.maps[0].tokens.find((t) => t.id === goblin.id).size === "large");

    ok("фишка помечена павшей",
      (await clickAria(win, "Пометить павшей: Гоблин")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    ok("пометка записана",
      saved.maps[0].tokens.find((t) => t.id === goblin.id).dead === true);

    // 5. Сжатие поля подтягивает фишки внутрь.
    await ensure(win, 'input[aria-label="Ширина поля"]');
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Ширина поля"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, "5");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    ok("поле сжалось", saved.maps[0].cols === 5, String(saved.maps[0].cols));
    ok("фишки остались на поле",
      saved.maps[0].tokens.every((t) => t.x < 5 && t.y < saved.maps[0].rows),
      JSON.stringify(saved.maps[0].tokens.map((t) => [t.x, t.y])));

    // 6. Карта переживает перезагрузку экрана.
    await go(win, "/gm");
    await go(win, "/gm/maps");
    body = await text(win);
    ok("карта открылась заново", !body.includes("Карт пока нет"));
    saved = await maps(win);
    ok("фишки на месте", saved.maps[0].tokens.length === 3,
      String(saved.maps[0].tokens.length));
    ok("та же карта открыта", saved.currentId === mapId);

    // 7. Состав группы ставится отдельной кнопкой.
    ok("группа поставлена", (await clickText(win, "Состав группы")) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    ok("добавились двое из группы", saved.maps[0].tokens.length === 5,
      String(saved.maps[0].tokens.length));
    // Фишки встают у середины карты, а не в нижнем ряду: нижний ряд почти
    // всегда за краем видимой области, и мастер, нажав кнопку, не видел
    // ничего. Проверяем, что новые фишки — в средней трети поля.
    {
      const m = saved.maps[0];
      const cx = Math.floor(m.cols / 2);
      const cy = Math.floor(m.rows / 2);
      const fresh = m.tokens.slice(-2);
      const near = fresh.every(
        (t) => Math.max(Math.abs(t.x - cx), Math.abs(t.y - cy)) <= 2,
      );
      ok("группа встала у середины", near,
        fresh.map((t) => `${t.x},${t.y}`).join(" ") + ` при центре ${cx},${cy}`);
    }

    ok("все фишки убраны", (await clickAria(win, "Убрать все фишки")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    ok("карта пуста", saved.maps[0].tokens.length === 0);

    /* --- 8. Заготовки местности под сценарии --- */
    // Ряд заготовок раскрыт, только пока карт нет: дальше он свёрнут за
    // кнопку, чтобы не занимать высоту над каждой картой.
    const openPresets = async () => {
      await win.webContents.executeJavaScript(`
        (function () {
          if (document.querySelector('[data-testid="map-presets"]')) return true;
          const b = [...document.querySelectorAll("button")].find(
            (x) => x.textContent.trim().startsWith("Новая карта по заготовке"));
          if (b) b.click();
          return !!b;
        })()
      `);
      await new Promise((r) => setTimeout(r, 500));
    };
    await openPresets();
    ok("заготовки раскрываются кнопкой",
      (await win.webContents.executeJavaScript(
        `!!document.querySelector('[data-testid="map-presets"]')`)) === true);

    body = await text(win);
    ok("заготовки предложены", body.includes("Подземелье") && body.includes("Переправа"));

    ok("карта по заготовке создана",
      (await clickAria(win, "Создать карту: Подземелье")) === true);
    await new Promise((r) => setTimeout(r, 1000));
    saved = await maps(win);
    const dungeon = saved.maps.find((m) => m.name === "Подземелье");
    ok("подземелье появилось", !!dungeon);
    ok("стены по краю стоят",
      dungeon && level(dungeon).terrain["0,0"] === "wall", dungeon && level(dungeon).terrain["0,0"]);
    // Перегородки внутри подземелья — кладка на границе клеток, а не полоса
    // «скалы» в полтора метра шириной. Скала по краю осталась клеткой: она и
    // есть камень, в котором вырублен зал.
    ok("дверь в перегородке есть",
      dungeon && Object.values(level(dungeon).walls).includes("door"),
      dungeon && Object.values(level(dungeon).walls).join(",").slice(0, 60));

    await openPresets();
    ok("лес создан", (await clickAria(win, "Создать карту: Лес")) === true);
    await new Promise((r) => setTimeout(r, 1000));
    saved = await maps(win);
    const forest = saved.maps.find((m) => m.name === "Лес");
    ok("фон леса — трава", forest && level(forest).baseTerrain === "grass",
      forest && level(forest).baseTerrain);
    ok("в лесу есть ручей",
      forest && Object.values(level(forest).terrain).includes("water"));

    /* --- 9. Кисть местности --- */
    ok("кисть «Лава» выбрана", (await clickAria(win, "Кисть: Лава")) === true);
    await new Promise((r) => setTimeout(r, 500));
    const paintedCell = await js(win, `
      (function () {
        const svg = document.querySelector('[data-testid="map-canvas"] svg');
        const rect = svg.getBoundingClientRect();
        const scale = rect.width / svg.viewBox.baseVal.width;
        const cell = 48 * scale;
        const x = rect.left + cell * 3.5;
        const y = rect.top + cell * 2.5;
        svg.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true, cancelable: true, pointerId: 3, clientX: x, clientY: y
        }));
        return "3,2";
      })()
    `);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    const painted = saved.maps.find((m) => m.id === saved.currentId);
    ok("клетка закрашена лавой",
      level(painted).terrain[paintedCell] === "lava", level(painted).terrain[paintedCell]);

    await ensure(win, 'select[aria-label="Общий фон карты"]');
    ok("фон карты сменён", (await js(win, `
      (function () {
        const el = document.querySelector('select[aria-label="Общий фон карты"]');
        if (!el) return false;
        el.value = "snow";
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      })()
    `)) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    ok("фон записан",
      level(saved.maps.find((m) => m.id === saved.currentId)).baseTerrain === "snow");

    /* --- 10. Значок, цвет и хиты противника --- */
    await js(win, `
      (function () {
        const btn = [...document.querySelectorAll("button")]
          .find((b) => b.innerText.trim() === "Фишки" && b.getAttribute("aria-label"));
        if (btn) btn.click();
      })();
      true;
    `);
    await ensure(win, 'input[aria-label="Название фишки"]');
    ok("своя фишка добавлена", (await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Название фишки"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, "Огр");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        return true;
      })()
    `)) === true);
    await new Promise((r) => setTimeout(r, 400));
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Название фишки"]');
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    const ogre = saved.maps
      .find((m) => m.id === saved.currentId)
      .tokens.find((t) => t.name === "Огр");
    ok("фишка «Огр» на карте", !!ogre);

    await dragToken(win, ogre.id, 0, 0);
    await new Promise((r) => setTimeout(r, 700));
    body = await text(win);
    // Рубрики выводятся заглавными через CSS, а innerText это учитывает.
    ok("панель фишки открыта", body.toLowerCase().includes("значок"),
      body.slice(0, 60));

    ok("значок «Орк» выбран", (await clickAria(win, "Значок: Орк")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    ok("значок записан",
      saved.maps.find((m) => m.id === saved.currentId)
        .tokens.find((t) => t.id === ogre.id).icon === "orc");

    // Хиты задаются с клавиатуры, дальше ими управляют кнопками.
    await ensure(win, 'input[aria-label="Задать хиты фишки"]');
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Задать хиты фишки"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, "20");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    let token = saved.maps.find((m) => m.id === saved.currentId)
      .tokens.find((t) => t.id === ogre.id);
    ok("хиты заданы", token.hp === 20 && token.hpMax === 20,
      `${token.hp}/${token.hpMax}`);

    ok("урон нанесён", (await clickAria(win, "Урон 10: Огр")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    token = saved.maps.find((m) => m.id === saved.currentId)
      .tokens.find((t) => t.id === ogre.id);
    ok("хиты снялись", token.hp === 10, String(token.hp));

    await clickAria(win, "Урон 10: Огр");
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    token = saved.maps.find((m) => m.id === saved.currentId)
      .tokens.find((t) => t.id === ogre.id);
    ok("на нуле фишка помечена павшей", token.hp === 0 && token.dead === true,
      `${token.hp}/${token.dead}`);

    ok("лечение вернуло в строй", (await clickAria(win, "Вылечить 5: Огр")) === true);
    await new Promise((r) => setTimeout(r, 800));
    saved = await maps(win);
    token = saved.maps.find((m) => m.id === saved.currentId)
      .tokens.find((t) => t.id === ogre.id);
    ok("хиты вернулись", token.hp === 5 && token.dead === false,
      `${token.hp}/${token.dead}`);

    /* --- 11. Своя картинка на фишке --- */
    await ensure(win, 'input[aria-label="Файл картинки для фишки"]');
    const avatarSet = await js(win, `
      (async function () {
        const canvas = document.createElement("canvas");
        canvas.width = 40; canvas.height = 20;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#4477aa"; ctx.fillRect(0, 0, 40, 20);
        const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
        const file = new File([blob], "avatar.png", { type: "image/png" });
        const input = document.querySelector('input[aria-label="Файл картинки для фишки"]');
        const list = new DataTransfer();
        list.items.add(file);
        input.files = list.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      })()
    `);
    ok("картинка отправлена", avatarSet === true);
    await new Promise((r) => setTimeout(r, 1500));
    saved = await maps(win);
    token = saved.maps.find((m) => m.id === saved.currentId)
      .tokens.find((t) => t.id === ogre.id);
    ok("картинка сохранена на фишке",
      typeof token.avatar === "string" && token.avatar.startsWith("data:image/"),
      String(token.avatar).slice(0, 30));
    ok("картинка ужата до килобайтов",
      token.avatar.length < 60 * 1024, String(token.avatar.length));

    await go(win, "/gm/maps");
    const drawn = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-${ogre.id}"]');
        return g ? !!g.querySelector("image") : false;
      })()
    `);
    ok("картинка рисуется на поле", drawn === true);

    /* --- 12. Здание, двери и окна --- */
    await openPresets();
    ok("таверна есть среди заготовок",
      (await clickAria(win, "Создать карту: Таверна")) === true);
    await new Promise((r) => setTimeout(r, 1000));
    saved = await maps(win);
    const tavern = saved.maps.find((m) => m.name === "Таверна");
    ok("таверна создана", !!tavern);
    const tavernKinds = new Set(Object.values(level(tavern).terrain));
    const tavernWalls = new Set(Object.values(level(tavern).walls));
    ok("у таверны стены по границам, с дверью и окнами",
      tavernWalls.has("wall") && tavernWalls.has("door") && tavernWalls.has("window"),
      [...tavernWalls].join(","));
    ok("в таверне дощатый пол и двор",
      tavernKinds.has("plank") && tavernKinds.has("grass"),
      [...tavernKinds].join(","));
    ok("в таверне есть стойка и столы",
      level(tavern).props.some((p) => p.kind === "bar") &&
        level(tavern).props.some((p) => p.kind === "chair"),
      level(tavern).props.map((p) => p.kind).join(","));

    // Дальше — здание, двери и туман. Рисуем их на пустой карте: заготовка
    // «Таверна» теперь каждый раз встаёт по-новому, и её случайные стены
    // перекрывали бы линии видимости, которые здесь проверяются.
    ok("пустая карта создана",
      (await clickText(win, "Пустая карта")) === true);
    await new Promise((r) => setTimeout(r, 1000));

    // Здание ставится протяжкой прямоугольника.
    ok("режим здания включён",
      (await clickAria(win, "Режим: поставить здание")) === true);
    await new Promise((r) => setTimeout(r, 400));
    await dragCells(win, 2, 2, 7, 6);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    let map = saved.maps.find((m) => m.id === saved.currentId);
    // Стены здания стоят на границах клеток и места не занимают: угловая
    // клетка комнаты — это пол, а стена записана ребром «2,2,h».
    ok("стены здания встали", level(map).walls["2,2,h"] === "wall", String(level(map).walls["2,2,h"]));
    ok("стены и по левой границе", level(map).walls["2,2,v"] === "wall", String(level(map).walls["2,2,v"]));
    // Пол совпадает с фоном карты, поэтому в разреженном хранении его нет.
    ok("внутри пол", level(map).terrain["4,4"] === undefined && level(map).baseTerrain === "floor",
      String(level(map).terrain["4,4"]));
    ok("угол комнаты тоже проходим", level(map).terrain["2,2"] === undefined,
      String(level(map).terrain["2,2"]));
    // Дверь ставится посередине нижней стены: (2+7)/2 = 4 по X, нижнее ребро 7.
    const doorKey = "4,7,h";
    ok("дверь в здании есть", level(map).walls[doorKey] === "door", String(level(map).walls[doorKey]));

    // Дверь открывается нажатием в режиме фишек: целимся в нижний край
    // клетки над дверью.
    ok("режим фишек включён",
      (await clickAria(win, "Режим: двигать фишки и открывать двери")) === true);
    await new Promise((r) => setTimeout(r, 400));
    await clickCellAt(win, 4, 6, 0.5, 0.95);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("дверь открылась", level(map).walls[doorKey] === "doorOpen", String(level(map).walls[doorKey]));
    await clickCellAt(win, 4, 6, 0.5, 0.95);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("и закрывается обратно", level(map).walls[doorKey] === "door", String(level(map).walls[doorKey]));

    // Формы, кроме прямоугольника: у буквы Г вырезан дальний угол, и стены
    // обходят вырез изнутри поля, а не только по краю.
    ok("режим здания включён снова",
      (await clickAria(win, "Режим: поставить здание")) === true);
    await new Promise((r) => setTimeout(r, 400));
    ok("форма «Буквой Г» выбрана",
      (await clickAria(win, "Форма здания: Буквой Г")) === true);
    await new Promise((r) => setTimeout(r, 300));
    await dragCells(win, 10, 2, 17, 9);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("у буквы Г стена по вырезу идёт вбок",
      level(map).walls["14,6,v"] === "wall", String(level(map).walls["14,6,v"]));
    ok("и поперёк",
      level(map).walls["14,6,h"] === "wall", String(level(map).walls["14,6,h"]));
    ok("дверь у буквы Г на нижнем крыле",
      level(map).walls["11,10,h"] === "door", String(level(map).walls["11,10,h"]));

    /* --- 13. Туман войны --- */
    ok("вся карта скрыта", (await clickAria(win, "Накрыть туманом всю карту")) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("туман записан", level(map).fog.length === map.cols * map.rows,
      String(level(map).fog.length));
    ok("под туманом вся карта", !level(map).fog.includes("0"));
    const fogDrawn = await js(win, `
      !!document.querySelector('[data-testid="fog-3-3"]')
    `);
    ok("туман нарисован на поле", fogDrawn === true);

    // Осмотр изнутри здания: комната открывается, за стенами темно.
    ok("режим осмотра включён",
      (await clickAria(win, "Режим: осмотреть отсюда")) === true);
    await new Promise((r) => setTimeout(r, 400));
    await clickCell(win, 4, 4);
    await new Promise((r) => setTimeout(r, 1000));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    const hiddenAt = (x, y) => level(map).fog.charAt(y * map.cols + x) === "1";
    ok("комната открылась", hiddenAt(4, 4) === false);
    ok("стену комнаты видно", hiddenAt(2, 2) === false);
    // Дверь стоит на нижней границе комнаты: за ней — клетка ниже.
    ok("за закрытой дверью темно", hiddenAt(4, 8) === true, "4,8");

    // Открыли дверь — свет прошёл дальше.
    await clickAria(win, "Режим: двигать фишки и открывать двери");
    await new Promise((r) => setTimeout(r, 400));
    await clickCellAt(win, 4, 6, 0.5, 0.95);
    await new Promise((r) => setTimeout(r, 800));
    await clickAria(win, "Режим: осмотреть отсюда");
    await new Promise((r) => setTimeout(r, 400));
    await clickCell(win, 4, 4);
    await new Promise((r) => setTimeout(r, 1000));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("через открытую дверь стало видно",
      level(map).fog.charAt(8 * map.cols + 4) === "0");

    // Кисть тумана точечно.
    ok("режим тумана включён", (await clickAria(win, "Режим: накрыть туманом")) === true);
    await new Promise((r) => setTimeout(r, 400));
    await clickCell(win, 4, 4);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("клетка снова скрыта", level(map).fog.charAt(4 * map.cols + 4) === "1");

    ok("туман снят целиком",
      (await clickAria(win, "Снять туман со всей карты")) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    ok("тумана нет",
      level(saved.maps.find((m) => m.id === saved.currentId)).fog === "");

    /* --- 14. Подложка карты --- */
    await ensure(win, 'input[aria-label="Файл подложки карты"]');
    const bgSet = await js(win, `
      (async function () {
        const canvas = document.createElement("canvas");
        canvas.width = 300; canvas.height = 200;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#775533"; ctx.fillRect(0, 0, 300, 200);
        const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
        const file = new File([blob], "map.png", { type: "image/png" });
        const input = document.querySelector('input[aria-label="Файл подложки карты"]');
        const list = new DataTransfer();
        list.items.add(file);
        input.files = list.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      })()
    `);
    ok("подложка отправлена", bgSet === true);
    await new Promise((r) => setTimeout(r, 1600));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("подложка сохранена",
      !!map.background && map.background.url.startsWith("data:image/"),
      String(map.background && map.background.url).slice(0, 30));
    ok("подложка ужата", map.background.url.length < 400 * 1024,
      String(map.background.url.length));

    await ensure(win, 'input[aria-label="Масштаб подложки"]');
    ok("масштаб подложки меняется", (await js(win, `
      (function () {
        const el = document.querySelector('input[aria-label="Масштаб подложки"]');
        if (!el) return false;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(el, "1.5");
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.dispatchEvent(new Event("input", { bubbles: true }));
        return true;
      })()
    `)) === true);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("масштаб записан", map.background.scale === 1.5, String(map.background.scale));

    await go(win, "/gm/maps");
    const bgDrawn = await js(win, `
      (function () {
        const svg = document.querySelector('[data-testid="map-canvas"] svg');
        return !!svg && !!svg.querySelector("image");
      })()
    `);
    ok("подложка рисуется под сеткой", bgDrawn === true);

    /* --- 15. Портреты фишек --- */
    // Фишка с портретом из набора рисуется картинкой, а не буквой; ключ
    // короткий, поэтому он же уезжает на другие устройства и игрокам.
    const seeded = await js(win, `
      (function () {
        try {
          localStorage.setItem('rnr-maps', JSON.stringify({
            maps: [{
              id: 'art-map', campaignId: 'c1', name: 'Портреты', cols: 8, rows: 6, cellFeet: 5,
              levels: [{ name: 'Этаж 1', terrain: {}, baseTerrain: 'grass', walls: {}, props: [], fog: '' }],
              level: 0, background: null,
              tokens: [{
                id: 'art1', name: 'Гоблин-воин', kind: 'foe', size: 'medium',
                x: 1, y: 1, art: 'goblin-warrior'
              }],
              createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
            }],
            currentId: 'art-map'
          }));
          return 'ok';
        } catch (e) { return 'ошибка: ' + e.message; }
      })()
    `);
    ok("карта с портретом положена в хранилище", seeded === "ok", String(seeded));

    await go(win, "/gm/maps");
    const portrait = await js(win, `
      (function () {
        const g = document.querySelector('[data-testid="token-art1"]');
        const image = g ? g.querySelector("image") : null;
        return image ? image.getAttribute("href") : null;
      })()
    `);
    ok("портрет из набора рисуется на фишке",
      typeof portrait === "string" && portrait.includes("tokens/goblin-warrior"),
      String(portrait));

    const file = await js(win, `
      fetch('/tokens/goblin-warrior.webp').then(r => r.ok ? r.blob() : null)
        .then(b => b ? b.size : 0).catch(() => -1)
    `);
    ok("файл портрета лежит в сборке", Number(file) > 1000, String(file));

    /* --- 16. Дом по частям --- */
    // Дом по частям: вторая часть вплотную к первой срастается с ней.
    ok("пустая карта создана", (await clickText(win, "Пустая карта")) === true);
    await new Promise((r) => setTimeout(r, 900));
    ok("режим здания включён в третий раз",
      (await clickAria(win, "Режим: поставить здание")) === true);
    await new Promise((r) => setTimeout(r, 400));
    ok("форма «Прямоугольник» выбрана",
      (await clickAria(win, "Форма здания: Прямоугольник")) === true);
    await new Promise((r) => setTimeout(r, 300));
    await dragCells(win, 2, 2, 5, 7);
    await new Promise((r) => setTimeout(r, 800));
    await dragCells(win, 6, 2, 9, 7);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    map = saved.maps.find((m) => m.id === saved.currentId);
    ok("в общей стене прорублен проём",
      level(map).walls["6,4,v"] === "door", String(level(map).walls["6,4,v"]));
    ok("общая стена осталась стеной по краям",
      level(map).walls["6,2,v"] === "wall", String(level(map).walls["6,2,v"]));
    const outerDoors = Object.entries(level(map).walls)
      .filter(([key, kind]) => kind === "door" && key.endsWith(",h"));
    ok("крыльцо на весь дом одно", outerDoors.length === 1,
      outerDoors.map(([k]) => k).join(" "));


    await js(win, `localStorage.removeItem('rnr-maps'); true;`);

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
