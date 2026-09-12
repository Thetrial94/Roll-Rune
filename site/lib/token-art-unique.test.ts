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

  /**
   * Чёрный квадрат за портретом сняли 11 сентября заливкой от кромки
   * (`scripts/token_backdrop.py`), и то же снятие встроено в подготовку
   * набора. Проверка держит это на месте: повторный ввоз картинок без снятия
   * вернул бы квадраты молча — на карте в круге их не видно.
   *
   * Названы поимённо те, у кого фон светлый или живописный: там заливка
   * съела бы бледную кожу и волосы, и им нужен не вырез, а перерисовка.
   */
  it("фон снят у всех до единого", () => {
    /*
     * Путь: 11 сентября чёрный квадрат снят заливкой у 440 портретов, и 25
     * остались непрозрачными — у них фон был светлый или живописный, и заливке
     * не за что зацепиться. Их перерисовали в два захода, 11 и 14, и 12
     * сентября непрозрачных не осталось вовсе.
     *
     * Здесь больше нет списка исключений. Пока он был, проверка описывала
     * набор; теперь она от него требует.
     */
    const opaque = files.filter((name) => {
      const b = readFileSync(join(DIR, name));
      // Прозрачность в webp бывает только у расширенного вида «VP8X», и её
      // отмечает бит 0x10 в байте флагов.
      if (b.toString("ascii", 12, 16) !== "VP8X") return true;
      return (b.readUInt8(20) & 0x10) === 0;
    });
    expect(opaque.sort(), "портрет с непрозрачным фоном").toEqual([]);
  });
});
