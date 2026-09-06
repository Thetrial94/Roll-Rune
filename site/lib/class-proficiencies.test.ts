import { describe, expect, it } from "vitest";
import { getClassSaveProficiencies } from "@/lib/class-proficiencies";
import { CLASSES } from "@/lib/validation";
import { spellDc } from "@/lib/spellcasting";

/** Классы приложения в том виде, в каком их знает таблица владений. */
const CLASS_KEYS = CLASSES.map((c) => c.toLowerCase());

const CASTERS = ["бард", "волшебник", "друид", "жрец", "чародей"];

describe("владения классов", () => {
  it("у каждого класса приложения есть своя таблица", () => {
    // Неизвестный класс подставляет таблицу следопыта, поэтому пропажу видно
    // только сравнением: если у класса числа следопыта, таблицы у него нет.
    const ranger = getClassSaveProficiencies("следопыт", 13);
    const suspicious = CLASS_KEYS.filter((c) => {
      if (c === "следопыт") return false;
      const own = getClassSaveProficiencies(c, 13);
      return JSON.stringify(own) === JSON.stringify(ranger);
    });
    expect(suspicious).toEqual([]);
  });

  it("КС класса и КС заклинаний — разные трассы", () => {
    // Раньше они были свалены в одну: у боевых классов КС класса начинался
    // экспертом, а у заклинателей вместо КС класса стояло заклинательство.
    for (const c of CLASS_KEYS) {
      const first = getClassSaveProficiencies(c, 1);
      expect(first.classDc, `${c}: КС класса на 1 уровне`).toBe("trained");
      if (CASTERS.includes(c)) {
        expect(first.spellDc, `${c}: заклинательство на 1`).toBe("trained");
        expect(
          getClassSaveProficiencies(c, 20).classDc,
          `${c}: КС класса не растёт без черт`,
        ).toBe("trained");
      } else {
        expect(first.spellDc, `${c}: незаклинатель`).toBe("untrained");
      }
    }
  });

  it("заклинательство растёт по книге: 7 / 15 / 19", () => {
    for (const c of ["бард", "волшебник", "друид", "чародей"]) {
      expect(getClassSaveProficiencies(c, 6).spellDc, c).toBe("trained");
      expect(getClassSaveProficiencies(c, 7).spellDc, c).toBe("expert");
      expect(getClassSaveProficiencies(c, 15).spellDc, c).toBe("master");
      expect(getClassSaveProficiencies(c, 19).spellDc, c).toBe("legendary");
    }
    // Жрец растёт доктринами: эксперт на 11, мастер на 19, легенды нет.
    // Жрец растёт доктриной, а не общей лестницей: у капеллана 11 и 19,
    // у затворника 7 / 15 / 19.
    const warpriest = { "cleric-doctrine": "doctrine-warpriest" };
    const cloistered = { "cleric-doctrine": "doctrine-cloistered" };
    expect(getClassSaveProficiencies("жрец", 10, warpriest).spellDc).toBe(
      "trained",
    );
    expect(getClassSaveProficiencies("жрец", 11, warpriest).spellDc).toBe(
      "expert",
    );
    expect(getClassSaveProficiencies("жрец", 19, warpriest).spellDc).toBe(
      "master",
    );
    expect(getClassSaveProficiencies("жрец", 7, cloistered).spellDc).toBe(
      "expert",
    );
    expect(getClassSaveProficiencies("жрец", 19, cloistered).spellDc).toBe(
      "legendary",
    );
  });

  it("КС заклинаний волшебника растёт с уровнем", () => {
    // Числа для Интеллекта +4: на 1 уровне 10+4+3, на 7 — уже эксперт.
    const at = (level: number) =>
      spellDc(level, 4, getClassSaveProficiencies("волшебник", level).spellDc);
    expect(at(1)).toBe(17);
    expect(at(7)).toBe(25);
    expect(at(20)).toBe(42);
    expect(at(20)).toBeGreaterThan(at(1));
  });

  it("КС класса боевых растёт именными особенностями", () => {
    expect(getClassSaveProficiencies("воин", 10).classDc).toBe("trained");
    expect(getClassSaveProficiencies("воин", 11).classDc).toBe("expert");
    expect(getClassSaveProficiencies("воин", 19).classDc).toBe("master");
    expect(getClassSaveProficiencies("монах", 9).classDc).toBe("expert");
    expect(getClassSaveProficiencies("монах", 17).classDc).toBe("master");
    expect(getClassSaveProficiencies("следопыт", 9).classDc).toBe("expert");
    expect(getClassSaveProficiencies("следопыт", 17).classDc).toBe("master");
  });
});
