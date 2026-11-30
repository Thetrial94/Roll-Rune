// Проверка, что установленное обновление действительно показывается:
// подкладываем свежую версию в папку данных и запускаем оболочку как обычно.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const testProfile = fs.mkdtempSync(path.join(os.tmpdir(), "rnr-update-live-smoke-"));
app.setPath("userData", testProfile);
app.on("will-quit", () => fs.rmSync(testProfile, { recursive: true, force: true }));

const updater = require("./updater");

// Подготовка до запуска оболочки: она выбирает каталог статики один раз.
const webDir = path.join(app.getPath("userData"), "web");
const fresh = path.join(webDir, "99.0.0");
fs.rmSync(webDir, { recursive: true, force: true });
fs.mkdirSync(fresh, { recursive: true });
fs.writeFileSync(
  path.join(fresh, "index.html"),
  "<html><body><h1>Свежая версия из обновления</h1></body></html>",
);
fs.writeFileSync(path.join(fresh, "version.json"), '{"web":"99.0.0"}');
fs.writeFileSync(
  path.join(webDir, "current.json"),
  JSON.stringify({ version: "99.0.0" }),
);

require("./main.js");

let failures = 0;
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

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    await new Promise((r) => setTimeout(r, 1500));

    const body = await win.webContents.executeJavaScript("document.body.innerText");
    ok("показывается статика из обновления", body.includes("Свежая версия из обновления"), body.slice(0, 60));
    ok("версия содержимого — из обновления", updater.currentVersion() === "99.0.0");

    // Откат: пустая папка обновлений возвращает вшитую статику.
    fs.rmSync(webDir, { recursive: true, force: true });
    ok("без обновлений берётся вшитая статика", updater.activeWebRoot() === updater.BUNDLED_ROOT);

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.stack);
    app.exit(2);
  }
});
