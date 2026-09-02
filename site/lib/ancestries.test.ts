import { describe, it, expect } from "vitest";

import {
  ANCESTRY_NAMES,
  HERITAGES,
  splitAncestry,
  formatAncestry,
  featKeysFor,
  heritagesFor,
  isHeritageName,
} from "./ancestries";
import {
  heritageToRaceName,
  raceFeatsByRace,
  raceList as raceListLower,
} from "./feats-data";
import { raceFeatsByRace as raceFeatsByRaceName } from "./feats-data-extended";
import { RACES } from "./validation";
import {
  RACES_DATA,
  CLASSES_DATA,
  COMBINATION_COMMENTS,
} from "./character-data";

describe("народы и наследия", () => {
  it("наследий среди народов нет", () => {
    for (const heritage of HERITAGES) {
      expect(ANCESTRY_NAMES, heritage.name).not.toContain(heritage.name);
      expect(RACES as readonly string[], heritage.name).not.toContain(
        heritage.name,
      );
    }
  });

  it("список создания совпадает с народами", () => {
    expect([...RACES].sort()).toEqual([...ANCESTRY_NAMES].sort());
    expect(RACES_DATA.map((r) => r.name).sort()).toEqual(
      [...ANCESTRY_NAMES].sort(),
    );
  });

  it("у каждого наследия есть непустой набор черт", () => {
    for (const h of HERITAGES) {
      expect(
        (raceFeatsByRace[h.featKey] ?? []).length,
        `${h.name} → ${h.featKey}`,
      ).toBeGreaterThan(0);
    }
  });

  it("полуэльф и полуорк доступны только человеку", () => {
    const human = heritagesFor("Человек").map((h) => h.name);
    expect(human).toContain("Полуэльф");
    expect(human).toContain("Полуорк");

    const elf = heritagesFor("Эльф").map((h) => h.name);
    expect(elf).not.toContain("Полуэльф");
    // Универсальные наследия доступны любому народу.
    expect(elf).toContain("Аасимар");
    expect(elf).toContain("Тифлинг");
  });
});

describe("персонажи, заведённые до разделения", () => {
  it("полуэльф разбирается на человека и наследие", () => {
    const split = splitAncestry({ heritage: "Полуэльф" });
    expect(split.ancestry).toBe("Человек");
    expect(split.heritage).toBe("Полуэльф");
    // Народ выведен, а не задан игроком — это должно быть видно.
    expect(split.inferred).toBe(true);
  });

  it("тифлинг тоже разбирается, но народ у него угадан", () => {
    const split = splitAncestry({ heritage: "Тифлинг" });
    expect(split.ancestry).toBe("Человек");
    expect(split.heritage).toBe("Тифлинг");
    expect(split.inferred).toBe(true);
  });

  it("обычный народ не трогается", () => {
    const split = splitAncestry({ heritage: "Дварф" });
    expect(split.ancestry).toBe("Дварф");
    expect(split.heritage).toBeNull();
    expect(split.inferred).toBe(false);
  });

  it("новая схема: народ и наследие лежат раздельно", () => {
    const split = splitAncestry({
      heritage: "Дварф",
      versatileHeritage: "Аасимар",
    });
    expect(split.ancestry).toBe("Дварф");
    expect(split.heritage).toBe("Аасимар");
    expect(split.inferred).toBe(false);
  });

  it("подпись читается человеком", () => {
    expect(formatAncestry({ heritage: "Дварф" })).toBe("Дварф");
    expect(
      formatAncestry({ heritage: "Дварф", versatileHeritage: "Аасимар" }),
    ).toBe("Дварф · аасимар");
    expect(formatAncestry({ heritage: "Полуэльф" })).toBe("Человек · полуэльф");
  });
});

describe("наборы черт предка", () => {
  it("полуэльфу открыты и человеческие черты, и полуэльфийские", () => {
    const keys = featKeysFor({ heritage: "Полуэльф" }, heritageToRaceName);
    expect(keys).toContain("люди");
    expect(keys).toContain("полуэльфы");
  });

  it("дварф-аасимар берёт дварфийские и небесные", () => {
    const keys = featKeysFor(
      { heritage: "Дварф", versatileHeritage: "Аасимар" },
      heritageToRaceName,
    );
    expect(keys).toContain("дварфы");
    expect(keys).toContain("аазимары");
  });

  it("без наследия набор один", () => {
    const keys = featKeysFor({ heritage: "Эльф" }, heritageToRaceName);
    expect(keys).toEqual(["эльфы"]);
  });

  it("каждый ключ ведёт к непустому набору", () => {
    for (const ancestry of ANCESTRY_NAMES) {
      for (const h of [null, ...heritagesFor(ancestry).map((x) => x.name)]) {
        const keys = featKeysFor(
          { heritage: ancestry, versatileHeritage: h ?? undefined },
          heritageToRaceName,
        );
        expect(keys.length, `${ancestry}/${h}`).toBeGreaterThan(0);
        for (const k of keys) {
          expect(
            (raceFeatsByRace[k] ?? []).length,
            `${ancestry}/${h} → ${k}`,
          ).toBeGreaterThan(0);
        }
      }
    }
  });

  it("наследие узнаётся по имени в любом регистре", () => {
    expect(isHeritageName("тифлинг")).toBe(true);
    expect(isHeritageName("ТИФЛИНГ")).toBe(true);
    expect(isHeritageName("Дварф")).toBe(false);
  });
});

describe("народы согласованы во всех таблицах", () => {
  it("у каждого народа с чертами есть место в списке фильтра", () => {
    // Лешие однажды выпали именно так: черты были, а в raceList их не было,
    // и в справочнике развития народ было не выбрать.
    for (const key of Object.keys(raceFeatsByRace)) {
      expect(raceListLower, `нет в raceList: ${key}`).toContain(key);
    }
  });

  it("ни один набор черт не лежит под ключом undefined", () => {
    // Народ, забытый в таблице перевода ключей, складывался сюда молча.
    expect(Object.keys(raceFeatsByRaceName)).not.toContain("undefined");
  });

  it("у каждого играбельного народа есть комментарий на каждый класс", () => {
    // Без комментария срабатывает заглушка вида «Кошка-человек-Воин —
    // отличная комбинация!»: заметно и читается плохо.
    for (const race of RACES_DATA) {
      const comments = COMBINATION_COMMENTS[race.name] ?? {};
      for (const cls of CLASSES_DATA) {
        expect(
          comments[cls.name],
          `${race.name} + ${cls.name}`,
        ).toBeTruthy();
      }
    }
  });
});
