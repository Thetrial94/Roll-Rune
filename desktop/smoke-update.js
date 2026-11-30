// Проверка самообновления: сравнение версий, распаковка, установка с сервера,
// защита от повреждённого файла и от подмены путей.
const { app } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const os = require("node:os");

// Never erase installed updates from the developer's real Electron profile.
const testProfile = fs.mkdtempSync(path.join(os.tmpdir(), "rnr-update-smoke-"));
app.setPath("userData", testProfile);
app.on("will-quit", () => fs.rmSync(testProfile, { recursive: true, force: true }));

const updater = require("./updater");

let failures = 0;
function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

/** Тот же формат, что делает site/scripts/pack-web.mjs. */
function pack(files) {
  const manifest = [];
  const chunks = [];
  for (const [rel, text] of Object.entries(files)) {
    const data = Buffer.from(text, "utf8");
    manifest.push({ path: rel, size: data.length });
    chunks.push(data);
  }
  const header = Buffer.from(JSON.stringify(manifest), "utf8");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(header.length, 0);
  return zlib.gzipSync(Buffer.concat([length, header, ...chunks]));
}

app.whenReady().then(async () => {
  try {
    // 1. Сравнение версий.
    ok("1.26.0 новее 1.25.0", updater.compareVersions("1.25.0", "1.26.0") < 0);
    ok("одинаковые версии равны", updater.compareVersions("1.26.0", "1.26.0") === 0);
    ok("1.26.10 новее 1.26.2", updater.compareVersions("1.26.2", "1.26.10") < 0);
    ok("неизвестная версия старее любой", updater.compareVersions(null, "1.0.0") < 0);
    ok("мусор вместо версии старее любой", updater.compareVersions("неизвестно", "1.0.0") < 0);

    // 2. Распаковка: файлы ложатся на свои места, содержимое целое.
    const target = path.join(app.getPath("userData"), "unpack-test");
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { recursive: true });
    const count = updater.unpack(
      pack({
        "index.html": "<html>главная</html>",
        "_next/static/chunk.js": "console.log(1)",
        "version.json": '{"web":"9.9.9"}',
      }),
      target,
    );
    ok("распакованы все файлы", count === 3, String(count));
    ok(
      "вложенный путь создан",
      fs.readFileSync(path.join(target, "_next/static/chunk.js"), "utf8") ===
        "console.log(1)",
    );

    // 3. Выход за пределы каталога не допускается.
    let escaped = false;
    try {
      updater.unpack(pack({ "../побег.txt": "нет" }), target);
      escaped = true;
    } catch {
      /* ожидаемо */
    }
    ok("путь наружу отклонён", !escaped);

    // 4. Установка с сервера: поднимаем свой и отдаём обновление.
    const bundle = pack({
      "index.html": "<html>обновление</html>",
      "version.json": '{"web":"99.0.0"}',
    });
    const manifest = {
      version: "99.0.0",
      file: "web.rnr",
      bytes: bundle.length,
      sha256: crypto.createHash("sha256").update(bundle).digest("hex"),
    };

    let serveBroken = false;
    const server = http.createServer((req, res) => {
      if (req.url.startsWith("/updates/latest.json")) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(manifest));
        return;
      }
      if (req.url.startsWith("/updates/web.rnr")) {
        res.writeHead(200, { "content-type": "application/octet-stream" });
        res.end(serveBroken ? Buffer.from("мусор") : bundle);
        return;
      }
      res.writeHead(404);
      res.end();
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const port = server.address().port;

    // Окна нет — адрес сервера подсовываем через привязку по умолчанию.
    const fakeWindow = {
      webContents: {
        executeJavaScript: async () =>
          JSON.stringify({ url: `http://127.0.0.1:${port}`, token: "t", email: "e" }),
      },
    };

    // 4a. Повреждённый файл не должен ничего заменить.
    serveBroken = true;
    let result = await updater.checkForUpdate(fakeWindow);
    ok("повреждённое обновление отклонено", result.state === "error", result.message || "");
    ok(
      "показывается прежняя версия",
      updater.activeWebRoot() === updater.BUNDLED_ROOT,
    );

    // 4b. Целый файл устанавливается и становится текущим.
    serveBroken = false;
    result = await updater.checkForUpdate(fakeWindow);
    ok("обновление установлено", result.state === "installed", result.message || "");
    ok("версия обновилась", updater.currentVersion() === "99.0.0", updater.currentVersion());
    ok(
      "приложение показывается из обновления",
      updater.activeWebRoot() !== updater.BUNDLED_ROOT,
    );
    ok(
      "содержимое обновления на месте",
      fs
        .readFileSync(path.join(updater.activeWebRoot(), "index.html"), "utf8")
        .includes("обновление"),
    );

    // 4c. Повторная проверка: обновляться больше нечему.
    result = await updater.checkForUpdate(fakeWindow);
    ok("вторая проверка ничего не качает", result.state === "current", result.state);

    // 4d. Обновление по частям: контейнер не отдаёт больше трёх с половиной
    // мегабайт одним ответом, поэтому файл режется, и части собираются вместе.
    fs.rmSync(path.join(app.getPath("userData"), "web"), { recursive: true, force: true });

    const bigBundle = pack({
      "index.html": "<html>обновление по частям</html>",
      "version.json": '{"web":"99.1.0"}',
      "big.js": "x".repeat(300000),
    });
    const partSize = Math.ceil(bigBundle.length / 3);
    const bigParts = [];
    for (let at = 0; at < bigBundle.length; at += partSize) {
      bigParts.push(bigBundle.subarray(at, at + partSize));
    }

    manifest.version = "99.1.0";
    manifest.bytes = bigBundle.length;
    manifest.sha256 = crypto.createHash("sha256").update(bigBundle).digest("hex");
    manifest.parts = bigParts.map((_, i) => `web.rnr.${String(i + 1).padStart(3, "0")}`);

    let dropLastPart = false;
    const partServer = http.createServer((req, res) => {
      if (req.url.startsWith("/updates/latest.json")) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(manifest));
        return;
      }
      const match = /\/updates\/web\.rnr\.(\d+)/.exec(req.url);
      if (match) {
        const index = Number(match[1]) - 1;
        // Целым файлом больше не отдаём: так ведёт себя контейнер, упёршийся
        // в предел размера ответа.
        if (dropLastPart && index === bigParts.length - 1) {
          res.writeHead(502);
          res.end();
          return;
        }
        res.writeHead(200, { "content-type": "application/octet-stream" });
        res.end(bigParts[index]);
        return;
      }
      if (req.url.startsWith("/updates/web.rnr")) {
        res.writeHead(502);
        res.end();
        return;
      }
      res.writeHead(404);
      res.end();
    });
    await new Promise((r) => partServer.listen(0, "127.0.0.1", r));
    const partPort = partServer.address().port;
    const partWindow = {
      webContents: {
        executeJavaScript: async () =>
          JSON.stringify({ url: `http://127.0.0.1:${partPort}`, token: "t", email: "e" }),
      },
    };

    ok("частей в описании больше одной", manifest.parts.length === 3, String(manifest.parts.length));

    // Оборванная часть не должна дать полуживое обновление.
    dropLastPart = true;
    result = await updater.checkForUpdate(partWindow);
    ok("недокачанная часть отклонена", result.state === "error", result.message || "");
    ok(
      "при этом прежняя версия осталась",
      updater.currentVersion() !== "99.1.0",
      String(updater.currentVersion()),
    );

    dropLastPart = false;
    result = await updater.checkForUpdate(partWindow);
    ok("обновление по частям установлено", result.state === "installed", result.message || "");
    ok("версия из частей", updater.currentVersion() === "99.1.0", String(updater.currentVersion()));
    ok(
      "содержимое собрано верно",
      fs
        .readFileSync(path.join(updater.activeWebRoot(), "index.html"), "utf8")
        .includes("по частям"),
    );
    partServer.close();

    // 5. Недоступный сервер — понятная ошибка, а не падение.
    server.close();
    result = await updater.checkForUpdate(fakeWindow);
    ok("сервер недоступен — ошибка словами", result.state === "error" && !!result.message);

    // Возвращаем состояние: следующий запуск должен видеть вшитую статику.
    fs.rmSync(path.join(app.getPath("userData"), "web"), {
      recursive: true,
      force: true,
    });

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.stack);
    app.exit(2);
  }
});
