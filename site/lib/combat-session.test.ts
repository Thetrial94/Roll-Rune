import { describe, expect, it } from "vitest";
import { multipleAttackPenalty } from "@/lib/combat-session";

describe("штраф за серию атак и ловкое оружие", () => {
  it("обычным оружием −5 и −10", () => {
    expect(multipleAttackPenalty(0, "Длинный меч")).toBe(0);
    expect(multipleAttackPenalty(1, "Длинный меч")).toBe(5);
    expect(multipleAttackPenalty(2, "Длинный меч")).toBe(10);
    expect(multipleAttackPenalty(3, "Длинный меч")).toBe(10);
  });

  it("ловким оружием −4 и −8", () => {
    // Кинжал и короткий меч — ловкое оружие: серия им дешевле.
    expect(multipleAttackPenalty(1, "Кинжал")).toBe(4);
    expect(multipleAttackPenalty(2, "Кинжал")).toBe(8);
    expect(multipleAttackPenalty(3, "Кинжал")).toBe(8);
  });

  it("без названия оружия считаем по общему правилу", () => {
    expect(multipleAttackPenalty(1)).toBe(5);
    expect(multipleAttackPenalty(2)).toBe(10);
  });
});
