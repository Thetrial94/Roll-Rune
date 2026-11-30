// Копирует статическую сборку сайта (site/out) внутрь настольного приложения.
//
// Черновики страниц (`.txt` рядом с каждым `.html`) не берём: они нужны для
// перехода без перезагрузки, а оболочка и так грузит страницу целиком. Полторы
// тысячи таких файлов — это девятнадцать мегабайт в готовой программе и почти
// мегабайт в обновлении, которое должно помещаться в ответ сервера.
import { cp, rm, stat, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isRoutePayload } from "../site/scripts/static-files.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, "..", "site", "out");
const target = path.join(here, "app");

try {
  for (const name of ["index.html", "version.json"]) {
    if (!(await stat(path.join(source, name))).isFile()) throw new Error("incomplete export");
  }
} catch {
  console.error(
    `Не найдена сборка сайта: ${source}\n` +
      "Сначала выполните в папке site: OUTPUT_MODE=export npx next build"
  );
  process.exit(1);
}

await rm(target, { recursive: true, force: true });
await cp(source, target, {
  recursive: true,
  filter: (from) => from !== path.join(source, "updates") && !isRoutePayload(from),
});

let files = 0;
async function count(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) await count(path.join(dir, entry.name));
    else files += 1;
  }
}
await count(target);

console.log(`Статика скопирована: ${source} → ${target} (файлов ${files})`);
