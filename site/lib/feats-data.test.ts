/**
 * Классовые особенности: они выдаются мастером повышения уровня сами, и если
 * класса нет в справочнике — игрок молча не получает ничего. Поэтому здесь
 * проверяется полнота, а у следопыта и изобретателя — ещё и уровни по книге.
 */

import { describe, expect, it } from "vitest";
import {
  allFeats,
  classFeatsByClass,
  getFeatsByIds,
  classFeaturesByClass,
  generalFeats,
  heritageToRaceName,
  raceFeatsByRace,
  skillFeats,
} from "@/lib/feats-data";
import { CLASSES_DATA, RACES_DATA } from "@/lib/character-data";
import {
  classList as classListCapitalized,
  classFeatsByClass as classFeatsByClassCapitalized,
} from "@/lib/feats-data-extended";
import { classList, classHpByClass, classProficiencies } from "@/lib/feats-data";
import { CLASS_PLAY_TIPS } from "@/lib/class-tips-data";
import { CLASSES } from "@/lib/validation";

describe("классовые особенности", () => {
  it("есть у каждого играбельного класса", () => {
    const без = CLASSES_DATA.filter(
      (c) => !classFeaturesByClass[c.name.toLowerCase()]?.length,
    ).map((c) => c.name);
    expect(без, без.join(", ")).toHaveLength(0);
  });

  it("у каждой особенности есть уровень, название и действие", () => {
    for (const [cls, features] of Object.entries(classFeaturesByClass)) {
      for (const feature of features) {
        expect(feature.level, `${cls}: ${feature.name}`).toBeGreaterThanOrEqual(1);
        expect(feature.level, `${cls}: ${feature.name}`).toBeLessThanOrEqual(20);
        expect(feature.name.trim(), cls).toBeTruthy();
        expect(feature.effect.trim(), `${cls}: ${feature.name}`).toBeTruthy();
      }
    }
  });

  it("особенности идут по возрастанию уровня", () => {
    for (const [cls, features] of Object.entries(classFeaturesByClass)) {
      const levels = features.map((f) => f.level);
      expect([...levels].sort((a, b) => a - b), cls).toEqual(levels);
    }
  });

  /**
   * Таблицы классов сверены с Archives of Nethys. Проверяем не текст, а
   * расстановку: именно она была переврана — прежний следопыт получал
   * бесследный шаг на третьем уровне вместо пятого.
   */
  it("следопыт получает своё на тех уровнях, что в книге", () => {
    const byLevel = new Map<number, string[]>();
    for (const f of classFeaturesByClass["следопыт"]) {
      byLevel.set(f.level, [...(byLevel.get(f.level) ?? []), f.name]);
    }
    expect([...byLevel.keys()]).toEqual([1, 3, 5, 7, 9, 11, 13, 15, 17, 19]);
    expect(byLevel.get(1)!.join(" ")).toContain("Hunt Prey");
    expect(byLevel.get(1)!.join(" ")).toContain("Hunter's Edge");
    expect(byLevel.get(5)!.join(" ")).toContain("Trackless Step");
    expect(byLevel.get(9)!.join(" ")).toContain("Nature's Edge");
    expect(byLevel.get(17)!.join(" ")).toContain("Masterful Hunter");
    expect(byLevel.get(19)!.join(" ")).toContain("Swift Prey");
  });

  it("изобретатель получает своё на тех уровнях, что в книге", () => {
    const byLevel = new Map<number, string[]>();
    for (const f of classFeaturesByClass["изобретатель"]) {
      byLevel.set(f.level, [...(byLevel.get(f.level) ?? []), f.name]);
    }
    expect([...byLevel.keys()]).toEqual([1, 3, 5, 7, 9, 11, 13, 15, 17, 19]);
    expect(byLevel.get(1)!.join(" ")).toContain("Innovation");
    expect(byLevel.get(1)!.join(" ")).toContain("Overdrive");
    expect(byLevel.get(1)!.join(" ")).toContain("Explode");
    expect(byLevel.get(3)!.join(" ")).toContain("Reconfigure");
    expect(byLevel.get(19)!.join(" ")).toContain("Infinite Invention");
  });

  it("на первом уровне класс что-то даёт — иначе мастер повышения пуст", () => {
    for (const [cls, features] of Object.entries(classFeaturesByClass)) {
      expect(features.some((f) => f.level === 1), cls).toBe(true);
    }
  });
});

describe("общие черты и черты навыков", () => {
  const byName = (feats: { englishName?: string }[]) =>
    new Set(feats.map((f) => f.englishName));

  it("общие черты — ровно те, что есть во второй редакции", () => {
    const names = byName(generalFeats);
    for (const real of [
      "Toughness",
      "Fleet",
      "Incredible Initiative",
      "Adopted Ancestry",
      "Armor Proficiency",
      "Breath Control",
      "Canny Acumen",
      "Diehard",
      "Fast Recovery",
      "Feather Step",
      "Ride",
      "Shield Block",
      "Weapon Proficiency",
      "Ancestral Paragon",
      "Untrained Improvisation",
      "Expeditious Search",
      "Incredible Investiture",
    ]) {
      expect(names.has(real), real).toBe(true);
    }
    expect(generalFeats).toHaveLength(17);
  });

  it("черт из первой редакции не осталось", () => {
    const all = byName([...generalFeats, ...skillFeats]);
    // Эти названия — из Pathfinder первой редакции либо выдуманы; во второй
    // редакции их нет, и предлагать их при повышении нельзя.
    for (const alien of [
      "Skill Focus",
      "Powerful Charge",
      "Endurance",
      "Investigator",
      "Combat Reflexes",
      "Improved Initiative",
      "Iron Will",
      "Lightning Reflexes",
      "Greater Toughness",
      "Titan Wielder",
      "Student of the Sacred",
    ]) {
      expect(all.has(alien), alien).toBe(false);
    }
  });

  it("черты навыков не уходят выше пятнадцатого уровня", () => {
    // В книге черты навыков заканчиваются на пятнадцатом: всё, что стояло
    // выше, было выдумано.
    const выше = skillFeats.filter((f) => f.level > 15).map((f) => f.englishName);
    expect(выше, выше.join(", ")).toHaveLength(0);
  });

  it("уровни черт навыков — нечётные ступени книги", () => {
    const допустимые = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    for (const feat of skillFeats) {
      expect(допустимые.has(feat.level), `${feat.englishName}: ${feat.level}`).toBe(true);
    }
  });

  it("названия не повторяются", () => {
    const names = [...generalFeats, ...skillFeats].map((f) => f.englishName);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("изобретатель вернулся в создание персонажа", () => {
  it("класс есть в выборе", () => {
    expect(CLASSES_DATA.map((c) => c.name)).toContain("Изобретатель");
  });

  it("классовые черты есть на первом и каждом чётном уровне", () => {
    // Класс прятали ровно потому, что этого не было: мастеру повышения нечего
    // было предложить на чётных уровнях.
    const byLevel = new Map<number, number>();
    for (const f of classFeatsByClass["изобретатель"]) {
      byLevel.set(f.level, (byLevel.get(f.level) ?? 0) + 1);
    }
    const expected = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
    expect([...byLevel.keys()].sort((a, b) => a - b)).toEqual(expected);
    for (const level of expected) {
      expect(byLevel.get(level), `уровень ${level}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("черты взяты из книги, а не из ремастера", () => {
    const byName = new Map(
      classFeatsByClass["изобретатель"].map((f) => [f.englishName, f]),
    );
    // В ремастере «Обратная разработка» просит обученное Ремесло, в книге —
    // экспертное; расхождение видно только по требованию.
    expect(byName.get("Reverse Engineer")?.level).toBe(2);
    expect(byName.has("Megaton Strike")).toBe(true);
    expect(byName.has("Full Automation")).toBe(true);
    expect(byName.size).toBe(46);
  });

  it("каждый класс приложения умеет предложить классовую черту", () => {
    for (const cls of CLASSES_DATA) {
      const feats = classFeatsByClass[cls.name.toLowerCase()] ?? [];
      expect(feats.length, cls.name).toBeGreaterThan(0);
    }
  });
});

describe("расовые черты", () => {
  it("есть у каждой играбельной расы", () => {
    const без = RACES_DATA.filter((r) => {
      const key = heritageToRaceName[r.name.toLowerCase()];
      return !key || !raceFeatsByRace[key]?.length;
    }).map((r) => r.name);
    expect(без, без.join(", ")).toHaveLength(0);
  });

  it("у каждой расы есть выбор на первом уровне", () => {
    for (const race of RACES_DATA) {
      const key = heritageToRaceName[race.name.toLowerCase()];
      const первые = raceFeatsByRace[key].filter((f) => f.level === 1);
      expect(первые.length, race.name).toBeGreaterThan(0);
    }
  });

  it("расовые черты приходят только на 1, 5, 9, 13 и 17 уровнях", () => {
    const книжные = new Set([1, 5, 9, 13, 17]);
    for (const [race, feats] of Object.entries(raceFeatsByRace)) {
      for (const feat of feats) {
        expect(книжные.has(feat.level), `${race}: ${feat.englishName} (${feat.level})`).toBe(
          true,
        );
      }
    }
  });

  it("названия внутри расы не повторяются", () => {
    for (const [race, feats] of Object.entries(raceFeatsByRace)) {
      const names = feats.map((f) => f.englishName);
      expect(new Set(names).size, race).toBe(names.length);
    }
  });
});

describe("уровень черты навыка задаётся владением", () => {
  /**
   * Во второй редакции черта навыка открывается не «когда-нибудь», а вместе с
   * нужным рангом владения: изучено — на первом уровне, эксперт — на втором,
   * мастер — на седьмом, легенда — на пятнадцатом. Поэтому уровень черты
   * выводится из её же требования, и расхождение — всегда ошибка данных.
   */
  const РАНГ: Record<string, number> = {
    изучено: 1,
    эксперт: 2,
    мастер: 7,
    легенда: 15,
  };

  it("уровень совпадает с требуемым владением", () => {
    const плохие: string[] = [];
    for (const feat of skillFeats) {
      const m = /Требование:[^.]*?\((изучено|эксперт|мастер|легенда)\)/.exec(feat.effect);
      if (!m) continue;
      if (РАНГ[m[1]] !== feat.level) {
        плохие.push(`${feat.englishName}: ${feat.level} при «${m[1]}»`);
      }
    }
    expect(плохие, плохие.join("; ")).toHaveLength(0);
  });

  it("других уровней у черт навыков не бывает", () => {
    const чужие = skillFeats
      .filter((f) => ![1, 2, 7, 15].includes(f.level))
      .map((f) => `${f.englishName} (${f.level})`);
    expect(чужие, чужие.join(", ")).toHaveLength(0);
  });

  it("на каждой ступени владения есть что выбрать", () => {
    for (const level of [1, 2, 7, 15]) {
      expect(
        skillFeats.filter((f) => f.level === level).length,
        `уровень ${level}`,
      ).toBeGreaterThan(5);
    }
  });
});

describe("ключи черт", () => {
  it("не повторяются: иначе в указателе останется одна из двух", () => {
    // «Звериный спутник» есть и у следопыта, и у друида; пока ключ был общим,
    // на листе черта могла подписаться чужим классом.
    const ids = allFeats.map((f) => f.id);
    const повторы = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect([...new Set(повторы)], повторы.join(", ")).toHaveLength(0);
  });

  it("старый ключ без приставки всё ещё находится", () => {
    // У заведённых персонажей записан прежний ключ — он не должен пропасть.
    const [found] = getFeatsByIds(["animal-companion"]);
    expect(found?.englishName).toBe("Animal Companion");
  });

  it("незнакомый ключ просто пропускается", () => {
    expect(getFeatsByIds(["выдумка"])).toHaveLength(0);
  });
});

describe("классовые черты", () => {
  it("приходят только на книжных уровнях", () => {
    const книжные = new Set([1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
    const чужие = allFeats
      .filter((f) => f.type === "class" && !книжные.has(f.level))
      .map((f) => `${f.englishName} (${f.level})`);
    expect(чужие, чужие.join(", ")).toHaveLength(0);
  });

  it("у каждой черты указан свой класс", () => {
    const без = allFeats
      .filter((f) => f.type === "class" && !f.className)
      .map((f) => f.englishName);
    expect(без, без.join(", ")).toHaveLength(0);
  });

  it("у каждого класса есть выбор на первом уровне", () => {
    for (const cls of Object.keys(classFeatsByClass)) {
      const первые = classFeatsByClass[cls].filter((f) => f.level === 1);
      expect(первые.length, cls).toBeGreaterThan(0);
    }
  });

  it("у всякой черты есть действующий текст", () => {
    const пустые = allFeats
      .filter((f) => f.effect.trim().length < 20)
      .map((f) => f.englishName);
    expect(пустые, пустые.join(", ")).toHaveLength(0);
  });
});

/**
 * Класс живёт в шести списках сразу, и заводили изобретателя по частям: сперва
 * особенности и портрет, потом выбор инновации, черты — только сегодня. Пока
 * один список отставал, класс приходилось прятать целиком. Проверка держит все
 * шесть вместе.
 */
describe("каждый класс заведён во всех списках", () => {
  const keys = CLASSES.map((c) => c.toLowerCase());

  it("списки классов совпадают по составу", () => {
    expect([...classList].sort()).toEqual([...keys].sort());
    expect(
      [...classListCapitalized].map((c) => c.toLowerCase()).sort(),
    ).toEqual([...keys].sort());
    expect(CLASSES_DATA.map((c) => c.name.toLowerCase()).sort()).toEqual(
      [...keys].sort(),
    );
  });

  it("у каждого есть хиты, владения, черты, особенности и совет по игре", () => {
    for (const key of keys) {
      expect(classHpByClass[key], `${key}: хиты`).toBeGreaterThan(0);
      expect(classProficiencies[key], `${key}: владения`).toBeTruthy();
      expect(classFeaturesByClass[key]?.length, `${key}: особенности`).toBeGreaterThan(0);
      expect(classFeatsByClass[key]?.length, `${key}: черты`).toBeGreaterThan(0);
      expect(CLASS_PLAY_TIPS[key], `${key}: совет`).toBeTruthy();
    }
  });

  it("оба справочника черт отдают один и тот же набор", () => {
    for (const key of keys) {
      const lower = classFeatsByClass[key] ?? [];
      const upper =
        classFeatsByClassCapitalized[
          key.charAt(0).toUpperCase() + key.slice(1)
        ] ?? [];
      expect(upper.length, key).toBe(lower.length);
    }
  });
});
