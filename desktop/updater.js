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
const MAX_PACK_BYTES = 128 * 1024 * 1024;
const MAX_UNPACKED_BYTES = 256 * 1024 * 1024;
let runningRoot = null;

function isVersion(value) {
  return typeof value === "string" && /^\d{1,9}(\.\d{1,9}){0,3}$/.test(value);
}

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
  return isVersion(text) ? text : "0";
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
  if (!pointer || !isVersion(pointer.version)) return BUNDLED_ROOT;

  const candidate = path.join(updatesDir(), pointer.version);
  if (!fs.existsSync(path.join(candidate, "index.html"))) return BUNDLED_ROOT;

  const bundled = versionOf(BUNDLED_ROOT);
  const downloaded = versionOf(candidate);
  if (downloaded !== pointer.version) return BUNDLED_ROOT;
  // Переустановили оболочку с более свежей статикой — старое обновление
  // отбрасывается, иначе программа откатится назад.
  if (compareVersions(downloaded, bundled) <= 0) return BUNDLED_ROOT;

  return candidate;
}

/** Версия, которую пользователь видит прямо сейчас, или null. */
function currentVersion() {
  return versionOf(runningRoot || activeWebRoot());
}

/** Pin the files used by this process until restart, including during cleanup. */
function activateWebRoot() {
  runningRoot ??= activeWebRoot();
  return runningRoot;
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
  const data = JSON.parse((await readLimited(res, 1024 * 1024)).toString("utf8"));
  if (!data || !isVersion(data.version) ||
      typeof data.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(data.sha256) ||
      (data.bytes !== undefined && (!Number.isSafeInteger(data.bytes) || data.bytes <= 0 || data.bytes > MAX_PACK_BYTES))) {
    throw new Error("сервер вернул непонятный ответ");
  }
  return data;
}

/** Разбор формата обновления. Пути проверяются: за каталог выходить нельзя. */
function unpack(packed, target) {
  const raw = zlib.gunzipSync(packed, { maxOutputLength: MAX_UNPACKED_BYTES });
  if (raw.length < 4) throw new Error("неполный заголовок обновления");
  const headerLength = raw.readUInt32BE(0);
  if (headerLength > 4 * 1024 * 1024 || headerLength > raw.length - 4) {
    throw new Error("неполный заголовок обновления");
  }
  const manifest = JSON.parse(raw.subarray(4, 4 + headerLength).toString("utf8"));
  if (!Array.isArray(manifest) || manifest.length > 50000) {
    throw new Error("неверный список файлов обновления");
  }

  let offset = 4 + headerLength;
  const entries = [];
  const seen = new Set();
  const root = path.resolve(target);
  for (const entry of manifest) {
    const rel = entry?.path;
    const size = entry?.size;
    if (typeof rel !== "string" || !rel || /[\\:\x00-\x1f]/.test(rel) ||
        rel.split("/").some((part) => !part || part === "." || part === ".." ||
          /[. ]$/.test(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) {
      throw new Error(`подозрительный путь в обновлении: ${rel}`);
    }
    const full = path.resolve(root, rel);
    if (!full.startsWith(root + path.sep) || seen.has(rel.toLowerCase())) {
      throw new Error(`повторный или подозрительный путь в обновлении: ${rel}`);
    }
    if (!Number.isSafeInteger(size) || size < 0 || size > raw.length - offset) {
      throw new Error(`неполный файл обновления: ${rel}`);
    }
    seen.add(rel.toLowerCase());
    entries.push({ full, start: offset, end: offset + size });
    offset += size;
  }
  if (offset !== raw.length) throw new Error("лишние данные в обновлении");

  // Check the complete archive before creating any of its files.
  for (const { full, start, end } of entries) {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, raw.subarray(start, end));
  }
  return manifest.length;
}

/** Keep both the pending update and files still served by the running window. */
function cleanup(keepVersion) {
  let entries = [];
  try {
    entries = fs.readdirSync(updatesDir(), { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const candidate = path.join(updatesDir(), entry.name);
    if (!entry.isDirectory() || entry.name === keepVersion || candidate === runningRoot) continue;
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

  if (names.length > 256 || names.some((name) =>
    typeof name !== "string" || !/^web\.rnr(?:\.\d+)?$/.test(name))) {
    throw new Error("неверные имена частей обновления");
  }
  const pieces = [];
  let total = 0;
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
    const piece = await readLimited(res, MAX_PACK_BYTES - total);
    pieces.push(piece);
    total += piece.length;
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
  // The pointer may already refer to a pending update while the window still
  // uses runningRoot. Do not download it again, but still offer a restart.
  const installed = versionOf(activeWebRoot());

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
    if (runningRoot && compareVersions(currentVersion(), installed) < 0) {
      return { state: "installed", installed: currentVersion(), version: installed };
    }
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
    if (versionOf(staging) !== manifest.version) {
      throw new Error("версия файлов не совпадает с описанием обновления");
    }

    fs.rmSync(finalDir, { recursive: true, force: true });
    fs.renameSync(staging, finalDir);
    fs.writeFileSync(
      `${pointerFile()}.new`,
      JSON.stringify({ version: manifest.version, at: new Date().toISOString() }),
    );
    fs.renameSync(`${pointerFile()}.new`, pointerFile());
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
  activateWebRoot,
  currentVersion,
  compareVersions,
  checkForUpdate,
  unpack,
};

async function readLimited(response, limit) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("пустой ответ сервера");
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new Error("превышен допустимый размер обновления");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, bytes);
}
