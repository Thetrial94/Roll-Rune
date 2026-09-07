import { describe, expect, it } from "vitest";
import {
  findShield,
  shieldAcBonus,
  shieldBlock,
} from "@/lib/pf2e-shields";
import {
  computeAc,
  coverAcContribution,
  shieldAcContribution,
} from "@/lib/combat-calc";

describe("щиты", () => {
  it("узнаются по строке на листе", () => {
    expect(findShield("Баклер")?.hardness).toBe(3);
    expect(findShield("деревянный щит")?.hp).toBe(12);
    expect(findShield("Тяжёлый стальной щит")?.hardness).toBe(5);
    expect(findShield("Башенный щит")?.brokenThreshold).toBe(10);
    expect(findShield("")).toBe(null);
    expect(findShield("кинжал")).toBe(null);
  });

  it("твёрдость гасит урон, остаток бьёт и по бойцу, и по щиту", () => {
    const steel = findShield("Стальной щит")!;
    const out = shieldBlock(steel, 12);
    expect(out.prevented).toBe(5);
    // Остаток 7 получает персонаж — и те же 7 получает щит.
    expect(out.damageTaken).toBe(7);
    expect(out.shieldDamage).toBe(7);
    expect(out.shieldHp).toBe(13);
    expect(out.broken).toBe(false);
  });

  it("слабый удар щит держит целиком", () => {
    const steel = findShield("Стальной щит")!;
    const out = shieldBlock(steel, 4);
    expect(out.damageTaken).toBe(0);
    expect(out.shieldDamage).toBe(0);
  });

  it("на пороге поломки щит сломан, на нуле уничтожен", () => {
    const buckler = findShield("Баклер")!;
    // Твёрдость 3, ОЗ 6, порог 3: удар в 6 оставляет щиту ровно 3.
    const first = shieldBlock(buckler, 6);
    expect(first.shieldHp).toBe(3);
    expect(first.broken).toBe(true);
    expect(first.destroyed).toBe(false);

    const second = shieldBlock(buckler, 10, first.shieldHp);
    expect(second.shieldHp).toBe(0);
    expect(second.destroyed).toBe(true);
  });

  it("сломанный щит бонуса к КД не даёт", () => {
    const wooden = findShield("Деревянный щит")!;
    expect(shieldAcBonus(wooden)).toBe(2);
    expect(shieldAcBonus(wooden, 7)).toBe(2);
    expect(shieldAcBonus(wooden, 6)).toBe(0);
    expect(shieldAcBonus(wooden, 0)).toBe(0);
  });
});

describe("сломанный щит и КД", () => {
  const hero = (over = {}) =>
    ({
      shield: "Стальной щит",
      acShield: 2,
      acBase: 10,
      acArmor: 0,
      acBonus: 0,
      armorType: "",
      dexterity: 10,
      level: 1,
      characterClass: "Воин",
      // Щит по умолчанию поднят: эти проверки про поломку, а не про действие
      // «Поднять щит» — оно проверяется отдельно ниже.
      shieldRaised: true,
      ...over,
    }) as unknown as Parameters<typeof shieldAcContribution>[0];

  it("целый щит даёт свой бонус", () => {
    expect(shieldAcContribution(hero())).toBe(2);
    expect(shieldAcContribution(hero({ shieldHp: 20 }))).toBe(2);
    expect(shieldAcContribution(hero({ shieldHp: 11 }))).toBe(2);
  });

  it("на пороге поломки и ниже бонуса нет", () => {
    expect(shieldAcContribution(hero({ shieldHp: 10 }))).toBe(0);
    expect(shieldAcContribution(hero({ shieldHp: 0 }))).toBe(0);
  });

  it("щит не из таблицы считается как есть", () => {
    expect(shieldAcContribution(hero({ shield: "Крышка от бочки" }))).toBe(2);
  });

  it("не поднятый щит бонуса не даёт", () => {
    expect(shieldAcContribution(hero({ shieldRaised: false }))).toBe(0);
    expect(shieldAcContribution(hero({ shieldRaised: undefined }))).toBe(0);
  });

  it("поднятый, но сломанный щит всё равно не защищает", () => {
    expect(
      shieldAcContribution(hero({ shieldRaised: true, shieldHp: 10 })),
    ).toBe(0);
  });
});

describe("КД целиком и поднятый щит", () => {
  const hero = (over = {}) =>
    ({
      shield: "Стальной щит",
      acShield: 2,
      acBase: 10,
      acArmor: 0,
      acBonus: 0,
      armorType: "",
      dexterity: 14,
      level: 1,
      characterClass: "Воин",
      armorProficiencies: [],
      ...over,
    }) as unknown as Parameters<typeof computeAc>[0];

  it("щит входит в КД только поднятым", () => {
    const down = computeAc(hero(), 0);
    const up = computeAc(hero({ shieldRaised: true }), 0);
    expect(up - down).toBe(2);
  });

  it("сломанный щит не добавляет КД, даже когда поднят", () => {
    const up = computeAc(hero({ shieldRaised: true, shieldHp: 10 }), 0);
    const down = computeAc(hero({ shieldHp: 10 }), 0);
    expect(up).toBe(down);
  });
});


describe("укрытие", () => {
  const hero = (over = {}) =>
    ({
      shield: "",
      acShield: 0,
      acBase: 10,
      acArmor: 0,
      acBonus: 0,
      armorType: "",
      dexterity: 10,
      level: 1,
      characterClass: "Воин",
      ...over,
    }) as unknown as Parameters<typeof coverAcContribution>[0];

  it("без действия «Укрыться» бонуса нет", () => {
    expect(coverAcContribution(hero({}))).toBe(0);
    expect(coverAcContribution(hero({ takingCover: false }))).toBe(0);
  });

  it("обычное укрытие даёт +2", () => {
    expect(coverAcContribution(hero({ takingCover: true }))).toBe(2);
    expect(
      coverAcContribution(
        hero({
          takingCover: true,
          shield: "Стальной щит",
          acShield: 2,
          shieldRaised: true,
        }),
      ),
    ).toBe(2);
  });

  it("башенный щит превращает укрытие в большое: +4", () => {
    // Core Rulebook: «Getting the higher +4 bonus requires using the Take Cover
    // action while the shield is raised».
    expect(
      coverAcContribution(
        hero({
          takingCover: true,
          shield: "Башенный щит",
          acShield: 2,
          shieldRaised: true,
        }),
      ),
    ).toBe(4);
  });

  it("неподнятый или сломанный башенный щит большого укрытия не даёт", () => {
    expect(
      coverAcContribution(
        hero({
          takingCover: true,
          shield: "Башенный щит",
          acShield: 2,
          shieldRaised: false,
        }),
      ),
    ).toBe(2);
    expect(
      coverAcContribution(
        hero({
          takingCover: true,
          shield: "Башенный щит",
          acShield: 2,
          shieldRaised: true,
          shieldHp: 10,
        }),
      ),
    ).toBe(2);
  });

  it("укрытие входит в КД", () => {
    const без = computeAc(hero({}), 0);
    const с = computeAc(hero({ takingCover: true }), 0);
    expect(с - без).toBe(2);
  });
});
