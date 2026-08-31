/**
 * Классовые особенности: они выдаются мастером повышения уровня сами, и если
 * класса нет в справочнике — игрок молча не получает ничего. Поэтому здесь
 * проверяется полнота, а у следопыта и изобретателя — ещё и уровни по книге.
 */

import { describe, expect, it } from "vitest";
import { classFeaturesByClass, generalFeats, skillFeats } from "@/lib/feats-data";
import { CLASSES_DATA } from "@/lib/character-data";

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

describe("изобретатель спрятан из создания персонажа", () => {
  it("класса нет в выборе", () => {
    expect(CLASSES_DATA.map((c) => c.name)).not.toContain("Изобретатель");
  });

  it("но данные класса на месте: заведённые персонажи не ломаются", () => {
    expect(classFeaturesByClass["изобретатель"]?.length).toBeGreaterThan(0);
  });
});
