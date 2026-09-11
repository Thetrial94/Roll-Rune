import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { TOKEN_ART_KEYS } from "@/lib/token-art";
import { TOKEN_ART_GENDER } from "@/lib/token-art-gender";

const DIR = "public/tokens";

/**
 * Один портрет — один файл.
 *
 * В наборе жили пятнадцать пар побайтно одинаковых картинок: у народа и у того
 * же народа с ремеслом («Человек» и «Человек, волшебник») лежала одна и та же
 * генерация. В галерее выбора они стояли двумя строками, а на карте были
 * неотличимы; и каждая такая пара ехала в телефонную сборку дважды.
 *
 * Побеждает при этом ключ народа, а не ключ с ремеслом: на него смотрит
 * карточка народа в справочнике и на нём же держится цепочка подбора
 * (`folk-эльф-следопыт` → `folk-эльф` → `hero-следопыт`). Ключ с ремеслом —
 * копия, и без неё персонаж просто проваливается на ту же самую картинку.
 */
describe("набор портретов", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".webp"));

  it("одинаковых файлов нет", () => {
    const seen = new Map<string, string[]>();
    for (const f of files) {
      const hash = createHash("md5").update(readFileSync(join(DIR, f))).digest("hex");
      const list = seen.get(hash) ?? [];
      list.push(f.replace(/\.webp$/, ""));
      seen.set(hash, list);
    }
    const pairs = [...seen.values()].filter((v) => v.length > 1);
    expect(pairs).toEqual([]);
  });

  it("список в коде совпадает с содержимым папки", () => {
    const onDisk = files.map((f) => f.replace(/\.webp$/, "")).sort();
    expect([...TOKEN_ART_KEYS].sort()).toEqual(onDisk);
  });
});

/**
 * Семнадцать портретов нарисованы на белом, и в круге на карте они выглядят
 * наклейкой. Промпты на перерисовку лежат в `docs/TOKEN-PROMPTS-REDRAW-17.md`;
 * тест держит список и документ в согласии, чтобы перерисованное не потерялось
 * и чтобы в промптах не осталось ключа, которого уже нет.
 */
describe("портреты на перерисовку", () => {
  const doc = readFileSync("../docs/TOKEN-PROMPTS-REDRAW-17.md", "utf8");
  const keys = [...doc.matchAll(/^### `([a-z0-9-]+)`/gm)].map((m) => m[1]);

  it("в документе семнадцать промптов", () => {
    expect(keys).toHaveLength(17);
    expect(new Set(keys).size).toBe(17);
  });

  it("все ключи есть в наборе — иначе перерисованное ляжет мимо", () => {
    expect(keys.filter((k) => !TOKEN_ART_KEYS.includes(k))).toEqual([]);
  });
});

/**
 * Проверки в обратную сторону для набора портретов.
 *
 * 11 сентября в набор легла новая классовая серия: сорок портретов заменили
 * прежние, а прежние переехали в варианты (`folk-dwarf-fighter-2`). Такой
 * переезд задевает три файла сразу — картинки, список ключей и карту пола, —
 * и разъехаться они могут молча: подбор просто перестанет находить лицо или
 * выдаст женщине бородатого дварфа.
 */
describe("портреты, список и карта пола не разъезжаются", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".webp"));

  it("пол не указан для картинки, которой нет", () => {
    const keys = new Set(TOKEN_ART_KEYS);
    const orphans = Object.keys(TOKEN_ART_GENDER).filter((k) => !keys.has(k));
    expect(orphans, "в карте пола ключ, под который нет файла").toEqual([]);
  });

  it("все портреты одного размера", () => {
    // Размер читается из заголовка webp: у обычного файла он в чанке «VP8 »,
    // у файла с прозрачностью — в «VP8X». Новая серия прозрачная, старая нет,
    // поэтому разбирать надо оба вида.
    const size = (name: string): [number, number] => {
      const b = readFileSync(join(DIR, name));
      const chunk = b.toString("ascii", 12, 16);
      if (chunk === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
      if (chunk === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      throw new Error(`${name}: незнакомый вид webp «${chunk}»`);
    };
    const wrong = files
      .map((f) => [f, size(f)] as const)
      .filter(([, [w, h]]) => w !== 256 || h !== 256)
      .map(([f, [w, h]]) => `${f} ${w}×${h}`);
    expect(wrong, "портрет не 256×256 — сорвалась подготовка").toEqual([]);
  });
});
