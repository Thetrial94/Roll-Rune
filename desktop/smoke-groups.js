// Группы одинаковых существ в очереди инициативы.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (l, c, e = "") => { if (!c) failures++; console.log(`${c ? "OK  " : "FAIL"} ${l}${e ? " — " + e : ""}`); };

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
        const c = (id, name, hp) => ({ id, baseName: name, name, kind: 'creature',
          initiative: 12, hp, hpMax: 6, conditions: [], dead: false, ac: 16, level: -1 });
        const p = (id, name) => ({ id, baseName: name, name, kind: 'player',
          initiative: 18, hp: 20, hpMax: 20, conditions: [], dead: false });
        const order = [
          p('p1', 'Мираэль'),
          { ...c('g1', 'Гоблин', 6), name: 'Гоблин 1' },
          { ...c('g2', 'Гоблин', 4), name: 'Гоблин 2' },
          { ...c('g3', 'Гоблин', 6), name: 'Гоблин 3' },
          c('w1', 'Волк', 9)
        ];
        localStorage.setItem('rnr-battles', JSON.stringify({
          battles: [{ id: 'b1', campaignId: null, title: 'Засада',
            state: { id: 'e1', title: 'Засада', round: 1, turnIndex: 0,
                     createdAt: '2026-01-01T00:00:00.000Z', order },
            xpAward: 0, status: 'active',
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
          currentId: 'b1' }));
      })();
      true;
    `);

    await go(win, "/encounter/run");
    let body = await text(win);
    ok("бой открыт", body.includes("Засада"));
    ok("гоблины свёрнуты в группу", body.includes("Гоблин ×3"));
    ok("показано сколько в строю", body.includes("3 из 3 в строю"));
    ok("волк остался отдельно", body.includes("Волк"));
    ok("игрок остался отдельно", body.includes("Мираэль"));

    // Строк в списке должно быть три: игрок, группа гоблинов, волк.
    const rows = await js(win, `document.querySelectorAll("ul > li").length`);
    ok("верхних строк три", rows >= 3, String(rows));

    // Хиты у членов группы раздельные.
    const hps = await js(win, `
      JSON.stringify([...document.querySelectorAll('input[aria-label^="Хиты: Гоблин"]')].map(i => i.value))
    `);
    ok("хиты раздельные", JSON.parse(hps).join(",") === "6,4,6", hps);

    // Урон конкретному гоблину не трогает соседей.
    await js(win, `
      document.querySelector('button[aria-label="Урон: Гоблин 1"]').click();
      true;
    `);
    await new Promise((r) => setTimeout(r, 700));
    const journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    const order = journal.battles[0].state.order;
    ok("урон ушёл нужному",
      order.find((c) => c.id === "g1").hp === 5, String(order.find((c) => c.id === "g1").hp));
    ok("соседи не задеты",
      order.find((c) => c.id === "g2").hp === 4 && order.find((c) => c.id === "g3").hp === 6);

    // Общая инициатива группы применяется ко всем.
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Инициатива группы Гоблин"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "7");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 800));
    const after = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    const inits = after.battles[0].state.order
      .filter((c) => c.baseName === "Гоблин").map((c) => c.initiative);
    ok("инициатива у всех троих", inits.join(",") === "7,7,7", inits.join(","));

    // Выключение группировки возвращает отдельные строки.
    await js(win, `
      document.querySelector('button[title="Сворачивать одинаковых существ"]').click();
      true;
    `);
    await new Promise((r) => setTimeout(r, 600));
    body = await text(win);
    ok("группировка выключается", !body.includes("Гоблин ×3"));
    ok("гоблины видны по отдельности", body.includes("Гоблин 1") && body.includes("Гоблин 3"));

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 6).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;
    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.message);
    app.exit(2);
  }
});
