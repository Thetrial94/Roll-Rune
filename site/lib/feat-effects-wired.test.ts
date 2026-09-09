import { describe, it, expect } from "vitest";
import { effectiveSpeed } from "@/lib/models";
import { nightRestHeal, applyNightRest } from "@/lib/rest";
import { initiativeTotal } from "@/lib/perception-breakdown";
import { getSpeedBreakdown } from "@/lib/stat-breakdowns";
import type { Pf2eCharacter } from "@/lib/models";

const base = (over: Partial<Pf2eCharacter> = {}) =>
  ({
    level: 5,
    characterClass: "воин",
    strength: 12,
    dexterity: 10,
    constitution: 14,
    intelligence: 10,
    wisdom: 14,
    charisma: 10,
    speed: 25,
    perception: 0,
    initiative: 99,
    feats: [],
    skills: [],
    ...over,
  }) as unknown as Pf2eCharacter;

const dwarf = (feats: string[]) =>
  base({ armorType: "Латный доспех", feats });

/**
 * Четыре черты были записаны в наборе и ни на что не влияли. Тест держит их
 * подключёнными: без него они снова станут украшением списка.
 */
describe("постоянные эффекты черт доходят до чисел", () => {
  it("«Необременённое железо» снимает штраф скорости от брони", () => {
    expect(effectiveSpeed(dwarf([]))).toBe(15);
    expect(effectiveSpeed(dwarf(["unburdened-iron"]))).toBe(25);
  });

  it("расшифровка скорости показывает снятый штраф", () => {
    const b = getSpeedBreakdown(dwarf(["unburdened-iron"]));
    expect(b.total).toBe("25 фт");
    expect(b.lines.some((l) => l.label === "Необременённое железо")).toBe(true);
  });

  it("«Быстрое восстановление» удваивает лечение за ночь", () => {
    expect(nightRestHeal(5, 14, [])).toBe(10);
    expect(nightRestHeal(5, 14, ["fast-recovery"])).toBe(20);
    const rest = applyNightRest({
      level: 5, constitution: 14, hpCurrent: 10, hpMax: 60,
      feats: ["fast-recovery"],
    });
    expect(rest.healed).toBe(20);
  });

  it("«Невероятная инициатива» даёт +2 к инициативе", () => {
    const plain = initiativeTotal(base({ feats: [] }));
    const quick = initiativeTotal(base({ feats: ["incredible-initiative"] }));
    expect(quick - plain).toBe(2);
  });

  it("инициатива равна Вниманию, а не отдельному полю", () => {
    const c = base({ characterClass: "следопыт", wisdom: 16 });
    // следопыт 5 ур.: эксперт (4+5) + Мудрость +3 = 12
    expect(initiativeTotal(c)).toBe(12);
  });
});
