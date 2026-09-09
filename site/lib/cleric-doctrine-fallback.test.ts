import { describe, it, expect } from "vitest";
import { getClassSaveProficiencies } from "@/lib/class-proficiencies";
import { getProficiencyBonus } from "@/lib/models";

/**
 * Жрец без выбранной доктрины — это незаполненный лист, а не жрец без
 * заклинательства. Проверяем, что числа у него книжные, а не нулевые.
 */
describe("жрец без доктрины", () => {
  it("считается как затворник", () => {
    for (const level of [1, 3, 7, 11, 15, 19, 20]) {
      const none = getClassSaveProficiencies("жрец", level, null);
      const cloistered = getClassSaveProficiencies("жрец", level, {
        "cleric-doctrine": "doctrine-cloistered",
      });
      expect(none).toEqual(cloistered);
    }
  });

  it("заклинательство растёт, а не стоит на изученном", () => {
    expect(getClassSaveProficiencies("жрец", 6, null).spellDc).toBe("trained");
    expect(getClassSaveProficiencies("жрец", 7, null).spellDc).toBe("expert");
    expect(getClassSaveProficiencies("жрец", 15, null).spellDc).toBe("master");
    expect(getClassSaveProficiencies("жрец", 19, null).spellDc).toBe("legendary");
  });

  it("КС заклинаний двадцатого уровня уже не занижен", () => {
    const rank = getClassSaveProficiencies("жрец", 20, null).spellDc;
    // 10 + уровень + бонус ранга + Мудрость: у легенды бонус владения 28.
    expect(getProficiencyBonus(20, rank)).toBe(28);
  });

  it("выбранная доктрина капеллана по-прежнему сильнее умолчания", () => {
    const war = getClassSaveProficiencies("жрец", 1, {
      "cleric-doctrine": "doctrine-warpriest",
    });
    expect(war.fortitude).toBe("expert");
    expect(getClassSaveProficiencies("жрец", 1, null).fortitude).toBe("trained");
  });

  it("на другие классы откат не действует", () => {
    expect(getClassSaveProficiencies("воин", 20, null).spellDc).toBe("untrained");
    expect(getClassSaveProficiencies("бард", 19, null).spellDc).toBe("legendary");
  });
});
