"use strict";

const { app, BrowserWindow, Menu, protocol, shell, dialog } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const updater = require("./updater");

const APP_SCHEME = "app";
const APP_HOST = "roll-and-rune";
const START_URL = `${APP_SCHEME}://${APP_HOST}/`;

/**
 * Каталог со статикой приложения. Не постоянная величина: если программа уже
 * скачала обновление, показывать нужно его, а не то, что вшито в установщик
 * (см. updater.js). Каталог выбирается один раз при запуске — подменять его
 * под работающим окном нельзя, страница осталась бы наполовину старой.
 */
let WEB_ROOT = path.join(__dirname, "app");

// Схему нужно объявить привилегированной до готовности приложения, иначе
// у страницы не будет нормального origin и localStorage работать не станет.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const MIME_BY_EXT = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
};

function mimeFor(filePath) {
  return MIME_BY_EXT[path.extname(filePath).toLowerCase()] ||
    "application/octet-stream";
}

function isFile(candidate) {
  try {
    return fs.statSync(candidate).isFile();
  } catch {
    return false;
  }
}

/**
 * Повторяет поведение статического хостинга: для пути p проверяются по
 * очереди p, p.html и p/index.html. Так работает клиентская маршрутизация
 * Next.js и прямое открытие любого экрана.
 */
function resolveAsset(pathname) {
  let rel = decodeURIComponent(pathname || "/");
  rel = rel.replace(/^\/+/, "").replace(/\/+$/, "");
  if (rel === "") rel = "index";

  for (const candidate of [rel, `${rel}.html`, path.join(rel, "index.html")]) {
    const full = path.resolve(WEB_ROOT, candidate);
    // Защита от выхода за пределы каталога сборки.
    if (full !== WEB_ROOT && !full.startsWith(WEB_ROOT + path.sep)) continue;
    if (isFile(full)) return full;
  }
  return null;
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, (request) => {
    let pathname = "/";
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      /* оставляем корень */
    }

    const file = resolveAsset(pathname);
    if (file) {
      return new Response(fs.readFileSync(file), {
        status: 200,
        headers: { "content-type": mimeFor(file) },
      });
    }

    const notFound = path.join(WEB_ROOT, "404.html");
    if (isFile(notFound)) {
      return new Response(fs.readFileSync(notFound), {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    return new Response("Не найдено", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  });
}

// --- Размер и положение окна между запусками ---------------------------------

function stateFile() {
  return path.join(app.getPath("userData"), "window-state.json");
}

function loadWindowState() {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), "utf8"));
    if (typeof raw.width === "number" && typeof raw.height === "number") {
      return raw;
    }
  } catch {
    /* первый запуск */
  }
  return { width: 1280, height: 860 };
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const bounds = win.isMaximized() ? win.getNormalBounds() : win.getBounds();
    fs.writeFileSync(
      stateFile(),
      JSON.stringify({ ...bounds, maximized: win.isMaximized() })
    );
  } catch {
    /* не критично */
  }
}

// --- Окно --------------------------------------------------------------------

let mainWindow = null;

function openExternal(url) {
  if (/^https?:\/\//i.test(url)) {
    shell.openExternal(url);
  }
}

function createWindow() {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: "#12160f",
    autoHideMenuBar: false,
    show: false,
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  if (state.maximized) mainWindow.maximize();

  mainWindow.once("ready-to-show", () => mainWindow.show());

  // Внешние ссылки уходят в браузер, приложение остаётся на своих страницах.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(`${APP_SCHEME}://${APP_HOST}`)) {
      event.preventDefault();
      openExternal(url);
    }
  });

  // Картинки карты и другие выгрузки сохраняются в папку загрузок без вопросов:
  // мастер жмёт кнопку посреди игры, диалог сохранения тут только мешает.
  mainWindow.webContents.session.on("will-download", (event, item) => {
    const dir = app.getPath("downloads");
    const name = item.getFilename() || "roll-and-rune.png";
    let target = path.join(dir, name);
    // Не затираем прошлую выгрузку: к имени добавляется номер.
    const ext = path.extname(name);
    const base = name.slice(0, name.length - ext.length);
    let n = 2;
    while (fs.existsSync(target)) {
      target = path.join(dir, `${base}-${n}${ext}`);
      n += 1;
    }
    item.setSavePath(target);
  });

  for (const evt of ["resize", "move", "close"]) {
    mainWindow.on(evt, () => saveWindowState(mainWindow));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.loadURL(START_URL);
}

// --- Обновления --------------------------------------------------------------

let updateBusy = false;

/**
 * Проверка обновлений.
 *
 * При запуске идёт тихо: нашлось — предлагаем перезапуск, не нашлось или нет
 * сети — молчим, программа офлайновая и без сервера полностью работоспособна.
 * Из меню — с ответом в любом случае, иначе непонятно, нажалось ли.
 */
async function runUpdateCheck({ silent }) {
  if (updateBusy) return;
  updateBusy = true;
  try {
    const result = await updater.checkForUpdate(mainWindow);

    if (result.state === "installed") {
      const answer = await dialog.showMessageBox(mainWindow, {
        type: "info",
        title: "Обновление установлено",
        message: `Версия ${result.version} готова`,
        detail:
          "Изменения появятся после перезапуска программы.\n" +
          "Данные персонажей и заметки не затрагиваются.",
        buttons: ["Перезапустить", "Позже"],
        defaultId: 0,
        cancelId: 1,
      });
      if (answer.response === 0) {
        app.relaunch();
        app.exit(0);
      }
      return;
    }

    if (silent) return;

    if (result.state === "current") {
      dialog.showMessageBox(mainWindow, {
        type: "info",
        title: "Обновления",
        message: "Установлена последняя версия",
        detail: `Версия содержимого ${result.installed ?? "неизвестно"}.`,
        buttons: ["Закрыть"],
      });
      return;
    }

    dialog.showMessageBox(mainWindow, {
      type: "warning",
      title: "Обновления",
      message: "Обновиться не получилось",
      detail:
        `${result.message}\n\n` +
        "Это не мешает работе: программа полностью работает без сети.",
      buttons: ["Закрыть"],
    });
  } finally {
    updateBusy = false;
  }
}

// --- Меню --------------------------------------------------------------------

function buildMenu() {
  const template = [
    {
      label: "Файл",
      submenu: [{ label: "Выход", role: "quit" }],
    },
    {
      label: "Правка",
      submenu: [
        { label: "Отменить", role: "undo" },
        { label: "Повторить", role: "redo" },
        { type: "separator" },
        { label: "Вырезать", role: "cut" },
        { label: "Копировать", role: "copy" },
        { label: "Вставить", role: "paste" },
        { label: "Выделить всё", role: "selectAll" },
      ],
    },
    {
      label: "Вид",
      submenu: [
        {
          label: "Назад",
          accelerator: "Alt+Left",
          click: () => mainWindow?.webContents.navigationHistory.goBack(),
        },
        {
          label: "Вперёд",
          accelerator: "Alt+Right",
          click: () => mainWindow?.webContents.navigationHistory.goForward(),
        },
        { type: "separator" },
        { label: "Обновить", role: "reload" },
        { type: "separator" },
        { label: "Крупнее", role: "zoomIn" },
        { label: "Мельче", role: "zoomOut" },
        { label: "Обычный масштаб", role: "resetZoom" },
        { type: "separator" },
        { label: "Во весь экран", role: "togglefullscreen" },
        { label: "Инструменты разработчика", role: "toggleDevTools" },
      ],
    },
    {
      label: "Справка",
      submenu: [
        {
          label: "О программе",
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "О программе",
              message: "Roll & Rune",
              detail:
                `Версия программы ${app.getVersion()}\n` +
                `Версия содержимого ${updater.currentVersion() ?? "неизвестно"}\n\n` +
                "Помощник для настольных ролевых игр.\n" +
                "Работает полностью офлайн, данные хранятся на этом компьютере.\n" +
                "Обновления содержимого приходят с сервера сами.",
              buttons: ["Закрыть"],
            });
          },
        },
        {
          label: "Проверить обновления…",
          click: () => runUpdateCheck({ silent: false }),
        },
        {
          label: "Папка с данными",
          click: () => shell.openPath(app.getPath("userData")),
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// --- Запуск ------------------------------------------------------------------

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    WEB_ROOT = updater.activeWebRoot();
    registerAppProtocol();
    buildMenu();
    createWindow();

    // Тихая проверка через несколько секунд после старта: к этому моменту
    // окно уже отрисовалось и можно спросить у него адрес сервера.
    setTimeout(() => void runUpdateCheck({ silent: true }), 4000);

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
