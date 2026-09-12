import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { autoPortraitKey, raceKey, classKey } from "@/lib/character-portrait";
import { artGender } from "@/lib/token-art-gender";
import { RACES, HERITAGE_NAMES, CLASSES } from "@/lib/validation";

/**
 * Задание художнику на лица по полу.
 *
 * Список не выписывается руками: он вычисляется из набора — сочетания, где
 * подбор выдаёт лицо не того пола. Документ обязан совпадать с ним ровно.
 * Нарисовали лицо — оно уходит и из нехватки, и из задания.
 *
 * Прежнее задание держалось на числе, которое я посчитал однажды и записал в
 * текст: «56 штук». Оно было неверным — я забыл класс Изобретатель и не считал
 * играбельными лешего и кошку-человека, — и заметить это было нечем.
 */
const DOC = "../../docs/TOKEN-PROMPTS-GENDER-74.md";

/** Сочетания, где подбор берёт лицо не того пола. */
function missing(): string[] {
  const folk = [...RACES, ...HERITAGE_NAMES];
  const out: string[] = [];
  for (const f of folk) {
    for (const c of CLASSES) {
      for (const g of ["male", "female"] as const) {
        const key = autoPortraitKey({ heritage: f, characterClass: c, gender: g });
        if (!(key && artGender(key) === g)) {
          out.push(`${raceKey(f)}-${classKey(c)}-${g[0]}`);
        }
      }
    }
  }
  return out;
}

describe("задание на лица по полу", () => {
  const doc = readFileSync(new URL(DOC, import.meta.url), "utf8");
  const blocks = [
    ...doc.matchAll(/^### `folk-([a-z-]+-[mf])` — [^\n]*\n\n```\n([\s\S]*?)\n```/gm),
  ];

  it("промпт есть ровно на те лица, которых не хватает", () => {
    const need = missing().sort();
    expect(blocks.map((b) => b[1]).sort()).toEqual(need);
  });

  it("в промпте назван тот пол, что в ключе", () => {
    // Ключ и текст задают пол порознь, и разойтись они могут молча: файл
    // ляжет под именем `-m`, а на картинке будет женщина.
    const wrong = blocks
      .filter(([, key, body]) => {
        const want = key.endsWith("-m") ? "man" : "woman";
        const first = body.match(/\b(man|woman)\b/)?.[1];
        return first !== want;
      })
      .map(([, key]) => key);
    expect(wrong).toEqual([]);
  });

  it("фон прозрачный и размер книжный", () => {
    const bad = blocks
      .filter(([, , body]) =>
        !body.includes("transparent background") || !body.includes("square 512x512"))
      .map(([, key]) => key);
    expect(bad).toEqual([]);
  });

  it("двух одинаковых промптов нет", () => {
    const bodies = blocks.map((b) => b[2]);
    expect(new Set(bodies).size).toBe(bodies.length);
  });
});
