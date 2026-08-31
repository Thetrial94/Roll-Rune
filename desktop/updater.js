"use strict";

/**
 * Обновление содержимого программы без пересылки архивов.
 *
 * Программа собрана из двух слоёв. Оболочка Electron — сто с лишним мегабайт,
 * меняется редко: раз в несколько месяцев, когда нужен новый системный
 * механизм. Само приложение — статика сайта, около десяти мегабайт, меняется
 * каждый выпуск. Раньше при любой правке пересылалась вся сборка архивом на
 * семь кусков; теперь оболочка умеет забирать новую статику с сервера сама.
 *
 * Как это работает. Сервер отдаёт `/updates/latest.json` с версией и
 * контрольной суммой, рядом лежит сам файл обновления (формат описан в
 * site/scripts/pack-web.mjs). Оболочка сравнивает версию с той, что показывает
 * сейчас, при расхождении скачивает файл, сверяет сумму, распаковывает во
 * временный каталог и только после этого делает его текущим. Пока распаковка
 * не закончилась, приложение продолжает показывать прежнюю версию: сорванная
 * посреди загрузки связь ничего не ломает.
 *
 * Обновление лежит в папке данных пользователя, а не рядом с программой:
 * в Program Files писать нельзя, да и переустановка оболочки тогда не стирает
 * накопленные обновления.
 */

const { app } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const zlib = require("node:zlib");

/**
 * Адрес по умолчанию — сервер проекта. Если пользователь привязал программу
 * к своему серверу («Ещё» → «Аккаунт и синхронизация»), берётся его адрес.
 */
const DEFAULT_SERVER =
  "https://bba9698p129mamqij2fe.containers.yandexcloud.net";

/** Статика, вшитая в саму программу: с неё начинается жизнь после установки. */
const BUNDLED_ROOT = path.join(__dirname, "app");

function updatesDir() {
  return path.join(app.getPath("userData"), "web");
}

function pointerFile() {
  return path.join(updatesDir(), "current.json");
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** Версия статики в каталоге: без version.json считаем её неизвестной. */
function versionOf(root) {
  const data = readJson(path.join(root, "version.json"));
  return data && typeof data.web === "string" ? data.web : null;
}

/**
 * Сравнение версий вида 1.26.0. Меньше нуля — первая старее.
 *
 * Всё, что не похоже на номер версии (пусто, «неизвестно», мусор из чужого
 * файла), считается нулём, то есть самым старым. Иначе сборка без version.json
 * выглядела бы новее любой настоящей версии и обновление никогда бы не пришло.
 */
function normalizeVersion(value) {
  const text = String(value ?? "").trim();
  return /^\d+(\.\d+)*$/.test(text) ? text : "0";
}

function compareVersions(a, b) {
  const pa = normalizeVersion(a).split(".");
  const pb = normalizeVersion(b).split(".");
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = Number.parseInt(pa[i] ?? "0", 10);
    const nb = Number.parseInt(pb[i] ?? "0", 10);
    if (na !== nb) return na < nb ? -1 : 1;
  }
  return 0;
}

/**
 * Каталог, из которого показывать приложение: скачанное обновление, если оно
 * есть, цело и новее вшитого. Во всех сомнительных случаях — вшитая статика.
 */
function activeWebRoot() {
  const pointer = readJson(pointerFile());
  if (!pointer || typeof pointer.version !== "string") return BUNDLED_ROOT;

  const candidate = path.join(updatesDir(), pointer.version);
  if (!fs.existsSync(path.join(candidate, "index.html"))) return BUNDLED_ROOT;

  const bundled = versionOf(BUNDLED_ROOT);
  const downloaded = versionOf(candidate);
  // Переустановили оболочку с более свежей статикой — старое обновление
  // отбрасывается, иначе программа откатится назад.
  if (compareVersions(downloaded, bundled) <= 0) return BUNDLED_ROOT;

  return candidate;
}

/** Версия, которую пользователь видит прямо сейчас, или null. */
function currentVersion() {
  return versionOf(activeWebRoot());
}

function normalizeServer(url) {
  const trimmed = String(url || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/**
 * Адрес сервера: сначала тот, к которому привязано устройство, иначе общий.
 * Привязка хранится в localStorage страницы, поэтому спрашиваем её у окна.
 */
async function serverUrl(win) {
  try {
    const raw = await win?.webContents.executeJavaScript(
      "window.localStorage.getItem('rnr-server')",
      true,
    );
    const link = raw ? JSON.parse(raw) : null;
    if (link && typeof link.url === "string" && link.url) {
      return normalizeServer(link.url);
    }
  } catch {
    /* окна ещё нет или страница не отвечает — берём общий адрес */
  }
  return DEFAULT_SERVER;
}

/** Что лежит на сервере. Ошибки сети возвращаются, а не бросаются. */
async function fetchManifest(base) {
  const res = await fetch(`${base}/updates/latest.json`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`сервер ответил ${res.status}`);
  const data = await res.json();
  if (!data || typeof data.version !== "string" || typeof data.sha256 !== "string") {
    throw new Error("сервер вернул непонятный ответ");
  }
  return data;
}

/** Разбор формата обновления. Пути проверяются: за каталог выходить нельзя. */
function unpack(packed, target) {
  const raw = zlib.gunzipSync(packed);
  const headerLength = raw.readUInt32BE(0);
  const manifest = JSON.parse(raw.subarray(4, 4 + headerLength).toString("utf8"));

  let offset = 4 + headerLength;
  for (const entry of manifest) {
    const rel = String(entry.path || "");
    const size = Number(entry.size || 0);
    const full = path.resolve(target, rel);
    if (full !== target && !full.startsWith(target + path.sep)) {
      throw new Error(`подозрительный путь в обновлении: ${rel}`);
    }
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, raw.subarray(offset, offset + size));
    offset += size;
  }
  return manifest.length;
}

/** Старые версии не копим: хватает текущей. */
function cleanup(keepVersion) {
  let entries = [];
  try {
    entries = fs.readdirSync(updatesDir(), { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name === keepVersion) continue;
    try {
      fs.rmSync(path.join(updatesDir(), entry.name), {
        recursive: true,
        force: true,
      });
    } catch {
      /* останется до следующего раза */
    }
  }
}

/**
 * Проверка и — если просят — установка обновления.
 *
 * Возвращает результат словами, чтобы вызывающая сторона просто показала его:
 *   {state: "current"}          — уже последняя версия
 *   {state: "available", ...}   — есть новее (когда download = false)
 *   {state: "installed", ...}   — скачано и разложено, нужен перезапуск
 *   {state: "error", message}   — не вышло, причина понятна человеку
 */
/**
 * Скачивание обновления.
 *
 * Сервер живёт в бессерверном контейнере, а тот не отдаёт ответ больше трёх с
 * половиной мегабайт: как только обновление подросло, скачивание стало
 * отвечать 502, и программа перестала обновляться вовсе. Поэтому обновление
 * режется на части по два мегабайта, и они забираются по очереди.
 *
 * Целый файл остаётся запасным путём: если частей в ответе сервера нет (старая
 * выкладка), качаем как раньше, одним куском.
 */
async function downloadPack(base, manifest) {
  const names = Array.isArray(manifest.parts) && manifest.parts.length
    ? manifest.parts
    : [manifest.file || "web.rnr"];

  const pieces = [];
  for (const name of names) {
    const res = await fetch(`${base}/updates/${name}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(120000),
    });
    if (!res.ok) {
      throw new Error(
        names.length > 1
          ? `сервер ответил ${res.status} на часть ${name}`
          : `сервер ответил ${res.status}`,
      );
    }
    pieces.push(Buffer.from(await res.arrayBuffer()));
  }

  const packed = Buffer.concat(pieces);
  if (typeof manifest.bytes === "number" && packed.length !== manifest.bytes) {
    throw new Error(
      `скачалось ${packed.length} байт вместо ${manifest.bytes} — обновление неполное`,
    );
  }

  const sum = crypto.createHash("sha256").update(packed).digest("hex");
  if (sum !== manifest.sha256) throw new Error("файл скачался повреждённым");

  return packed;
}

async function checkForUpdate(win, { download = true } = {}) {
  const installed = currentVersion();

  let base;
  let manifest;
  try {
    base = await serverUrl(win);
    manifest = await fetchManifest(base);
  } catch (error) {
    return {
      state: "error",
      message: `Не удалось спросить сервер об обновлениях: ${error.message}`,
      installed,
    };
  }

  if (compareVersions(installed, manifest.version) >= 0) {
    return { state: "current", installed };
  }

  if (!download) {
    return { state: "available", installed, version: manifest.version };
  }

  try {
    const packed = await downloadPack(base, manifest);

    // Раскладываем рядом, и только целиком собранное объявляем текущим.
    const staging = path.join(updatesDir(), `${manifest.version}.new`);
    const finalDir = path.join(updatesDir(), manifest.version);
    fs.rmSync(staging, { recursive: true, force: true });
    fs.mkdirSync(staging, { recursive: true });
    const count = unpack(packed, staging);
    if (!fs.existsSync(path.join(staging, "index.html"))) {
      throw new Error("в обновлении нет главной страницы");
    }

    fs.rmSync(finalDir, { recursive: true, force: true });
    fs.renameSync(staging, finalDir);
    fs.writeFileSync(
      pointerFile(),
      JSON.stringify({ version: manifest.version, at: new Date().toISOString() }),
    );
    cleanup(manifest.version);

    return { state: "installed", installed, version: manifest.version, files: count };
  } catch (error) {
    return {
      state: "error",
      message: `Обновление не установилось: ${error.message}`,
      installed,
    };
  }
}

module.exports = {
  DEFAULT_SERVER,
  normalizeVersion,
  BUNDLED_ROOT,
  activeWebRoot,
  currentVersion,
  compareVersions,
  checkForUpdate,
  unpack,
};
