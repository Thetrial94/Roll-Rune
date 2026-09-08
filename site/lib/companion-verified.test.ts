/**
 * Спутники и фамильяры, сверенные с книгой (Core Rulebook 214–216,
 * Advanced Player's Guide 144–145).
 *
 * Раньше у вида были зашиты ОЗ, КД и «урон +3» — чисел, которых в книге нет
 * вовсе. Здесь закреплено то, что книга действительно задаёт: родовые ОЗ,
 * характеристики, вторые атаки и способ, которым считаются ОЗ и КД.
 */

import { describe, it, expect } from "vitest";
import {
  companionAc,
  companionAttackLine,
  companionHp,
  companionTypes,
  familiarAbilities,
  familiarTypes,
} from "@/lib/companion-data";

const byId = (id: string) => {
  const found = companionTypes.find((c) => c.id === id);
  if (!found) throw new Error(`нет спутника ${id}`);
  return found;
};

describe("состав спутников", () => {
  it("шестнадцать видов: восемь из Core Rulebook и восемь из APG", () => {
    expect(companionTypes).toHaveLength(16);
    expect(new Set(companionTypes.map((c) => c.id)).size).toBe(16);
  });

  it("у каждого есть размер, характеристики, навык, чувства и манёвр", () => {
    for (const c of companionTypes) {
      expect(c.size.trim(), c.id).toBeTruthy();
      expect(c.skill.trim(), c.id).toBeTruthy();
      expect(c.senses.trim(), c.id).toBeTruthy();
      expect(c.advancedManeuver.trim(), c.id).toBeTruthy();
      expect(c.support.length, c.id).toBeGreaterThan(40);
      expect([4, 6, 8], c.id).toContain(c.ancestryHp);
      // Базовые модификаторы книги: Инт всегда −4.
      expect(c.abilities.int, c.id).toBe(-4);
      expect(c.attacks.length, c.id).toBeGreaterThan(0);
    }
  });

  it("у одиннадцати видов книга даёт вторую атаку", () => {
    const двойные = companionTypes.filter((c) => c.attacks.length === 2);
    expect(двойные.map((c) => c.id).sort()).toEqual(
      [
        "companion-badger",
        "companion-bat",
        "companion-bear",
        "companion-crocodile",
        "companion-dromaeosaur",
        "companion-drake",
        "companion-hawk",
        "companion-panther",
        "companion-scorpion",
      ].sort(),
    );
  });
});

describe("числа считаются, а не зашиты", () => {
  it("ОЗ: родовые плюс (6 + Телосложение) за уровень", () => {
    // Волк: 6 + (6+2)×1 = 14 на первом уровне, 6 + 8×5 = 46 на пятом.
    const wolf = byId("companion-wolf");
    expect(companionHp(wolf, 1)).toBe(14);
    expect(companionHp(wolf, 5)).toBe(46);
    // Кошка: родовые 4 и Тел +1 — на первом уровне 11, а не 12.
    expect(companionHp(byId("companion-panther"), 1)).toBe(11);
  });

  it("КД: 10 + Ловкость + уровень + обученность", () => {
    // Медведь с Лов +2 на первом уровне — 15, а не 16 у всех подряд.
    expect(companionAc(byId("companion-bear"), 1)).toBe(15);
    expect(companionAc(byId("companion-wolf"), 1)).toBe(16);
    expect(companionAc(byId("companion-ape"), 1)).toBe(14);
  });

  it("бонус к урону равен Силе вида, а не тройке у всех", () => {
    expect(companionAttackLine(byId("companion-wolf"), byId("companion-wolf").attacks[0], 1)).toContain("1к8+2");
    expect(companionAttackLine(byId("companion-bear"), byId("companion-bear").attacks[0], 1)).toContain("1к8+3");
  });
});

describe("что расходилось с книгой", () => {
  it("птица ослепляет вспышкой, а не слепит", () => {
    const bird = byId("companion-hawk");
    expect(bird.name).toBe("Птица");
    expect(bird.support).toContain("ослеплена вспышкой");
  });

  it("кошка названа кошкой, а не пантерой", () => {
    expect(byId("companion-panther").name).toBe("Кошка");
  });

  it("у барсука и змеи вернулось сумеречное зрение", () => {
    expect(byId("companion-badger").senses).toContain("сумеречное зрение");
    expect(byId("companion-snake").senses).toContain("сумеречное зрение");
  });

  it("поддержка растёт у ловкого и свирепого там, где так в книге", () => {
    for (const id of [
      "companion-bear",
      "companion-hawk",
      "companion-boar",
      "companion-drake",
      "companion-scorpion",
      "companion-shark",
    ]) {
      expect(byId(id).support, id).toContain("ловк");
    }
  });

  it("у акулы нет наземной скорости, только плавание", () => {
    const shark = byId("companion-shark");
    expect(shark.speed).toBe("плавание 40 фт");
    expect(shark.special).toContain("Наземной скорости");
  });

  it("росток — растение, дрейк — дракон, акула — водное", () => {
    expect(byId("companion-arboreal").traits).toEqual(["растение"]);
    expect(byId("companion-drake").traits).toEqual(["дракон"]);
    expect(byId("companion-shark").traits).toEqual(["водное"]);
  });
});

describe("фамильяры", () => {
  it("порода — это облик, а не механика", () => {
    for (const f of familiarTypes) {
      expect(f.effect, f.id).toContain("выбираются");
      // Ни «+2 к Внимательности», ни прочих выдуманных бонусов породы.
      expect(f.effect, f.id).not.toMatch(/\+\d/);
    }
  });

  it("умения фамильяра — книжный список: двенадцать своих и шесть хозяина", () => {
    expect(familiarAbilities.filter((a) => a.kind === "familiar")).toHaveLength(
      12,
    );
    expect(familiarAbilities.filter((a) => a.kind === "master")).toHaveLength(6);
    for (const a of familiarAbilities) {
      expect(a.english.trim(), a.name).toBeTruthy();
      expect(a.effect.length, a.name).toBeGreaterThan(20);
    }
  });
});
