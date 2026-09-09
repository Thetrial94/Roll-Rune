// Экран карт: полоса инструментов и вкладки вместо длинного столбца, выбор
// противника из бестиария, меню правой кнопки и работа с областью.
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

const js = (win, code) => win.webContents.executeJavaScript(code);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(1500);
}

const maps = (win) =>
  js(win, "JSON.parse(localStorage.getItem('rnr-maps') || 'null')");

/** Открытый этаж: местность, стены и туман лежат на этажах. */
function level(map) {
  return map && map.levels ? map.levels[map.level || 0] : map;
}

function current(saved) {
  return saved.maps.find((m) => m.id === saved.currentId);
}

const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

const clickStarts = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim().startsWith(${JSON.stringify(label)}));
    if (b) b.click();
    return !!b;
  })()
`);

const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

/** Правая кнопка по клетке поля. */
function rightClickCell(win, cx, cy) {
  return js(win, `
    (function () {
      const svg = document.querySelector('[data-testid="map-canvas"] svg');
      const rect = svg.getBoundingClientRect();
      const scale = rect.width / svg.viewBox.baseVal.width;
      const cell = 48 * scale;
      const x = rect.left + cell * (${cx} + 0.5);
      const y = rect.top + cell * (${cy} + 0.5);
      svg.dispatchEvent(new MouseEvent("contextmenu", {
        bubbles: true, cancelable: true, button: 2, clientX: x, clientY: y
      }));
      return true;
    })()
  `);
}

/** Протяжка рамки левой кнопкой. */
async function dragCells(win, x0, y0, x1, y1) {
  const send = (type, cx, cy, buttons) => js(win, `
    (function () {
      const svg = document.querySelector('[data-testid="map-canvas"] svg');
      const rect = svg.getBoundingClientRect();
      const scale = rect.width / svg.viewBox.baseVal.width;
      const cell = 48 * scale;
      svg.dispatchEvent(new PointerEvent(${JSON.stringify(type)}, {
        bubbles: true, cancelable: true, pointerId: 7, isPrimary: true,
        button: 0, buttons: ${buttons},
        clientX: rect.left + cell * (${cx} + 0.5),
        clientY: rect.top + cell * (${cy} + 0.5)
      }));
      return true;
    })()
  `);
  await send("pointerdown", x0, y0, 1);
  await pause(120);
  await send("pointermove", x1, y1, 1);
  await pause(120);
  await send("pointerup", x1, y1, 0);
  await pause(500);
}

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-maps');
      localStorage.removeItem('rnr-battles');
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [], encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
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

    await go(win, "/gm/maps");
    await js(win, seed());
    await go(win, "/gm/maps");
    await clickText(win, "Пустая карта");
    await pause(900);

    // --- Раскладка: всё в один экран, крутить нечего ---
    const layout = await js(win, `
      (function () {
        return {
          toolbar: !!document.querySelector('[data-testid="map-toolbar"]'),
          tabs: document.querySelectorAll('[data-testid="map-panel-tabs"] [role="tab"]').length,
          overflow: document.documentElement.scrollHeight - window.innerHeight,
          canvasScrolls: (function () {
            const c = document.querySelector('[data-testid="map-canvas"]');
            if (!c) return false;
            const s = getComputedStyle(c);
            return s.overflow === "auto" || s.overflowY === "auto";
          })()
        };
      })()
    `);
    ok("полоса инструментов над полем", layout.toolbar);
    ok("справа четыре вкладки", layout.tabs === 4, String(layout.tabs));
    ok("страница не длиннее окна", layout.overflow <= 1, `лишних ${layout.overflow}px`);
    ok("поле прокручивается внутри себя", layout.canvasScrolls);

    // --- Противник из бестиария ---
    await clickText(win, "Фишки");
    await pause(300);
    const picker = await js(win, `!!document.querySelector('[data-testid="foe-picker"]')`);
    ok("есть выбор существа из бестиария", picker);
    await js(win, `
      (function () {
        const i = document.querySelector('[data-testid="foe-picker"] input');
        const set = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, "value").set;
        set.call(i, "гоблин");
        i.dispatchEvent(new Event("input", { bubbles: true }));
        return true;
      })()
    `);
    await pause(500);
    const found = await js(win, `
      document.querySelectorAll('[data-testid="foe-picker"] button').length
    `);
    ok("поиск нашёл гоблинов", found > 0, `кнопок ${found}`);
    await js(win, `
      (function () {
        document.querySelector('[data-testid="foe-picker"] button').click();
        return true;
      })()
    `);
    await pause(700);
    let saved = await maps(win);
    let map = current(saved);
    ok("фишка встала на карту", map.tokens.length === 1, `фишек ${map.tokens.length}`);
    ok("у фишки есть хиты из бестиария",
      typeof map.tokens[0].hpMax === "number" && map.tokens[0].hpMax > 0,
      String(map.tokens[0].hpMax));

    // --- Меню правой кнопки: ставит противника в выбранную клетку ---
    await rightClickCell(win, 7, 5);
    await pause(400);
    const menuOpen = await js(win, `!!document.querySelector('[data-testid="map-menu"]')`);
    ok("правая кнопка открывает меню", menuOpen);
    const header = await js(win, `
      document.querySelector('[data-testid="map-menu"]').innerText
    `);
    ok("в шапке меню видна клетка", header.includes("8:6"), header.split("\\n")[1] || "");

    await clickText(win, "Поставить сюда противника");
    await pause(400);
    const closed = await js(win, `!document.querySelector('[data-testid="map-menu"]')`);
    ok("меню закрылось после выбора", closed);
    await js(win, `
      (function () {
        document.querySelector('[data-testid="foe-picker"] button').click();
        return true;
      })()
    `);
    await pause(700);
    saved = await maps(win);
    map = current(saved);
    const placed = map.tokens.find((t) => t.x === 7 && t.y === 5);
    ok("противник встал именно в выбранную клетку", !!placed,
      map.tokens.map((t) => `${t.name} ${t.x}:${t.y}`).join(", "));

    // --- Предмет из меню ---
    await rightClickCell(win, 2, 2);
    await pause(400);
    await clickStarts(win, "Поставить:");
    await pause(500);
    saved = await maps(win);
    map = current(saved);
    const props = level(map).props || [];
    ok("предмет поставлен из меню",
      props.some((p) => p.x === 2 && p.y === 2), JSON.stringify(props));

    await rightClickCell(win, 2, 2);
    await pause(400);
    const removeShown = await js(win, `
      document.querySelector('[data-testid="map-menu"]').innerText.includes("Убрать предмет")
    `);
    ok("по занятой клетке меню предлагает убрать", removeShown);
    await clickText(win, "Убрать предмет");
    await pause(500);
    saved = await maps(win);
    map = current(saved);
    ok("предмет убран из меню", (level(map).props || []).length === 0);

    // --- Область: заливка ---
    await rightClickCell(win, 1, 1);
    await pause(400);
    await clickStarts(win, "Залить:");
    await pause(400);
    const banner = await js(win, `
      (function () {
        const b = document.querySelector('[data-testid="area-banner"]');
        return b ? b.innerText : "";
      })()
    `);
    ok("появилась полоса ожидания рамки", banner.includes("рамку"), banner);
    await dragCells(win, 3, 3, 6, 6);
    await pause(600);
    saved = await maps(win);
    map = current(saved);
    const painted = Object.keys(level(map).terrain || {}).length;
    ok("область залита одним движением", painted >= 16, `клеток ${painted}`);
    const gone = await js(win, `!document.querySelector('[data-testid="area-banner"]')`);
    ok("полоса ожидания ушла после применения", gone);

    // --- Область: стены по контуру ---
    await rightClickCell(win, 1, 1);
    await pause(400);
    await clickStarts(win, "Обвести:");
    await pause(400);
    await dragCells(win, 3, 3, 5, 5);
    await pause(600);
    saved = await maps(win);
    map = current(saved);
    const walls = Object.keys(level(map).walls || {}).length;
    ok("стены встали по контуру области", walls === 12, `рёбер ${walls}`);

    // --- Escape снимает начатую область ---
    await rightClickCell(win, 1, 1);
    await pause(400);
    await clickText(win, "Скрыть туманом");
    await pause(300);
    await js(win, `
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      true;
    `);
    await pause(400);
    const cancelled = await js(win, `!document.querySelector('[data-testid="area-banner"]')`);
    ok("Escape снимает начатую область", cancelled);

    // --- Меню по фишке ---
    await rightClickCell(win, 7, 5);
    await pause(400);
    const tokenMenu = await js(win, `
      (function () {
        const m = document.querySelector('[data-testid="map-menu"]');
        return m ? m.innerText : "";
      })()
    `);
    ok("по фишке меню предлагает убрать её", tokenMenu.includes("Убрать с карты"), tokenMenu.split("\\n")[0]);
    await clickText(win, "Убрать с карты");
    await pause(500);
    saved = await maps(win);
    map = current(saved);
    ok("фишка убрана через меню",
      !map.tokens.some((t) => t.x === 7 && t.y === 5),
      map.tokens.map((t) => `${t.name} ${t.x}:${t.y}`).join(", "));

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
