/**
 * Палитра живёт в одном месте.
 *
 * Фирменные цвета — хвоя и медь — были рассыпаны литералами по компонентам:
 * сорок два вхождения одного только #b6dcc4, девять #6fc394, одиннадцать
 * #e99d70. Из-за этого «поправить палитру» значило обойти десяток файлов и
 * ничего не забыть, а рядом с настоящими значениями заводились двойники,
 * отличающиеся на единицу: #2e8b5c при живом --pine-500 #2d8659, #cfe8d8 при
 * --pine-100 #d4e8da, #8fbfa3 вовсе вне шкалы.
 *
 * Правило теперь такое: цвет объявляется в `app/globals.css` — в шкале, в роли
 * или в туши карты, — а компоненты зовут его по имени. Тест сторожит границу.
 *
 * Исключение одно и намеренное: карта. Мастер и игроки смотрят на одну
 * картинку, и она не должна менять цвет от того, у кого какая тема, поэтому
 * тушь карты объявлена отдельным набором и не переопределяется в тёмной.
 * Художественные цвета местности (`map-art.ts`, `map-tiles.ts`) — это рисунок,
 * а не палитра интерфейса, и под правило не попадают.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();

/** Файлы разметки, где цвет вообще может появиться. */
function uiFiles(): string[] {
  const out: string[] = [];
  const skip = new Set([
    // Рисунок местности и плиток: сотни цветов, это иллюстрация.
    "map-art.ts",
    "map-tiles.ts",
    // Сама палитра.
    "palette.test.ts",
  ]);
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (
        (name.endsWith(".tsx") || name.endsWith(".ts")) &&
        !skip.has(name)
      ) {
        out.push(full);
      }
    }
  };
  walk(join(ROOT, "components"));
  walk(join(ROOT, "app"));
  walk(join(ROOT, "lib"));
  return out;
}

/** Цвета шкалы «хвои» и «меди» — те, что обязаны приходить по имени. */
const BRAND = [
  // хвоя, светлая шкала
  "081a13", "0f3023", "164330", "1a563b", "1f6b4a", "2d8659", "4f9f73",
  "7db893", "add2b9", "d4e8da", "edf5ef",
  // хвоя, тёмная шкала
  "eaf5ee", "cee8d6", "a8d4b9", "6fc394", "3da87a", "2d8a63", "0e2b1e",
  // медь
  "2e160a", "4d2610", "6b3514", "8a4519", "b0561f", "c56531", "d97d46",
  "e99d70", "f2bfa2", "f9dfd0", "fdf2eb", "e08a4f", "d0753e", "b85f2e",
  "9a4b21", "7a3a18", "5a2810", "3a180a",
  // двойники, которых больше нет
  "2e8b5c", "cfe8d8", "b6dcc4", "8fbfa3", "123f2b",
];

describe("палитра", () => {
  it("фирменные цвета не вписаны литералами в разметку", () => {
    const found: string[] = [];
    for (const file of uiFiles()) {
      const text = readFileSync(file, "utf8");
      text.split("\n").forEach((line, index) => {
        for (const hex of BRAND) {
          const rx = new RegExp(`#${hex}`, "i");
          if (rx.test(line)) {
            found.push(`${file.slice(ROOT.length + 1)}:${index + 1}: #${hex}`);
          }
        }
      });
    }
    expect(found).toEqual([]);
  });

  it("роли ссылаются на шкалу, а не переписывают её числом", () => {
    // --primary, --accent и родня — это имена ролей. Их значение должно
    // приходить из шкалы («хвоя», «медь»), иначе шкала перестаёт быть
    // источником: правишь её, а кнопка остаётся прежнего цвета.
    const css = readFileSync(join(ROOT, "app", "globals.css"), "utf8");
    const base = css.slice(0, css.indexOf(".combat-surface"));
    const roles = [
      "--primary",
      "--accent",
      "--ring",
      "--chart-1",
      "--chart-2",
      "--chart-4",
      "--sidebar-primary",
      "--sidebar-accent",
      "--sidebar-ring",
      "--proficiency-trained-color",
      "--proficiency-master-color",
    ];
    const literal: string[] = [];
    for (const role of roles) {
      const rx = new RegExp(`^\\s*${role}:\\s*([^;]+);`, "gm");
      for (const match of base.matchAll(rx)) {
        if (!match[1].includes("var(")) {
          literal.push(`${role}: ${match[1].trim()}`);
        }
      }
    }
    expect(literal).toEqual([]);
  });

  it("боевая подложка объявляет оба набора имён", () => {
    // Подложка не наследует тему: если она переопределит только свои имена,
    // классы Tailwind возьмут цвет темы, и в светлой теме текст на тёмном
    // зелёном станет почти чёрным. Так и было.
    // Ищем именно правило, а не первое упоминание имени: в комментариях
    // «.combat-surface» встречается и раньше, и поиск по подстроке вырезал
    // кусок комментария вместо блока объявлений.
    const css = readFileSync(join(ROOT, "app", "globals.css"), "utf8");
    const start = css.search(/^\s*\.combat-surface\s*\{/m);
    expect(start, "правило .combat-surface не найдено").toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf("}", start));
    for (const token of [
      "--background",
      "--foreground",
      "--card",
      "--card-foreground",
      "--muted-foreground",
      "--primary",
      "--accent",
      "--border",
      "--destructive",
    ]) {
      expect(block, `подложка не задаёт ${token}`).toContain(`${token}:`);
    }
  });
});
