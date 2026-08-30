/**
 * Упаковка статики приложения в один файл обновления.
 *
 * Настольная программа состоит из двух частей: оболочки Electron (сто с лишним
 * мегабайт, меняется редко) и самого приложения — статики из `site/out`
 * (десяток мегабайт, меняется каждый выпуск). Пересылать ради правки кнопки
 * всю оболочку архивом на семь кусков — бессмысленно, поэтому статика едет
 * отдельно: сервер отдаёт её одним файлом, программа скачивает и подменяет
 * у себя.
 *
 * Формат нарочно свой и предельно простой, чтобы распаковщик в оболочке
 * обошёлся без зависимостей (в собранную программу node_modules не попадает):
 *
 *   gzip( [4 байта: длина заголовка] [заголовок JSON] [файлы подряд] )
 *
 * Заголовок — массив {path, size} в том же порядке, что и байты следом.
 * Ни ссылок, ни прав доступа, ни каталогов: только обычные файлы, каталоги
 * создаются при распаковке. Отсюда и отсутствие подводных камней tar
 * (длинные имена, разные диалекты, символические ссылки).
 */

import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
const outDir = process.argv[3];

if (!root || !outDir) {
  console.error("Использование: node pack-web.mjs <каталог со статикой> <куда положить>");
  process.exit(1);
}

/**
 * Черновик страницы для перехода без перезагрузки: Next кладёт рядом с каждой
 * страницей `.txt` с той же начинкой. В настольной программе он не нужен —
 * без него переход просто грузит страницу целиком, а это ровно то же самое,
 * что делает оболочка при запуске. Полторы тысячи таких файлов весят почти
 * мегабайт, а обновление должно помещаться в ответ сервера.
 *
 * Признак — соседний `.html` с тем же именем: свои текстовые файлы (лицензия,
 * например) такого соседа не имеют и остаются на месте.
 */
function isRoutePayload(dir, rel) {
  if (!rel.endsWith(".txt")) return false;
  if (path.basename(rel).startsWith("__next.")) return true;
  return fs.existsSync(path.join(dir, rel.slice(0, -4) + ".html"));
}

/** Все файлы каталога с путями относительно него, в устойчивом порядке. */
function listFiles(dir, prefix = "") {
  const entries = fs.readdirSync(path.join(dir, prefix), { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  const files = [];
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    // `updates/` — это сам файл обновления, случайно оставшийся в public от
    // прошлой сборки. Внутрь обновления он попасть не должен: иначе каждая
    // сборка носит в себе предыдущую и растёт вдвое.
    if (rel === "updates") continue;
    if (entry.isFile() && isRoutePayload(dir, rel)) continue;
    if (entry.isDirectory()) {
      files.push(...listFiles(dir, rel));
    } else if (entry.isFile()) {
      files.push(rel);
    }
  }
  return files;
}

const version = JSON.parse(
  fs.readFileSync(path.join(root, "version.json"), "utf8"),
).web;

if (!version) {
  console.error("В version.json нет поля web — нечего выкладывать.");
  process.exit(1);
}

const files = listFiles(root);
const manifest = [];
const chunks = [];

for (const rel of files) {
  const data = fs.readFileSync(path.join(root, rel));
  manifest.push({ path: rel, size: data.length });
  chunks.push(data);
}

const header = Buffer.from(JSON.stringify(manifest), "utf8");
const length = Buffer.alloc(4);
length.writeUInt32BE(header.length, 0);

const packed = gzipSync(Buffer.concat([length, header, ...chunks]), { level: 9 });

fs.mkdirSync(outDir, { recursive: true });
const bundleName = "web.rnr";
fs.writeFileSync(path.join(outDir, bundleName), packed);

/**
 * Обновление режется на части.
 *
 * Сервер живёт в бессерверном контейнере, а тот отдаёт ответ не больше
 * нескольких мегабайт: как только обновление переросло этот предел, скачивание
 * стало отвечать 502, и программа перестала обновляться вовсе. Части по два
 * мегабайта проходят всегда, сколько бы картинок ни добавилось потом.
 *
 * Целый файл при этом остаётся: старые сборки умеют качать только его.
 */
const PART_BYTES = 2 * 1024 * 1024;
const parts = [];
for (let offset = 0; offset < packed.length; offset += PART_BYTES) {
  const name = `${bundleName}.${String(parts.length + 1).padStart(3, "0")}`;
  fs.writeFileSync(path.join(outDir, name), packed.subarray(offset, offset + PART_BYTES));
  parts.push(name);
}

const sha256 = createHash("sha256").update(packed).digest("hex");

fs.writeFileSync(
  path.join(outDir, "latest.json"),
  JSON.stringify(
    {
      version,
      file: bundleName,
      parts,
      bytes: packed.length,
      sha256,
      files: files.length,
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  ) + "\n",
);

console.log(
  `Обновление собрано: версия ${version}, файлов ${files.length}, ` +
    `${(packed.length / 1024 / 1024).toFixed(1)} МБ, частей ${parts.length}`,
);
