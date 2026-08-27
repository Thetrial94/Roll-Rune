// Копирует статическую сборку сайта (site/out) внутрь настольного приложения.
import { cp, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, "..", "site", "out");
const target = path.join(here, "app");

try {
  await stat(source);
} catch {
  console.error(
    `Не найдена сборка сайта: ${source}\n` +
      "Сначала выполните в папке site: OUTPUT_MODE=export npx next build"
  );
  process.exit(1);
}

await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true });
console.log(`Статика скопирована: ${source} → ${target}`);
