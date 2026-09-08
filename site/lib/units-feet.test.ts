/**
 * Единицы измерения: в правилах только футы.
 *
 * Приложение считало и рисовало в футах — лист персонажа («25 фт»), карты
 * (клетка пять футов), стол, дальномер, — а тексты черт, спутников, предметов
 * и состояний были написаны в метрах: «в пределах 9 м», «конус 4,5 м»,
 * «штраф −1,5 метра к Скорости». Одни и те же правила говорили на двух языках
 * сразу, и игрок за столом должен был переводить в уме, чтобы понять, достаёт
 * ли конус до соседней клетки.
 *
 * Тексты переведены обратно в футы книги. Тест сторожит границу: любое новое
 * число в метрах в справочных данных — это возврат к двум языкам.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** «9 метров», «1,5 метра» — длинная форма. */
const METRES_LONG = /\d+(?:[.,]\d+)?\s*метр\w*/g;
/** «9 м», «−1,5 м» — короткая форма; «м» не должно быть началом слова. */
const METRES_SHORT = /\d+(?:[.,]\d+)?\s*м(?![а-яёА-ЯЁ0-9])/g;

const LIB = join(process.cwd(), "lib");
/** Сам сторож не проверяется: в его пояснении метры стоят как пример. */
const SELF = "units-feet.test.ts";

function scan(pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const file of readdirSync(LIB)) {
    if (!file.endsWith(".ts") || file === SELF) continue;
    const text = readFileSync(join(LIB, file), "utf8");
    text.split("\n").forEach((line, index) => {
      for (const match of line.matchAll(pattern)) {
        hits.push(`${file}:${index + 1}: ${match[0]}`);
      }
    });
  }
  return hits;
}

describe("единицы измерения", () => {
  it("длинная форма метров нигде не осталась", () => {
    expect(scan(METRES_LONG)).toEqual([]);
  });

  it("короткая форма метров нигде не осталась", () => {
    expect(scan(METRES_SHORT)).toEqual([]);
  });

  it("расстояния в футах кратны пяти — кроме шага в два фута", () => {
    const odd: string[] = [];
    for (const file of readdirSync(LIB)) {
      if (!file.endsWith(".ts") || file === SELF) continue;
      const text = readFileSync(join(LIB, file), "utf8");
      text.split("\n").forEach((line, index) => {
        for (const match of line.matchAll(/(\d+)\s*фут\w*/g)) {
          const feet = parseInt(match[1], 10);
          if (feet !== 2 && feet % 5 !== 0) {
            odd.push(`${file}:${index + 1}: ${match[0]}`);
          }
        }
      });
    }
    expect(odd).toEqual([]);
  });
});
