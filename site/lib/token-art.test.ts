/**
 * Портреты фишек: что рисуется в круге и откуда берётся ключ.
 */

import { describe, expect, it } from "vitest";
import {
  TOKEN_ART_KEYS,
  artForCreature,
  hasTokenArt,
  tokenArtGallery,
  CREATURE_ART_ALIASES,
  tokenArtLabel,
  tokenArtUrl,
  tokenImageUrl,
} from "@/lib/token-art";
import { BESTIARY_CREATURES, BESTIARY_HAZARDS } from "@/lib/bestiary-data";

describe("набор портретов", () => {
  it("непустой и без повторов", () => {
    expect(TOKEN_ART_KEYS.length).toBeGreaterThan(0);
    expect(new Set(TOKEN_ART_KEYS).size).toBe(TOKEN_ART_KEYS.length);
  });

  it("ключи существ совпадают с бестиарием — иначе фишка из боя не найдёт себя", () => {
    const known = new Set(BESTIARY_CREATURES.map((c) => c.id));
    const strangers = TOKEN_ART_KEYS.filter(
      (key) =>
        !key.startsWith("npc-") &&
        !key.startsWith("folk-") &&
        !key.startsWith("hero-") &&
        !key.startsWith("beast-") &&
        !key.startsWith("foe-") &&
        !known.has(key),
    );
    expect(strangers, strangers.join(", ")).toHaveLength(0);
  });

  it("у каждого портрета человеческое название, а не ключ", () => {
    for (const key of TOKEN_ART_KEYS) {
      const label = tokenArtLabel(key);
      expect(label, key).toBeTruthy();
      expect(label, key).not.toBe(key);
    }
  });

  it("чужой ключ портретом не считается", () => {
    expect(hasTokenArt("goblin-warrior")).toBe(true);
    expect(hasTokenArt("дракон-которого-нет")).toBe(false);
    expect(hasTokenArt(null)).toBe(false);
    expect(tokenArtUrl("дракон-которого-нет")).toBe("");
  });

  it("адрес портрета ведёт в набор сборки", () => {
    expect(tokenArtUrl("goblin-warrior")).toContain("/tokens/goblin-warrior.webp");
  });
});

describe("что рисуется на фишке", () => {
  it("своя картинка мастера главнее набора", () => {
    const url = tokenImageUrl({ avatar: "data:image/png;base64,AAA", art: "goblin-warrior" });
    expect(url).toBe("data:image/png;base64,AAA");
  });

  it("без своей картинки берётся портрет из набора", () => {
    expect(tokenImageUrl({ art: "goblin-warrior" })).toContain("goblin-warrior");
  });

  it("без того и другого рисовать нечего — останется кружок с буквой", () => {
    expect(tokenImageUrl({})).toBe("");
    expect(tokenImageUrl({ avatar: null, art: null })).toBe("");
  });
});

describe("портрет по записи бестиария", () => {
  it("существо с портретом получает его само", () => {
    expect(artForCreature("goblin-warrior")).toBe("goblin-warrior");
  });

  it("существо без портрета остаётся без него, и это не ошибка", () => {
    // Ловушки в бестиарии тоже записи, но лиц у них нет и не будет.
    expect(artForCreature("pit-trap")).toBeNull();
    expect(artForCreature(null)).toBeNull();
  });

  it("портрет есть у каждого существа бестиария", () => {
    // Оговорки про ловушки здесь больше нет, и она была лишней с самого начала:
    // ловушки лежат в своём массиве `BESTIARY_HAZARDS`, и под прежнее исключение
    // по имени не попадало ни одно существо. Проверка теперь без изъятий.
    const без = BESTIARY_CREATURES.filter((c) => !artForCreature(c.id)).map(
      (c) => c.id,
    );
    expect(без, без.join(", ")).toHaveLength(0);
  });

  it("ловушкам портрет не полагается", () => {
    for (const hazard of BESTIARY_HAZARDS) {
      expect(artForCreature(hazard.id), hazard.id).toBeNull();
    }
  });

  it("замена не подсовывает чужое лицо тому, у кого есть своё", () => {
    // 12 сентября список замен опустел: всем двадцати пяти существам нарисовали
    // свои лица. Устаревшая запись ничего не сломала бы — свой ключ проверяется
    // первым, — но читающий этот файл поверил бы, что феникс всё ещё ястреб.
    const лишние = Object.keys(CREATURE_ART_ALIASES).filter((id) =>
      hasTokenArt(id),
    );
    expect(лишние, "у существа есть свой портрет, а замена всё ещё указана").toEqual([]);
  });
});

describe("галерея выбора", () => {
  it("люди идут первыми: за столом они попадаются чаще чудовищ", () => {
    const gallery = tokenArtGallery();
    const firstCreature = gallery.findIndex((item) => !item.npc);
    const lastNpc = gallery.map((item) => item.npc).lastIndexOf(true);
    if (firstCreature >= 0 && lastNpc >= 0) {
      expect(lastNpc).toBeLessThan(firstCreature);
    }
  });

  it("в галерее ровно те портреты, что есть в наборе", () => {
    expect(tokenArtGallery().map((i) => i.key).sort()).toEqual([...TOKEN_ART_KEYS].sort());
  });
});

describe("названия народов и ремёсел", () => {
  it("народ с ремеслом читается по-русски", () => {
    expect(tokenArtLabel("folk-elf-rogue")).toBe("Эльф, плут");
    expect(tokenArtLabel("folk-goblin-druid")).toBe("Гоблин, друид");
  });

  it("народы с дефисом в ключе разбираются верно", () => {
    // «half-orc» сам с дефисом: делить по первому дефису было бы ошибкой.
    expect(tokenArtLabel("folk-half-orc-barbarian")).toBe("Полуорк, варвар");
    expect(tokenArtLabel("folk-half-elf-bard")).toBe("Полуэльф, бард");
    expect(tokenArtLabel("folk-half-orc")).toBe("Полуорк");
  });

  it("противники не из бестиария названы по-человечески", () => {
    expect(tokenArtLabel("foe-lich")).toBe("Лич");
    expect(tokenArtLabel("foe-bone-knight")).toBe("Костяной рыцарь");
    expect(tokenArtLabel("foe-sea-elf")).toBe("Морской эльф");
  });

  it("лицо под пол подписано словом, а не суффиксом", () => {
    expect(tokenArtLabel("folk-aasimar-bard-f")).toBe("Аазимар, бард, женское");
    expect(tokenArtLabel("folk-elf-fighter-m")).toBe("Эльф, воин, мужское");
    expect(tokenArtLabel("folk-half-orc-cleric-m")).toBe("Полуорк, жрец, мужское");
  });

  it("второй вариант народа помечен номером", () => {
    expect(tokenArtLabel("folk-dwarf-2")).toBe("Дварф, вариант 2");
    expect(tokenArtLabel("folk-human-barbarian-2")).toBe("Человек, варвар, вариант 2");
    expect(tokenArtLabel("folk-half-orc-rogue-3")).toBe("Полуорк, плут, вариант 3");
  });

  it("класс без народа — просто ремесло", () => {
    expect(tokenArtLabel("hero-fighter")).toBe("Воин");
  });

  it("народы и ремёсла из других книг тоже читаются", () => {
    expect(tokenArtLabel("folk-leshy-alchemist")).toBe("Леший, алхимик");
    expect(tokenArtLabel("folk-lizardfolk-swashbuckler")).toBe("Ящеролюд, дуэлянт");
    expect(tokenArtLabel("folk-orc-witch")).toBe("Орк, ведьма");
  });

  it("незнакомый ключ возвращается как есть, а не пропадает", () => {
    expect(tokenArtLabel("folk-эльф-повар")).toBe("folk-эльф-повар");
  });
});
