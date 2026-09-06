import { describe, expect, it } from "vitest";
import { findArmor, armorSpeedPenalty } from "@/lib/pf2e-armor";
import { findShield, shieldSpeedPenalty, shieldBlock, shieldAcBonus } from "@/lib/pf2e-shields";

/**
 * Броня и щиты, сверенные с Archives of Nethys 6 сентября 2026 года
 * (`type:Item AND item_category:Armor AND source:"Core Rulebook"` и то же для
 * щитов). Числа отсюда идут в КД, штраф проверок и скорость.
 *
 * Сама таблица брони сверку прошла без единой правки — числа в ней верные.
 * Нашлось другое: костюма исследователя в таблице не было вовсе, хотя в
 * правилах это единственная одежда, которая считается бронёй (без брони, но с
 * пределом Ловкости +5); а башенный щит не замедлял владельца, хотя по книге
 * снимает 5 футов скорости.
 *
 * Требуемая Сила в книге второй редакции записана значением характеристики
 * (10, 12, 14, 16, 18), а AoN отдаёт её модификатором (+0…+4) — одно и то же.
 */
interface VerifiedArmor {
  lookup: string;
  category: string;
  acBonus: number;
  dexCap: number | null;
  checkPenalty: number;
  speedPenalty: number;
  strength: number;
  bulk: number | "L";
  book: string;
}

const ARMOR: VerifiedArmor[] = [
  { lookup: "костюм исследователя", category: "без брони", acBonus: 0, dexCap: 5, checkPenalty: 0, speedPenalty: 0, strength: 0, bulk: "L", book: "Explorer's Clothing — +0 КД, Dex +5, без штрафов, L" },
  { lookup: "стёганый доспех", category: "лёгкая", acBonus: 1, dexCap: 3, checkPenalty: 0, speedPenalty: 0, strength: 10, bulk: "L", book: "Padded Armor — +1, Dex +3, —, —, Str +0, L" },
  { lookup: "кожаный доспех", category: "лёгкая", acBonus: 1, dexCap: 4, checkPenalty: 1, speedPenalty: 0, strength: 10, bulk: 1, book: "Leather Armor — +1, Dex +4, −1, —, Str +0, 1" },
  { lookup: "клёпаная кожа", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1, book: "Studded Leather — +2, Dex +3, −1, —, Str +1, 1" },
  { lookup: "усиленный кожаный доспех", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1, book: "Studded Leather — +2, Dex +3, −1, —, Str +1, 1" },
  { lookup: "кольчужная рубаха", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1, book: "Chain Shirt — +2, Dex +3, −1, —, Str +1, 1" },
  { lookup: "шкурный доспех", category: "средняя", acBonus: 3, dexCap: 2, checkPenalty: 2, speedPenalty: 5, strength: 14, bulk: 2, book: "Hide Armor — +3, Dex +2, −2, −5 ft., Str +2, 2" },
  { lookup: "чешуйчатый доспех", category: "средняя", acBonus: 3, dexCap: 2, checkPenalty: 2, speedPenalty: 5, strength: 14, bulk: 2, book: "Scale Mail — +3, Dex +2, −2, −5 ft., Str +2, 2" },
  { lookup: "кольчатый доспех", category: "средняя", acBonus: 4, dexCap: 1, checkPenalty: 2, speedPenalty: 5, strength: 16, bulk: 2, book: "Chain Mail — +4, Dex +1, −2, −5 ft., Str +3, 2" },
  { lookup: "нагрудник", category: "средняя", acBonus: 4, dexCap: 1, checkPenalty: 2, speedPenalty: 5, strength: 16, bulk: 2, book: "Breastplate — +4, Dex +1, −2, −5 ft., Str +3, 2" },
  { lookup: "наборный доспех", category: "тяжёлая", acBonus: 5, dexCap: 1, checkPenalty: 3, speedPenalty: 10, strength: 16, bulk: 3, book: "Splint Mail — +5, Dex +1, −3, −10 ft., Str +3, 3" },
  { lookup: "полулатный доспех", category: "тяжёлая", acBonus: 5, dexCap: 1, checkPenalty: 3, speedPenalty: 10, strength: 16, bulk: 3, book: "Half Plate — +5, Dex +1, −3, −10 ft., Str +3, 3" },
  { lookup: "латный доспех", category: "тяжёлая", acBonus: 6, dexCap: 0, checkPenalty: 3, speedPenalty: 10, strength: 18, bulk: 4, book: "Full Plate — +6, Dex +0, −3, −10 ft., Str +4, 4" },
];

interface VerifiedShield {
  lookup: string;
  acBonus: number;
  hardness: number;
  hp: number;
  brokenThreshold: number;
  speedPenalty: number;
  book: string;
}

const SHIELDS: VerifiedShield[] = [
  { lookup: "баклер", acBonus: 1, hardness: 3, hp: 6, brokenThreshold: 3, speedPenalty: 0, book: "Buckler — КД +1, твёрдость 3, ОЗ 6, порог 3" },
  { lookup: "деревянный щит", acBonus: 2, hardness: 3, hp: 12, brokenThreshold: 6, speedPenalty: 0, book: "Wooden Shield — КД +2, твёрдость 3, ОЗ 12, порог 6" },
  { lookup: "стальной щит", acBonus: 2, hardness: 5, hp: 20, brokenThreshold: 10, speedPenalty: 0, book: "Steel Shield — КД +2, твёрдость 5, ОЗ 20, порог 10" },
  { lookup: "башенный щит", acBonus: 2, hardness: 5, hp: 20, brokenThreshold: 10, speedPenalty: 5, book: "Tower Shield — КД +2 (+4 с Укрытием), твёрдость 5, ОЗ 20, порог 10, −5 футов" },
];

describe("броня сверена с книгой", () => {
  for (const a of ARMOR) {
    it(`${a.lookup}: ${a.book}`, () => {
      const found = findArmor(a.lookup);
      expect(found, `брони «${a.lookup}» нет в таблице`).toBeTruthy();
      expect(found!.category, "категория").toBe(a.category);
      expect(found!.acBonus, "бонус к КД").toBe(a.acBonus);
      expect(found!.dexCap, "предел Ловкости").toBe(a.dexCap);
      expect(found!.checkPenalty, "штраф проверки").toBe(a.checkPenalty);
      expect(found!.speedPenalty, "штраф скорости").toBe(a.speedPenalty);
      expect(found!.strength, "требуемая Сила").toBe(a.strength);
      expect(found!.bulk, "вес").toBe(a.bulk);
    });
  }

  it("сильный носитель не получает штрафа скорости", () => {
    // Правило книги: при Силе не ниже требуемой штраф скорости уменьшается на
    // 5 футов (а штраф проверки не применяется вовсе).
    expect(armorSpeedPenalty("Латный доспех", 10)).toBe(10);
    expect(armorSpeedPenalty("Латный доспех", 18)).toBe(5);
    expect(armorSpeedPenalty("Шкурный доспех", 14)).toBe(0);
  });
});

describe("щиты сверены с книгой", () => {
  for (const sh of SHIELDS) {
    it(`${sh.lookup}: ${sh.book}`, () => {
      const found = findShield(sh.lookup);
      expect(found, `щита «${sh.lookup}» нет в таблице`).toBeTruthy();
      expect(found!.acBonus, "бонус к КД").toBe(sh.acBonus);
      expect(found!.hardness, "твёрдость").toBe(sh.hardness);
      expect(found!.hp, "ОЗ").toBe(sh.hp);
      expect(found!.brokenThreshold, "порог поломки").toBe(sh.brokenThreshold);
      expect(found!.speedPenalty, "штраф скорости").toBe(sh.speedPenalty);
    });
  }

  it("башенный щит замедляет, остальные — нет", () => {
    expect(shieldSpeedPenalty("Башенный щит")).toBe(5);
    expect(shieldSpeedPenalty("Стальной щит")).toBe(0);
    expect(shieldSpeedPenalty(undefined)).toBe(0);
  });

  it("башенный щит даёт +4 к КД вместе с укрытием", () => {
    expect(findShield("башенный щит")!.coverAcBonus).toBe(4);
    expect(findShield("стальной щит")!.coverAcBonus).toBeUndefined();
  });

  it("блок щитом тратит твёрдость и ломает щит на пороге", () => {
    const steel = findShield("стальной щит")!;
    const light = shieldBlock(steel, 4);
    expect(light.prevented).toBe(4);
    expect(light.damageTaken).toBe(0);
    expect(light.shieldHp).toBe(20);
    const heavy = shieldBlock(steel, 16);
    expect(heavy.prevented).toBe(5);
    expect(heavy.damageTaken).toBe(11);
    expect(heavy.shieldHp).toBe(9);
    expect(heavy.broken).toBe(true);
    expect(shieldAcBonus(steel, heavy.shieldHp)).toBe(0);
  });

  it("поиск берёт совпадение, начавшееся раньше, а не ключ подлиннее", () => {
    // «Полулатный доспех» содержит и «полулат», и «латный доспех»: второй ключ
    // длиннее, и полулаты считались полным латным доспехом — на единицу больше
    // КД, нулевой предел Ловкости и требуемая Сила 18 вместо 16.
    expect(findArmor("Полулатный доспех")!.name).toBe("Полулатный доспех");
    expect(findArmor("Полулаты")!.name).toBe("Полулатный доспех");
    expect(findArmor("Латный доспех")!.name).toBe("Латный доспех");
    expect(findArmor("Кольчужная рубаха")!.name).toBe("Кольчужная рубаха");
  });
});
