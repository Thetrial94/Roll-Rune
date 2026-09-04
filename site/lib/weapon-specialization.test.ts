import { describe, expect, it } from "vitest";
import {
  weaponSpecializationDamage,
  specializationLevels,
} from "@/lib/weapon-specialization";
import { classFeaturesByClass } from "@/lib/feats-data";

describe("специализация оружия", () => {
  it("до уровня получения прибавки нет", () => {
    expect(weaponSpecializationDamage("Воин", 6, "expert")).toBe(0);
    expect(weaponSpecializationDamage("Волшебник", 12, "expert")).toBe(0);
  });

  it("прибавка зависит от владения именно этим оружием", () => {
    expect(weaponSpecializationDamage("Воин", 7, "untrained")).toBe(0);
    expect(weaponSpecializationDamage("Воин", 7, "trained")).toBe(0);
    expect(weaponSpecializationDamage("Воин", 7, "expert")).toBe(2);
    expect(weaponSpecializationDamage("Воин", 7, "master")).toBe(3);
    expect(weaponSpecializationDamage("Воин", 7, "legendary")).toBe(4);
  });

  it("улучшенная специализация удваивает прибавку", () => {
    expect(weaponSpecializationDamage("Воин", 15, "expert")).toBe(4);
    expect(weaponSpecializationDamage("Воин", 15, "master")).toBe(6);
    expect(weaponSpecializationDamage("Воин", 20, "legendary")).toBe(8);
  });

  it("у заклинателей только базовая и с 13 уровня", () => {
    expect(weaponSpecializationDamage("Волшебник", 13, "expert")).toBe(2);
    expect(weaponSpecializationDamage("Волшебник", 20, "legendary")).toBe(4);
  });

  it("класс без особенности ничего не получает", () => {
    expect(weaponSpecializationDamage("Кузнец", 20, "legendary")).toBe(0);
    expect(weaponSpecializationDamage(undefined, 20, "legendary")).toBe(0);
  });

  it("уровни совпадают со справочником классовых особенностей", () => {
    // Таблица прибавки и справочник особенностей — два источника об одном и
    // том же. Если они разойдутся, персонаж увидит особенность на листе, а
    // урон не изменится.
    for (const [className, features] of Object.entries(classFeaturesByClass)) {
      const spec = features.find((f) =>
        f.name.includes("Специализация оружия (Weapon Specialization)"),
      );
      const greater = features.find((f) =>
        f.name.includes("Улучшенная специализация оружия"),
      );
      const table = specializationLevels(className);
      if (!spec) {
        expect(table, `${className}: особенности нет, а в таблице есть`).toBe(
          null,
        );
        continue;
      }
      expect(table?.specialization, `${className}: уровень специализации`).toBe(
        spec.level,
      );
      expect(table?.greater ?? null, `${className}: уровень улучшенной`).toBe(
        greater ? greater.level : null,
      );
    }
  });
});
