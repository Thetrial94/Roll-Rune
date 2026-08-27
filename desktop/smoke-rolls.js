// Скрытые броски: модификаторы, бросок за партию, степени успеха, журнал.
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
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);
const TYPE = `
window.__type = function (el, v) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v);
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

    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'gm');
        const mk = (id, ch, per, ste) => ({ id, playerName: 'Игрок', characterName: ch,
          ancestry: '', characterClass: '', level: 3, perception: per, stealth: ste, notes: '' });
        localStorage.setItem('rnr-gm', JSON.stringify({
          campaigns: [{
            id: 'c1', name: 'Гробница', summary: '', progression: 'xp',
            partyLevel: 3, xp: 0,
            members: [mk('m1','Мираэль',7,4), mk('m2','Ксандр',3,9)],
            encounters: [], notes: [], archived: false,
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          activeCampaignId: 'c1'
        }));
      })();
      true;
    `);

    await go(win, "/gm/rolls");
    let body = await text(win);
    ok("экран бросков открылся", body.includes("Скрытые броски"));
    ok("модификаторы подтянулись", body.includes("Мираэль") && body.includes("Ксандр"));

    // Значения модификаторов в полях.
    const mods = await js(win, `
      (function () {
        const per = document.querySelector('input[aria-label^="Восприятие: Мираэль"]');
        const ste = document.querySelector('input[aria-label^="Скрытность: Ксандр"]');
        return JSON.stringify({ per: per.value, ste: ste.value });
      })()
    `);
    const parsedMods = JSON.parse(mods);
    ok("восприятие Мираэль = 7", parsedMods.per === "7", parsedMods.per);
    ok("скрытность Ксандра = 9", parsedMods.ste === "9", parsedMods.ste);

    // Бросок без сложности.
    ok("бросок восприятия сработал", (await clickText(win, "Восприятие")) === true);
    await new Promise((r) => setTimeout(r, 700));
    body = await text(win);
    ok("показан результат", body.includes("Результат · Восприятие"));
    ok("виден бросок кости", /d20: \d+/.test(body));
    ok("без сложности степени нет", !body.includes("Крит. успех") && !body.includes("Успех"));

    // Бросок со сложностью — появляются степени.
    await js(win, TYPE);
    await js(win, `window.__type(document.getElementById("roll-dc"), "5"); true;`);
    await new Promise((r) => setTimeout(r, 400));
    await clickText(win, "Скрытность");
    await new Promise((r) => setTimeout(r, 700));
    body = await text(win);
    ok("показана сложность", body.includes("против КС 5"));
    ok("степени посчитаны", /Успех|Крит\. успех/.test(body));

    // Правка модификатора сохраняется.
    await js(win, TYPE);
    await js(win, `
      window.__type(document.querySelector('input[aria-label^="Восприятие: Мираэль"]'), "11");
      true;
    `);
    await new Promise((r) => setTimeout(r, 700));
    let gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    ok("модификатор сохранён",
      gm.campaigns[0].members[0].perception === 11,
      String(gm.campaigns[0].members[0].perception));

    // Запись результата в журнал сессии.
    ok("запись в журнал сработала", (await clickText(win, "В журнал сессии")) === true);
    await new Promise((r) => setTimeout(r, 800));
    gm = await js(win, "JSON.parse(localStorage.getItem('rnr-gm'))");
    const log = gm.campaigns[0].notes.find((n) => n.kind === "session");
    ok("строка появилась в журнале",
      !!log && log.body.includes("Скрытый бросок"), log ? log.body.slice(0, 90) : "нет");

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
