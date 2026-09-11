import { describe, it, expect } from "vitest";
import { strikesFrom } from "@/lib/combat-strikes";
import { computeRangedAttack } from "@/lib/attack-utils";
import type { Pf2eAttack } from "@/lib/models";

/**
 * Удары на боевом экране.
 *
 * Обход интерфейса 11 сентября показал на боевом экране две одинаковые строки
 * «Кулак» подряд — одну обычную, другую с признаком «метательная». Кулак не
 * метают: в PF2e у безоружной атаки признака «метательное» нет, и дальней
 * атаки без оружия не бывает вовсе. Печатный набор эту двойню уже вычищал
 * отдельной проверкой — симптом лечили, причину нет.
 *
 * Рядом нашлось второе: на экран уходил только первый удар каждого рода, и
 * персонаж с мечом, луком и кинжалом видел в бою два удара из трёх.
 */
const attack = (name: string, bonus = 10): Pf2eAttack => ({
  name,
  bonus,
  damage: "1к8+4",
  traits: "",
});
const EMPTY: Pf2eAttack = { name: "", bonus: 0, damage: "", traits: "" };

describe("удары боевого экрана", () => {
  it("показывает все удары, а не первый", () => {
    const strikes = strikesFrom({
      meleeAttacks: [attack("Длинный меч"), attack("Кинжал", 12)],
      rangedAttacks: [attack("Короткий лук", 9)],
    });
    expect(strikes.map((s) => s.name)).toEqual([
      "Длинный меч",
      "Кинжал",
      "Короткий лук",
    ]);
  });

  it("пустые строки листа в бой не попадают", () => {
    // Лист держит по три строки на род, чтобы было куда писать. Кнопка без
    // названия на боевом экране не значит ничего.
    const strikes = strikesFrom({
      meleeAttacks: [attack("Булава"), EMPTY, EMPTY],
      rangedAttacks: [EMPTY, EMPTY, EMPTY],
    });
    expect(strikes.map((s) => s.name)).toEqual(["Булава"]);
  });

  it("дальние удары помечены, ближние — нет", () => {
    const strikes = strikesFrom({
      meleeAttacks: [attack("Булава")],
      rangedAttacks: [attack("Праща", 8)],
    });
    expect(strikes.find((s) => s.name === "Булава")?.ranged).toBeUndefined();
    expect(strikes.find((s) => s.name === "Праща")?.ranged).toBe(true);
  });

  it("один и тот же удар в обоих списках рисуется один раз", () => {
    const strikes = strikesFrom({
      meleeAttacks: [attack("Кинжал")],
      rangedAttacks: [attack("Кинжал")],
    });
    expect(strikes).toHaveLength(1);
  });

  it("удар с тем же именем, но другими числами — отдельная строка", () => {
    // Два кинжала в разных руках с разным бонусом — законный случай.
    const strikes = strikesFrom({
      meleeAttacks: [attack("Кинжал", 12), attack("Кинжал", 8)],
      rangedAttacks: [],
    });
    expect(strikes).toHaveLength(2);
  });

  it("без списков экран не падает", () => {
    expect(strikesFrom({})).toEqual([]);
    expect(strikesFrom({ meleeAttacks: null, rangedAttacks: 7 })).toEqual([]);
  });
});

describe("безоружная атака не бывает дальней", () => {
  const character = {
    characterClass: "Воин",
    level: 5,
    strength: 18,
    dexterity: 12,
    weaponProficiencies: [],
  };
  const NO_BONUSES = {
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
  };

  it("без снаряжения дальнего удара нет", () => {
    expect(computeRangedAttack(character, null, [], NO_BONUSES)).toBeNull();
  });

  it("дальнее гнездо пусто — дальнего удара нет", () => {
    const equipment = { slots: { ranged: null } } as never;
    expect(computeRangedAttack(character, equipment, [], NO_BONUSES)).toBeNull();
  });
});
