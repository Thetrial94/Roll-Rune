import { describe, it, expect } from "vitest";

import { shopData } from "./data";
import { armorSpeedPenalty, findArmor } from "./pf2e-armor";
import { effectiveSpeed } from "./models";
import { getSpeedBreakdown } from "./stat-breakdowns";
import type { Pf2eCharacter } from "./models";

function hero(over: Partial<Pf2eCharacter> = {}): Pf2eCharacter {
  return {
    speed: 25,
    strength: 14,
    armorType: "",
    featSpeedBonus: 0,
    ...over,
  } as Pf2eCharacter;
}

describe("броня первой редакции убрана из магазина", () => {
  it("полосатого доспеха и эльфийской кольчуги в каталоге нет", () => {
    const slugs = shopData.map((i) => i.slug);
    expect(slugs).not.toContain("banded-mail");
    expect(slugs).not.toContain("elven-chain");
  });

  it("в каталоге по-прежнему сотня предметов", () => {
    expect(shopData.length).toBeGreaterThanOrEqual(100);
  });

  it("у кого они уже в инвентаре — считаются как раньше", () => {
    // Записи остались в таблице брони: иначе такой персонаж молча потерял бы
    // бонус к КД и штрафы.
    expect(findArmor("Полосатый доспех")?.acBonus).toBe(5);
    expect(findArmor("Эльфийская кольчуга")?.acBonus).toBe(2);
  });
});

describe("штраф скорости от брони", () => {
  it("без брони скорость не меняется", () => {
    expect(effectiveSpeed(hero())).toBe(25);
  });

  it("лёгкая броня скорости не отнимает", () => {
    expect(effectiveSpeed(hero({ armorType: "Кожаный доспех" }))).toBe(25);
  });

  it("средняя броня при слабой Силе отнимает пять футов", () => {
    expect(armorSpeedPenalty("Кольчатый доспех", 10)).toBe(5);
    expect(effectiveSpeed(hero({ armorType: "Кольчатый доспех", strength: 10 })))
      .toBe(20);
  });

  it("Сила по требованию доспеха убирает штраф средней брони", () => {
    expect(armorSpeedPenalty("Кольчатый доспех", 16)).toBe(0);
    expect(effectiveSpeed(hero({ armorType: "Кольчатый доспех", strength: 16 })))
      .toBe(25);
  });

  it("тяжёлая броня отнимает десять футов, а при нужной Силе — пять", () => {
    expect(armorSpeedPenalty("Латы", 10)).toBe(10);
    expect(armorSpeedPenalty("Латы", 18)).toBe(5);
    expect(effectiveSpeed(hero({ armorType: "Латы", strength: 18 }))).toBe(20);
  });

  it("самодельная броня скорость не трогает", () => {
    expect(armorSpeedPenalty("Доспех из чешуи дракона", 10)).toBe(0);
  });

  it("ниже нуля скорость не опускается", () => {
    expect(effectiveSpeed(hero({ speed: 5, armorType: "Латы", strength: 10 })))
      .toBe(0);
  });

  it("бонус от черт складывается со штрафом брони", () => {
    // Народная скорость 25, черта дала +5, латы при Силе 18 отнимают 5.
    const c = hero({
      speed: 30,
      featSpeedBonus: 5,
      armorType: "Латы",
      strength: 18,
    });
    expect(effectiveSpeed(c)).toBe(25);
  });
});

describe("расшифровка скорости", () => {
  it("без черт и брони — одна строка", () => {
    const b = getSpeedBreakdown(hero());
    expect(b.lines).toHaveLength(1);
    expect(b.total).toBe("25 фт");
  });

  it("броня попадает в расшифровку отдельной строкой", () => {
    const b = getSpeedBreakdown(
      hero({ armorType: "Латы", strength: 10, speed: 25 }),
    );
    expect(b.total).toBe("15 фт");
    expect(b.lines.map((l) => l.label)).toContain("Броня (Латы)");
    expect(b.lines.find((l) => l.label === "Броня (Латы)")?.value).toBe("−10 фт");
  });
});

describe("невероятное движение монаха", () => {
  const monk = (level: number, armorType = "") =>
    hero({ characterClass: "Монах", level, armorType, strength: 12 });

  it("до третьего уровня прибавки нет", () => {
    expect(effectiveSpeed(monk(1))).toBe(25);
    expect(effectiveSpeed(monk(2))).toBe(25);
  });

  it("растёт по книге: +10 с третьего и по +5 каждые четыре уровня", () => {
    expect(effectiveSpeed(monk(3))).toBe(35);
    expect(effectiveSpeed(monk(6))).toBe(35);
    expect(effectiveSpeed(monk(7))).toBe(40);
    expect(effectiveSpeed(monk(11))).toBe(45);
    expect(effectiveSpeed(monk(15))).toBe(50);
    expect(effectiveSpeed(monk(19))).toBe(55);
    expect(effectiveSpeed(monk(20))).toBe(55);
  });

  it("в броне прибавки нет — это движение без доспеха", () => {
    expect(effectiveSpeed(monk(11, "Кожаный доспех"))).toBe(25);
  });

  it("другим классам ничего не достаётся", () => {
    expect(
      effectiveSpeed(hero({ characterClass: "Воин", level: 11 })),
    ).toBe(25);
  });
});
