import { describe, it, expect } from "vitest";

import {
  computeMeleeAttack,
  computeRangedAttack,
  getWeaponProficiencyRank,
} from "./attack-utils";
import type {
  EquipmentState,
  EquipmentSlot,
  InventoryItem,
  Pf2eCharacter,
} from "./models";
import type { EquipmentBonuses } from "./combat-stats";
import { effectiveArmorCheckPenalty } from "./pf2e-armor";

const NO_BONUSES: EquipmentBonuses = {
  ac: 0,
  fortitude: 0,
  reflex: 0,
  will: 0,
  meleeAttack: 0,
  rangedAttack: 0,
  meleeDamage: 0,
  rangedDamage: 0,
};

type TestCharacter = Pick<
  Pf2eCharacter,
  "strength" | "dexterity" | "level" | "characterClass" | "weaponProficiencies"
>;

function character(over: Partial<TestCharacter> = {}): TestCharacter {
  return {
    strength: 10,
    dexterity: 10,
    level: 1,
    characterClass: "Воин",
    weaponProficiencies: [],
    ...over,
  };
}

function weapon(over: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "w1",
    name: "Длинный меч",
    quantity: 1,
    weight: 0,
    price: 0,
    description: "",
    category: "weapon",
    icon: "Sword",
    equipSlot: "melee",
    damageDice: "1к8",
    damageType: "рубящий",
    updatedAt: new Date().toISOString(),
    ...over,
  };
}

function equipment(slot: EquipmentSlot, itemId: string): EquipmentState {
  const slots = {
    armor: null,
    melee_1: null,
    melee_2: null,
    ranged: null,
    amulet: null,
    boots: null,
    gloves: null,
    belt: null,
    hat: null,
    ring_1: null,
    ring_2: null,
  } as Record<EquipmentSlot, string | null>;
  slots[slot] = itemId;
  return {
    id: "e1",
    slots,
    runes: {} as EquipmentState["runes"],
    updatedAt: new Date().toISOString(),
  };
}

describe("ранг владения оружием", () => {
  it("воин — эксперт в воинском оружии с первого уровня", () => {
    expect(
      getWeaponProficiencyRank(character({ characterClass: "Воин" }), "Длинный меч"),
    ).toBe("expert");
  });

  it("волшебник не владеет воинским оружием вовсе", () => {
    expect(
      getWeaponProficiencyRank(
        character({ characterClass: "Волшебник" }),
        "Длинный меч",
      ),
    ).toBe("untrained");
  });

  it("волшебник тренирован в простом оружии", () => {
    expect(
      getWeaponProficiencyRank(character({ characterClass: "Волшебник" }), "Посох"),
    ).toBe("trained");
  });

  it("заклинатель становится экспертом простого оружия только на 11", () => {
    const wiz = (level: number) =>
      getWeaponProficiencyRank(
        character({ characterClass: "Волшебник", level }),
        "Посох",
      );
    expect(wiz(10)).toBe("trained");
    expect(wiz(11)).toBe("expert");
    // Мастера заклинатели не получают никогда.
    expect(wiz(20)).toBe("expert");
  });

  it("безоружная атака доступна любому классу", () => {
    for (const cls of ["Волшебник", "Воин", "Плут", "Монах"]) {
      expect(
        getWeaponProficiencyRank(character({ characterClass: cls }), "Кулак"),
        cls,
      ).not.toBe("untrained");
    }
  });
});

describe("бонус попадания считается по рангу владения, а не по захардкоженному", () => {
  it("волшебник 1 уровня с длинным мечом не получает бонуса владения", () => {
    const item = weapon();
    const attack = computeMeleeAttack(
      character({ characterClass: "Волшебник", strength: 14 }),
      equipment("melee_1", item.id),
      [item],
      NO_BONUSES,
    );
    // Сила +2, владения нет → +2. Раньше подставлялся «мастер»: +2+6+1 = +9.
    expect(attack?.bonus).toBe(2);
  });

  it("воин 1 уровня с тем же мечом получает эксперта", () => {
    const item = weapon();
    const attack = computeMeleeAttack(
      character({ characterClass: "Воин", strength: 14 }),
      equipment("melee_1", item.id),
      [item],
      NO_BONUSES,
    );
    // Сила +2 + (4 + уровень 1) = +7.
    expect(attack?.bonus).toBe(7);
  });

  it("ранг берётся под конкретное оружие, а не общий для персонажа", () => {
    const simple = weapon({ id: "s1", name: "Посох", damageDice: "1к4" });
    const martial = weapon({ id: "m1", name: "Длинный меч" });
    const wizard = character({ characterClass: "Волшебник", strength: 10 });

    const withStaff = computeMeleeAttack(
      wizard,
      equipment("melee_1", simple.id),
      [simple],
      NO_BONUSES,
    );
    const withSword = computeMeleeAttack(
      wizard,
      equipment("melee_1", martial.id),
      [martial],
      NO_BONUSES,
    );
    // Простым владеет (тренирован, +3), воинским — нет (0).
    expect(withStaff?.bonus).toBe(3);
    expect(withSword?.bonus).toBe(0);
  });

  it("дальний бой тоже считается по рангу, а не по «эксперту»", () => {
    const bow = weapon({
      id: "b1",
      name: "Короткий лук",
      equipSlot: "ranged",
      damageDice: "1к6",
      damageType: "колющий",
    });
    const wizard = computeRangedAttack(
      character({ characterClass: "Волшебник", dexterity: 16 }),
      equipment("ranged", bow.id),
      [bow],
      NO_BONUSES,
    );
    const ranger = computeRangedAttack(
      character({ characterClass: "Следопыт", dexterity: 16 }),
      equipment("ranged", bow.id),
      [bow],
      NO_BONUSES,
    );
    // Лук — воинское оружие: волшебник не владеет, следопыт тренирован.
    expect(wizard?.bonus).toBe(3);
    expect(ranger?.bonus).toBe(6);
  });

  it("сохранённое у персонажа владение не понижается таблицей класса", () => {
    const item = weapon();
    const attack = computeMeleeAttack(
      character({
        characterClass: "Волшебник",
        strength: 10,
        weaponProficiencies: [
          { name: "Воинское оружие", proficiencyLevel: "trained" },
        ],
      }),
      equipment("melee_1", item.id),
      [item],
      NO_BONUSES,
    );
    // Черта или архетип дали владение воинским оружием: +0 Сила + 2 + 1.
    expect(attack?.bonus).toBe(3);
  });

  it("без экипировки бьём кулаком по безоружному владению", () => {
    const attack = computeMeleeAttack(
      character({ characterClass: "Монах", strength: 14, level: 5 }),
      null,
      [],
      NO_BONUSES,
    );
    // Монах на 5 уровне — эксперт безоружных: +2 + (4 + 5) = +11.
    expect(attack?.bonus).toBe(11);
  });
});

describe("штраф проверки брони выводится из надетой брони", () => {
  it("латы штрафуют слабого персонажа и не штрафуют сильного", () => {
    // Полный латный доспех: штраф −3, требуемая Сила 18.
    expect(effectiveArmorCheckPenalty("Полный латный доспех", 10)).toBe(3);
    expect(effectiveArmorCheckPenalty("Полный латный доспех", 18)).toBe(0);
  });

  it("кожаный доспех штрафует на 1 при слабой Силе", () => {
    expect(effectiveArmorCheckPenalty("Кожаный доспех", 8)).toBe(1);
    expect(effectiveArmorCheckPenalty("Кожаный доспех", 10)).toBe(0);
  });

  it("без брони штрафа нет", () => {
    expect(effectiveArmorCheckPenalty("", 10)).toBe(0);
  });

  it("для брони вне таблицы остаётся ручное значение", () => {
    expect(effectiveArmorCheckPenalty("Доспех из чешуи дракона", 10, 2)).toBe(2);
  });
});

/**
 * Владение оружием у волшебника и плута — списком, а не категорией.
 *
 * Раньше волшебнику записывали «Простое оружие» целиком, а плуту — выдуманное
 * «Ручное оружие». Книга обоим даёт поимённый список, и разница видна на
 * конкретном предмете: волшебник с копьём или пращой в руках по правилам не
 * владеет ими вовсе.
 */
describe("книжные списки оружия у волшебника и плута", () => {
  const hero = (characterClass: string, level = 1) =>
    ({
      characterClass,
      level,
      weaponProficiencies: [],
    }) as unknown as Parameters<typeof getWeaponProficiencyRank>[0];

  it("волшебник владеет пятью названными предметами и безоружными", () => {
    // Core Rulebook: «Trained in the club, crossbow, dagger, heavy crossbow,
    // and staff», «Trained in unarmed attacks».
    for (const weapon of [
      "Дубина",
      "Арбалет",
      "Кинжал",
      "Тяжёлый арбалет",
      "Боевой посох",
      "Кулак",
    ]) {
      expect(getWeaponProficiencyRank(hero("волшебник"), weapon), weapon).toBe(
        "trained",
      );
    }
  });

  it("прочим простым оружием волшебник не владеет", () => {
    for (const weapon of ["Копьё", "Праща", "Булава", "Короткий лук"]) {
      expect(getWeaponProficiencyRank(hero("волшебник"), weapon), weapon).toBe(
        "untrained",
      );
    }
  });

  it("экспертное владение волшебника поднимает тот же список", () => {
    expect(getWeaponProficiencyRank(hero("волшебник", 11), "Кинжал")).toBe(
      "expert",
    );
    expect(getWeaponProficiencyRank(hero("волшебник", 11), "Копьё")).toBe(
      "untrained",
    );
  });

  it("плут владеет простым оружием и четырьмя названными предметами", () => {
    // Core Rulebook: «Trained in simple weapons», «Trained in the rapier, sap,
    // shortbow, and shortsword».
    for (const weapon of [
      "Кинжал",
      "Рапира",
      "Дубинка",
      "Короткий лук",
      "Короткий меч",
    ]) {
      expect(getWeaponProficiencyRank(hero("плут"), weapon), weapon).toBe(
        "trained",
      );
    }
  });

  it("прочим воинским оружием плут не владеет", () => {
    for (const weapon of ["Длинный меч", "Большой топор", "Длинный лук"]) {
      expect(getWeaponProficiencyRank(hero("плут"), weapon), weapon).toBe(
        "untrained",
      );
    }
  });
});
