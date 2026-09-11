import { describe, it, expect } from "vitest";
import {
  getArmorProficienciesForClass,
  ARMOR_PROFICIENCY_FEAT_ID,
} from "@/lib/armor-proficiencies";
import {
  getWeaponProficienciesForClass,
  WEAPON_PROFICIENCY_FEAT_ID,
} from "@/lib/weapon-proficiencies";
import { getWeaponProficiencyRank } from "@/lib/attack-utils";
import { ALL_WEAPONS } from "@/lib/pf2e-weapons";

/**
 * Общие черты «Владение бронёй» и «Владение оружием».
 *
 * Обе черты числились в справочнике и помечены как влияющие на КД и на атаку —
 * и обе не влияли ни на что: расчёт владений читал только таблицу класса.
 * Волшебник с «Владением бронёй» ходил без брони, воин с «Владением оружием»
 * не получал ничего сверх своей таблицы.
 *
 * Книга (Core Rulebook): «Вы получаете обучение лёгкой броне. Если вы уже
 * обучены лёгкой броне, вы получаете обучение средней. Если обучены обеим —
 * тяжёлой», и то же лестницей для оружия: простое → воинское → одно
 * продвинутое по выбору. Черту можно брать несколько раз.
 */
function armor(cls: string, level: number, feats: string[]) {
  const list = getArmorProficienciesForClass(cls, level, null, feats);
  return Object.fromEntries(list.map((p) => [p.name, p.proficiencyLevel]));
}

function weapon(cls: string, level: number, feats: string[]) {
  const list = getWeaponProficienciesForClass(cls, level, null, feats);
  return Object.fromEntries(list.map((p) => [p.name, p.proficiencyLevel]));
}

describe("владение бронёй от черты", () => {
  it("без черты ничего не меняется", () => {
    const w = armor("волшебник", 1, []);
    expect(w["Лёгкая броня"]).toBe("untrained");
    expect(w["Средняя броня"]).toBe("untrained");
  });

  it("волшебнику даёт лёгкую броню", () => {
    const w = armor("волшебник", 1, [ARMOR_PROFICIENCY_FEAT_ID]);
    expect(w["Лёгкая броня"]).toBe("trained");
    expect(w["Средняя броня"]).toBe("untrained");
  });

  it("взятая дважды доводит волшебника до средней", () => {
    const w = armor("волшебник", 1, [
      ARMOR_PROFICIENCY_FEAT_ID,
      `${ARMOR_PROFICIENCY_FEAT_ID}-2`,
    ]);
    expect(w["Лёгкая броня"]).toBe("trained");
    expect(w["Средняя броня"]).toBe("trained");
    expect(w["Тяжёлая броня"]).toBe("untrained");
  });

  it("варвару, у которого лёгкая и средняя уже есть, даёт сразу тяжёлую", () => {
    const b = armor("варвар", 1, [ARMOR_PROFICIENCY_FEAT_ID]);
    expect(b["Тяжёлая броня"]).toBe("trained");
  });

  it("не понижает то, что класс уже дал лучше обучения", () => {
    // На 13 уровне варвар — эксперт в лёгкой броне. Черта не должна вернуть
    // его к обучению: она пропускает уже освоенные ступени.
    const b = armor("варвар", 13, [ARMOR_PROFICIENCY_FEAT_ID]);
    expect(b["Лёгкая броня"]).toBe("expert");
    expect(b["Тяжёлая броня"]).toBe("trained");
  });

  it("воину, у которого есть вся броня, добавить нечего", () => {
    const before = armor("воин", 1, []);
    const after = armor("воин", 1, [ARMOR_PROFICIENCY_FEAT_ID]);
    expect(after).toEqual(before);
  });
});

describe("владение оружием от черты", () => {
  it("без черты ничего не меняется", () => {
    const w = weapon("волшебник", 1, []);
    expect(w["Воинское оружие"]).toBeUndefined();
  });

  it("чародею, у которого есть простое, даёт воинское", () => {
    const s = weapon("чародей", 1, [WEAPON_PROFICIENCY_FEAT_ID]);
    expect(s["Простое оружие"]).toBe("trained");
    expect(s["Воинское оружие"]).toBe("trained");
  });

  it("даёт простое тому, у кого его нет, и только потом воинское", () => {
    const one = weapon("друид", 1, [WEAPON_PROFICIENCY_FEAT_ID]);
    expect(one["Простое оружие"]).toBe("trained");
    const two = weapon("друид", 1, [
      WEAPON_PROFICIENCY_FEAT_ID,
      `${WEAPON_PROFICIENCY_FEAT_ID}-2`,
    ]);
    expect(two["Воинское оружие"]).toBe("trained");
  });

  it("третья ступень даёт одно выбранное оружие, а не категорию", () => {
    // Книга: «одно продвинутое оружие на ваш выбор». Категорию целиком не
    // выдаём — это завысило бы персонажа.
    const list = getWeaponProficienciesForClass(
      "воин",
      1,
      null,
      [
        WEAPON_PROFICIENCY_FEAT_ID,
        `${WEAPON_PROFICIENCY_FEAT_ID}-2`,
        `${WEAPON_PROFICIENCY_FEAT_ID}-3`,
      ],
      { [WEAPON_PROFICIENCY_FEAT_ID]: "Дварфийский боевой топор" },
    );
    const byName = Object.fromEntries(
      list.map((p) => [p.name, p.proficiencyLevel]),
    );
    expect(byName["Продвинутое оружие"]).toBeUndefined();
    expect(byName["Оружие: Дварфийский боевой топор"]).toBe("trained");
  });

  it("без выбора третья ступень не даёт ничего", () => {
    const list = getWeaponProficienciesForClass("воин", 1, null, [
      WEAPON_PROFICIENCY_FEAT_ID,
      `${WEAPON_PROFICIENCY_FEAT_ID}-2`,
      `${WEAPON_PROFICIENCY_FEAT_ID}-3`,
    ]);
    expect(list.some((p) => p.name.startsWith("Оружие: "))).toBe(false);
  });

  it("выбранное оружие доходит до броска атаки", () => {
    // Трасса «Оружие: <название>» участвует в расчёте наравне с категорией:
    // без этого выбор был бы строкой в листе и ничего не менял.
    const rank = getWeaponProficiencyRank(
      {
        characterClass: "волшебник",
        level: 1,
        weaponProficiencies: [],
        feats: [
          WEAPON_PROFICIENCY_FEAT_ID,
          `${WEAPON_PROFICIENCY_FEAT_ID}-2`,
          `${WEAPON_PROFICIENCY_FEAT_ID}-3`,
        ],
        featChoices: { [WEAPON_PROFICIENCY_FEAT_ID]: "Дварфийский боевой топор" },
      },
      "Дварфийский боевой топор",
    );
    expect(rank).toBe("trained");
  });
});

/**
 * Список продвинутого оружия в мастере повышения — это ровно те записи таблицы
 * оружия, у которых category === "продвинутое". Проверка обратного направления:
 * в Core Rulebook продвинутого оружия ровно четыре, и все четыре — родовые.
 *
 * Справочник правил (поиск по weapon_category:"Advanced" и
 * primary_source_raw:"Core Rulebook") даёт четыре попадания: Dwarven War Axe,
 * Gnome Flickmace, Orc Necksplitter, Sawtooth Saber. Эльфийский кривой клинок,
 * гномий крюкастый молот, вилка карманника и пращевой посох полуросликов —
 * воинские, хотя тоже родовые; их сюда попасть не должно.
 */
describe("продвинутое оружие для третьей ступени", () => {
  const advanced = ALL_WEAPONS.filter((w) => w.category === "продвинутое")
    .map((w) => w.name)
    .sort();

  it("ровно четыре записи из Core Rulebook", () => {
    expect(advanced).toEqual([
      "Гномий хлыстобулав",
      "Дварфийский боевой топор",
      "Орочий шеелом",
      "Пилозубая сабля",
    ]);
  });

  it("родовое воинское оружие не считается продвинутым", () => {
    for (const name of [
      "Эльфийский кривой клинок",
      "Гномий крюкастый молот",
      "Вилка карманника",
      "Пращевой посох полуросликов",
    ]) {
      const w = ALL_WEAPONS.find((x) => x.name === name);
      expect(w, name).toBeTruthy();
      expect(w!.category, name).toBe("воинское");
    }
  });

  it("каждое предложенное оружие считается в броске атаки", () => {
    for (const name of advanced) {
      const rank = getWeaponProficiencyRank(
        {
          characterClass: "воин",
          level: 1,
          weaponProficiencies: [],
          feats: [
            WEAPON_PROFICIENCY_FEAT_ID,
            `${WEAPON_PROFICIENCY_FEAT_ID}-2`,
            `${WEAPON_PROFICIENCY_FEAT_ID}-3`,
          ],
          featChoices: { [WEAPON_PROFICIENCY_FEAT_ID]: name },
        },
        name,
      );
      expect(rank, name).toBe("trained");
    }
  });
});
