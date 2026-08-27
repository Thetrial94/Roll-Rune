import { describe, expect, it } from "vitest";
import {
  degreeOfSuccess,
  rollParty,
  summarizeRolls,
  type RollTarget,
} from "./hidden-rolls";

describe("степень успеха", () => {
  it("обычные степени", () => {
    expect(degreeOfSuccess(25, 15, 10)).toBe("criticalSuccess");
    expect(degreeOfSuccess(15, 15, 10)).toBe("success");
    expect(degreeOfSuccess(14, 15, 10)).toBe("failure");
    expect(degreeOfSuccess(5, 15, 10)).toBe("criticalFailure");
  });

  it("двадцатка поднимает степень на ступень", () => {
    // Сам по себе провал, но натуральная двадцатка делает его успехом.
    expect(degreeOfSuccess(14, 15, 20)).toBe("success");
    expect(degreeOfSuccess(15, 15, 20)).toBe("criticalSuccess");
  });

  it("единица опускает степень на ступень", () => {
    expect(degreeOfSuccess(15, 15, 1)).toBe("failure");
    expect(degreeOfSuccess(14, 15, 1)).toBe("criticalFailure");
  });

  it("за крайние степени не выходит", () => {
    expect(degreeOfSuccess(40, 15, 20)).toBe("criticalSuccess");
    expect(degreeOfSuccess(1, 30, 1)).toBe("criticalFailure");
  });
});

describe("бросок за партию", () => {
  const party: RollTarget[] = [
    { id: "m1", name: "Мираэль", modifier: 7 },
    { id: "m2", name: "Ксандр", modifier: 3 },
  ];

  it("складывает кость с модификатором", () => {
    const outcomes = rollParty(party, () => 12);
    expect(outcomes.map((o) => o.total)).toEqual([19, 15]);
    expect(outcomes.map((o) => o.die)).toEqual([12, 12]);
  });

  it("без сложности степень не считается", () => {
    expect(rollParty(party, () => 10)[0].degree).toBeNull();
  });

  it("со сложностью считает степень каждому", () => {
    const outcomes = rollParty(party, () => 10, 17);
    expect(outcomes[0].degree).toBe("success");
    expect(outcomes[1].degree).toBe("failure");
  });

  it("значение кости зажимается в 1..20", () => {
    expect(rollParty(party, () => 99)[0].die).toBe(20);
    expect(rollParty(party, () => -5)[0].die).toBe(1);
  });

  it("строка для журнала перечисляет всех", () => {
    const outcomes = rollParty(party, () => 10, 17);
    const line = summarizeRolls("perception", outcomes, 17);
    expect(line).toContain("восприятие");
    expect(line).toContain("против КС 17");
    expect(line).toContain("Мираэль 17");
    expect(line).toContain("Ксандр 13");
  });

  it("без сложности строка короче", () => {
    const line = summarizeRolls("stealth", rollParty(party, () => 10), null);
    expect(line).not.toContain("против КС");
    expect(line).toContain("скрытность");
  });
});
