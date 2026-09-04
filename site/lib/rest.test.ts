import { describe, expect, it } from "vitest";
import { applyNightRest, nightRestHeal } from "@/lib/rest";

describe("ночной отдых", () => {
  it("лечит модификатор Телосложения за каждый уровень", () => {
    expect(nightRestHeal(5, 16)).toBe(15); // +3 × 5
    expect(nightRestHeal(1, 14)).toBe(2);
  });

  it("при слабом Телосложении лечит хотя бы по хиту за уровень", () => {
    expect(nightRestHeal(4, 8)).toBe(4);
    expect(nightRestHeal(4, 10)).toBe(4);
  });

  it("не поднимает выше максимума и снимает умирание", () => {
    const out = applyNightRest({
      level: 5,
      constitution: 16,
      hpCurrent: 0,
      hpMax: 10,
      dying: 3,
      wounded: 1,
      hpTemp: 4,
    });
    expect(out.hpCurrent).toBe(10);
    expect(out.dying).toBe(0);
    expect(out.hpTemp).toBe(0);
    expect(out.healed).toBe(10);
    // Дошёл до полных хитов — «Ранен» спадает.
    expect(out.wounded).toBe(0);
  });

  it("«Ранен» остаётся, если до полных хитов не дотянул", () => {
    const out = applyNightRest({
      level: 2,
      constitution: 12,
      hpCurrent: 5,
      hpMax: 40,
      wounded: 2,
    });
    expect(out.hpCurrent).toBe(7);
    expect(out.wounded).toBe(2);
  });
});
