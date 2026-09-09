// Раздатка игрокам: карта уходит в PNG. Проверяем и файл на диске, и то,
// что в игроцкой картинке нет фишек под туманом.
require("./main.js");

const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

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
const clickAriaNow = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

/**
 * Правая колонка карты разложена по вкладкам: панель выгрузки лежит на «Столе»,
 * а по умолчанию открыты «Кисти». Набор сам открывает нужную вкладку, чтобы не
 * зависеть от того, какая из них первая.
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

const clickAria = async (win, label) => {
  if (await clickAriaNow(win, label)) return true;
  await openTab(win, "Стол");
  await new Promise((r) => setTimeout(r, 250));
  return clickAriaNow(win, label);
};

/**
 * Перехватываем сохранение: вместо настоящей загрузки забираем data:URL.
 * Так проверяются и содержимое картинки, и имя файла, без диалогов.
 */
const catchDownloads = (win) => js(win, `
  (function () {
    window.__downloads = [];
    const original = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.download) {
        window.__downloads.push({ name: this.download, href: this.href });
        return;
      }
      return original.call(this);
    };
    return true;
  })()
`);

const downloads = (win) => js(win, `
  window.__downloads.map((d) => ({ name: d.name, size: d.href.length,
    head: d.href.slice(0, 22) }))
`);

/** Считает непрозрачные пиксели заданного цвета — так видно фишку и туман. */
/**
 * Разбор картинки. Кроме общего счёта считаем цвет ровно в той клетке, где
 * стоит фишка: у местности теперь нарисованные текстуры, и бурых точек по всей
 * карте хватает — общий счёт по ним больше ничего не доказывает.
 */
const analyze = (win, index, cell) => js(win, `
  (async function () {
    const url = window.__downloads[${index}].href;
    const image = new Image();
    await new Promise((resolve) => { image.onload = resolve; image.src = url; });
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let dark = 0;
    let foe = 0;
    let hero = 0;
    // Круги фишек кладутся с прозрачностью, а под туманом ещё и темнеют,
    // поэтому ищем не точный цвет, а оттенок: у противника красный с ровными
    // зелёным и синим, у игрока — коричневый, где зелёного заметно больше.
    const box = ${JSON.stringify(cell || null)};
    const scale = image.width / (6 * 48);
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const i = (y * image.width + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r < 30 && g < 30 && b < 30) dark++;
        if (box) {
          const cx = x / (48 * scale);
          const cy = y / (48 * scale);
          if (cx < box.x || cx >= box.x + 1 || cy < box.y || cy >= box.y + 1) continue;
        }
        if (r - g > 25 && r - b > 25) {
          if (g - b > 20) hero++;
          else foe++;
        }
      }
    }
    return { width: image.width, height: image.height, dark, foe, hero };
  })()
`);

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-maps');
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [], encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
      const now = '2026-01-01T00:00:00.000Z';
      // Поле 6×5: гоблин в засаде под туманом, игрок на виду.
      localStorage.setItem('rnr-maps', JSON.stringify({
        maps: [{
          id: 'm1', campaignId: 'c1', name: 'Склеп', cols: 6, rows: 5,
          cellFeet: 5, baseTerrain: 'floor', terrain: { '0:0': 'wall' },
          fog: '000000' + '000000' + '000011' + '000011' + '000000',
          background: null,
          tokens: [
            { id: 't1', name: 'Гоблин', kind: 'foe', size: 'medium', x: 4, y: 2,
              combatantId: null, hp: 6, hpMax: 6 },
            { id: 't2', name: 'Мираэль', kind: 'player', size: 'medium', x: 1, y: 1,
              combatantId: null }
          ],
          createdAt: now, updatedAt: now
        }],
        currentId: 'm1'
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
    await go(win, "/gm/maps");
    await openTab(win, "Стол");
    await new Promise((r) => setTimeout(r, 400));

    let body = await text(win);
    ok("карта открыта", body.includes("Склеп"), body.slice(0, 60));
    ok("панель выгрузки на месте",
      (await js(win, `!!document.querySelector('[data-testid="export-panel"]')`)) === true);
    ok("подсказка считает скрытые фишки",
      body.includes("не попадут фишки под туманом: 1"), body.slice(0, 200));

    await catchDownloads(win);

    /* --- 1. Раздатка игрокам --- */
    ok("кнопка раздатки нажата",
      (await clickAria(win, "Скачать карту для игроков")) === true);
    await new Promise((r) => setTimeout(r, 1200));
    let list = await downloads(win);
    ok("файл сохранён", list.length === 1, JSON.stringify(list));
    ok("имя файла по карте", list[0].name === "sklep-players.png", list[0].name);
    ok("это PNG", list[0].head.startsWith("data:image/png"), list[0].head);
    ok("картинка не пустая", list[0].size > 2000, String(list[0].size));

    // Смотрим ровно клетку гоблина: он в засаде на 4,2.
    const players = await analyze(win, 0, { x: 4, y: 2 });
    ok("размер картинки по полю",
      players.width === 6 * 48 * 2 && players.height === (5 * 48 + 30) * 2,
      `${players.width}×${players.height}`);
    ok("туман закрашен наглухо", players.dark > 1000, String(players.dark));
    // Не «ровно ноль»: даже в одной клетке нарисованный камень даёт бурые
    // точки. Фишка же закрашивает почти всю клетку, то есть тысячи точек.
    ok("фишки под туманом в раздатке нет", players.foe < 400, String(players.foe));
    const heroCell = await analyze(win, 0, { x: 1, y: 1 });
    ok("фишка на виду в раздатку попала", heroCell.hero > 500, String(heroCell.hero));

    /* --- 2. Снимок для себя --- */
    ok("кнопка снимка нажата",
      (await clickAria(win, "Скачать карту для себя")) === true);
    await new Promise((r) => setTimeout(r, 1200));
    list = await downloads(win);
    ok("второй файл сохранён", list.length === 2, JSON.stringify(list.map((d) => d.name)));
    ok("имя снимка отличается", list[1].name === "sklep-gm.png", list[1].name);

    const gm = await analyze(win, 1, { x: 4, y: 2 });
    ok("мастеру фишка под туманом видна", gm.foe > 500, String(gm.foe));
    ok("у мастера туман просвечивает", gm.dark < players.dark,
      `${gm.dark} против ${players.dark}`);

    /* --- 3. Настоящее сохранение на диск --- */
    await js(win, `
      (function () {
        window.__downloads = [];
        delete HTMLAnchorElement.prototype.click;
        return true;
      })()
    `);
    const dir = app.getPath("downloads");
    const before = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    await clickAria(win, "Скачать карту для игроков");
    await new Promise((r) => setTimeout(r, 2500));
    const after = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    const fresh = after.filter((f) => !before.includes(f));
    ok("файл появился в папке загрузок", fresh.length === 1, JSON.stringify(fresh));
    ok("имя файла на диске сохранилось",
      fresh[0] === "sklep-players.png", String(fresh[0]));
    if (fresh.length) {
      const full = path.join(dir, fresh[0]);
      const bytes = fs.readFileSync(full);
      ok("на диске настоящий PNG",
        bytes.slice(1, 4).toString() === "PNG", bytes.slice(0, 8).toString("hex"));
      ok("файл не пустой", bytes.length > 2000, String(bytes.length));
      fs.unlinkSync(full);
    }

    await js(win, `
      (function () {
        localStorage.removeItem('rnr-maps');
        localStorage.removeItem('rnr-gm');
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
