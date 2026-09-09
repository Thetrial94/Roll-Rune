// Ни один экран не должен уезжать вбок на телефоне.
//
// Сетки без явной `grid-cols-1` считают ширину неявной колонки по
// содержимому: самая длинная карточка черты растягивала /development до
// 403px при экране в 375, а поле ввода на /gm/campaigns — до 778px. Глазами
// это видно только по тонкой полосе прокрутки внизу, поэтому проверка
// автоматическая.
require("./main.js");
const { app, BrowserWindow } = require("electron");

const WIDTH = 375;
const ROUTES = [
  "/", "/character", "/character/edit", "/characters", "/combat",
  "/development", "/encounter", "/encounter/run", "/gm", "/gm/campaigns",
  "/gm/encounters", "/gm/maps", "/gm/notes", "/gm/reference", "/gm/rolls",
  "/history", "/inventory", "/login", "/magic", "/more", "/notes",
  "/rituals", "/search", "/shop", "/table", "/world",
  "/world/races/dwarves", "/shop/longsword",
];

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await pause(100);
  }
  throw new Error("окно не появилось");
}

app.whenReady().then(async () => {
  const win = await waitForWindow();
  win.setContentSize(WIDTH, 844);
  await pause(1200);

  const failures = [];
  for (const route of ROUTES) {
    await win.loadURL("app://roll-and-rune" + route);
    await pause(2200);
    const res = await win.webContents.executeJavaScript(`
      (function () {
        const vw = document.documentElement.clientWidth;
        const guilty = [];
        for (const el of document.querySelectorAll("body *")) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.right > vw + 1) {
            const cls = el.className;
            guilty.push(
              el.tagName + "." +
              (cls && cls.baseVal !== undefined ? cls.baseVal : cls || "")
                .toString().slice(0, 60)
            );
          }
        }
        return {
          vw,
          scrollW: document.documentElement.scrollWidth,
          guilty: guilty.slice(0, 3),
        };
      })()
    `);
    if (res.scrollW > res.vw + 1) {
      failures.push(
        `${route}: ширина прокрутки ${res.scrollW} при экране ${res.vw} — ${res.guilty.join(" | ")}`
      );
      console.log("ВЫЕЗЖАЕТ", route, res.scrollW, ">", res.vw);
    } else {
      console.log("ок", route);
    }
  }

  if (failures.length) {
    console.error("\nЭкраны уезжают вбок на телефоне:\n" + failures.join("\n"));
    app.exit(1);
    return;
  }
  console.log(`\nвсе ${ROUTES.length} экранов помещаются в ${WIDTH}px`);
  // Общий прогон читает вердикт строкой: без неё проверка выглядела упавшей.
  console.log("\nИТОГ: всё зелёное");
  app.exit(0);
});
