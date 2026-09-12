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
  const doc = readFileSync("../docs/TOKEN-PROMPTS-REDRAW.md", "utf8");
  const keys = [...doc.matchAll(/^### `([a-z0-9-]+)`/gm)].map((m) => m[1]);

  it("промпт есть ровно на те портреты, что остались непрозрачными", () => {
    // Список на перерисовку не выписывается руками: он и есть LIGHT_BACKED.
    // Раньше здесь стояло «в документе семнадцать промптов» — число, которое
    // ничего не знало о наборе: восемь непрозрачных портретов в него не попали
    // вовсе, и о них никто бы не вспомнил.
    const need = LIGHT_BACKED.map((f) => f.replace(/\.webp$/, "")).sort();
    expect(keys.slice().sort()).toEqual(need);
  });

  it("все ключи есть в наборе — иначе перерисованное ляжет мимо", () => {
    expect(keys.filter((k) => !TOKEN_ART_KEYS.includes(k))).toEqual([]);
  });

  it("во всех промптах фон прозрачный", () => {
    // 12 сентября владелец заметил, что в прежней редакции я просил тёмный фон.
    // Он был задуман, пока набор был непрозрачным, и устарел в тот же день,
    // когда фон сняли: такой портрет не снять задним числом — заливка берёт
    // только ровное чёрное.
    const blocks = [...doc.matchAll(/^### `([a-z0-9-]+)`[^\n]*\n\n(?:[^\n]*\n\n)?```\n([\s\S]*?)\n```/gm)];
    expect(blocks).toHaveLength(keys.length);
    const wrong = blocks
      .filter(([, , body]) => !body.includes("transparent background"))
      .map(([, key]) => key);
    expect(wrong, "промпт просит не прозрачный фон").toEqual([]);
    const dark = blocks
      .filter(([, , body]) => body.includes("dark atmospheric background"))
      .map(([, key]) => key);
    expect(dark, "остался старый тёмный фон").toEqual([]);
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
/**
 * Портреты со светлым или живописным фоном: чёрного квадрата за ними нет, и
 * снимать нечего. Список закрытый — новый портрет либо прозрачный, либо его
 * нужно сюда вписать руками, объяснив почему.
 */
const LIGHT_BACKED = [
  "basilisk.webp",
  "big-boss-goblin.webp",
  "boggard-cultist.webp",
  "boggard-dreadknot.webp",
  "boggard-scout.webp",
  "boggard-swampseer.webp",
  "boggard-warrior.webp",
  "bugbear-prowler.webp",
  "bugbear-tormentor.webp",
  "folk-tiefling-wizard-2.webp",
  "folk-tiefling-wizard-3.webp",
  "frost-giant.webp",
  "goblin-commando.webp",
  "goblin-get-gang.webp",
  "goblin-rabble.webp",
  "goblin-warrior.webp",
  "harpy.webp",
  "hill-giant.webp",
  "npc-bandit-2.webp",
  "npc-bandit-chief.webp",
  "npc-bandit-woman.webp",
  "npc-bandit.webp",
  "npc-guard-woman.webp",
  "npc-guard.webp",
  "stone-giant.webp",
];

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
  it("фон снят у всех, кроме светлых", () => {
    const opaque = files.filter((name) => {
      const b = readFileSync(join(DIR, name));
      // Прозрачность в webp бывает только у расширенного вида «VP8X», и её
      // отмечает бит 0x10 в байте флагов.
      if (b.toString("ascii", 12, 16) !== "VP8X") return true;
      return (b.readUInt8(20) & 0x10) === 0;
    });
    expect(opaque.sort()).toEqual(LIGHT_BACKED.slice().sort());
  });
});
