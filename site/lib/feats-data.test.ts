/**
 * Классовые особенности: они выдаются мастером повышения уровня сами, и если
 * класса нет в справочнике — игрок молча не получает ничего. Поэтому здесь
 * проверяется полнота, а у следопыта и изобретателя — ещё и уровни по книге.
 */

import { describe, expect, it } from "vitest";
import { classFeaturesByClass } from "@/lib/feats-data";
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
