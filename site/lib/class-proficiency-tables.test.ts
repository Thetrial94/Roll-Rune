import { describe, expect, it } from "vitest";
import { getClassSaveProficiencies } from "@/lib/class-proficiencies";
import { getArmorProficienciesForClass } from "@/lib/armor-proficiencies";
import { getWeaponProficienciesForClass } from "@/lib/weapon-proficiencies";
import { CLASSES } from "@/lib/validation";

/**
 * Владения классов, сверенные с Archives of Nethys в legacy-режиме 6 сентября
 * 2026 года: блок «Initial Proficiencies» на странице класса плюс те
 * особенности таблицы, что поднимают ранг.
 *
 * Проверялись не названия, а числа на листе, и здесь их набралось на пять
 * классов:
 *
 *   • у чемпиона броня шла по воинской лестнице (эксперт на 11, мастер на 17,
 *     легенды нет), а по книге он носит броню раньше всех: 7 / 13 / 17;
 *   • варвар, воин, плут и следопыт не получали роста боя без брони, хотя
 *     книга поднимает его вместе с бронёй той же строкой;
 *   • у следопыта средняя броня доходила до эксперта на 13 вместо 11;
 *   • воин не доходил до легендарного оружия на 19;
 *   • жрецу были записаны числа капеллана — Стойкость эксперт с 1 уровня,
 *     броня, заклинательство 11 / 19, — и затворник получал чужую таблицу:
 *     у него Стойкость эксперт только на 3, брони нет вовсе, зато
 *     заклинательство идёт 7 / 15 / 19 и доходит до легенды.
 *
 * Записывается ранг на ключевых уровнях: 1 (что даёт книга сразу) и тот
 * уровень, на котором ранг растёт, — вместе они и ловят сдвиг на пару уровней.
 */
type Rank = "untrained" | "trained" | "expert" | "master" | "legendary";

/** Уровень → ожидаемый ранг. Проверяется и уровень перед ним. */
type Steps = Record<number, Rank>;

interface ClassExpectation {
  perception: Steps;
  fortitude: Steps;
  reflex: Steps;
  will: Steps;
  classDc: Steps;
  spellDc: Steps;
  armor: Record<string, Steps>;
  weapons: Record<string, Steps>;
  /** Выборы персонажа, если таблица от них зависит (доктрина жреца). */
  choices?: Record<string, string>;
}

const NONE: Steps = { 1: "untrained" };

const BOOK: Record<string, ClassExpectation> = {
  варвар: {
    perception: { 1: "expert", 17: "master" },
    fortitude: { 1: "expert", 7: "master", 13: "legendary" },
    reflex: { 1: "trained", 9: "expert" },
    will: { 1: "expert", 15: "master" },
    classDc: { 1: "trained", 11: "expert", 19: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "trained", 13: "expert", 19: "master" },
      "Лёгкая броня": { 1: "trained", 13: "expert", 19: "master" },
      "Средняя броня": { 1: "trained", 13: "expert", 19: "master" },
      "Тяжёлая броня": NONE,
    },
    weapons: {
      "Простое оружие": { 1: "trained", 5: "expert", 13: "master" },
      "Воинское оружие": { 1: "trained", 5: "expert", 13: "master" },
    },
  },
  бард: {
    perception: { 1: "expert", 11: "master" },
    fortitude: { 1: "trained", 9: "expert" },
    reflex: { 1: "trained", 3: "expert" },
    will: { 1: "expert", 9: "master", 17: "legendary" },
    classDc: { 1: "trained", 20: "trained" },
    spellDc: { 1: "trained", 7: "expert", 15: "master", 19: "legendary" },
    armor: {
      "Без брони": { 1: "trained", 13: "expert" },
      "Лёгкая броня": { 1: "trained", 13: "expert" },
      "Средняя броня": NONE,
      "Тяжёлая броня": NONE,
    },
    weapons: { "Простое оружие": { 1: "trained", 11: "expert" } },
  },
  чемпион: {
    perception: { 1: "trained", 11: "expert" },
    fortitude: { 1: "expert", 9: "master" },
    reflex: { 1: "trained", 9: "expert" },
    will: { 1: "expert", 11: "master" },
    classDc: { 1: "trained", 9: "expert", 17: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "trained", 7: "expert", 13: "master", 17: "legendary" },
      "Лёгкая броня": { 1: "trained", 7: "expert", 13: "master", 17: "legendary" },
      "Средняя броня": { 1: "trained", 7: "expert", 13: "master", 17: "legendary" },
      "Тяжёлая броня": { 1: "trained", 7: "expert", 13: "master", 17: "legendary" },
    },
    weapons: {
      "Простое оружие": { 1: "trained", 5: "expert", 13: "master" },
      "Воинское оружие": { 1: "trained", 5: "expert", 13: "master" },
    },
  },
  жрец: {
    // Затворник: брони нет, Стойкость эксперт на 3, заклинательство 7/15/19.
    choices: { "cleric-doctrine": "doctrine-cloistered" },
    perception: { 1: "trained", 5: "expert" },
    fortitude: { 1: "trained", 3: "expert" },
    reflex: { 1: "trained", 11: "expert" },
    will: { 1: "expert", 9: "master" },
    classDc: { 1: "trained", 20: "trained" },
    spellDc: { 1: "trained", 7: "expert", 15: "master", 19: "legendary" },
    armor: {
      "Без брони": { 1: "trained", 13: "expert" },
      "Лёгкая броня": NONE,
      "Средняя броня": NONE,
      "Тяжёлая броня": NONE,
    },
    weapons: { "Простое оружие": { 1: "trained", 11: "expert" } },
  },
  друид: {
    perception: { 1: "trained", 3: "expert" },
    fortitude: { 1: "trained", 3: "expert" },
    reflex: { 1: "trained", 5: "expert" },
    will: { 1: "expert", 11: "master" },
    classDc: { 1: "trained", 20: "trained" },
    spellDc: { 1: "trained", 7: "expert", 15: "master", 19: "legendary" },
    armor: {
      "Без брони": { 1: "trained", 13: "expert" },
      "Лёгкая броня": { 1: "trained", 13: "expert" },
      "Средняя броня": { 1: "trained", 13: "expert" },
      "Тяжёлая броня": NONE,
    },
    weapons: { "Простое оружие": { 1: "trained", 11: "expert" } },
  },
  воин: {
    perception: { 1: "expert", 7: "master" },
    fortitude: { 1: "expert", 9: "master" },
    reflex: { 1: "expert", 15: "master" },
    will: { 1: "trained", 3: "expert" },
    classDc: { 1: "trained", 11: "expert", 19: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "trained", 11: "expert", 17: "master" },
      "Лёгкая броня": { 1: "trained", 11: "expert", 17: "master" },
      "Средняя броня": { 1: "trained", 11: "expert", 17: "master" },
      "Тяжёлая броня": { 1: "trained", 11: "expert", 17: "master" },
    },
    weapons: {
      "Простое оружие": { 1: "expert", 13: "master", 19: "legendary" },
      "Воинское оружие": { 1: "expert", 13: "master", 19: "legendary" },
    },
  },
  монах: {
    perception: { 1: "trained", 5: "expert" },
    // Мастер спасбросков у монаха — выбор игрока («Путь к совершенству»),
    // автоматически он не проставляется.
    fortitude: { 1: "expert", 20: "expert" },
    reflex: { 1: "expert", 20: "expert" },
    will: { 1: "expert", 20: "expert" },
    classDc: { 1: "trained", 9: "expert", 17: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "expert", 13: "master", 17: "legendary" },
      "Лёгкая броня": NONE,
      "Средняя броня": NONE,
      "Тяжёлая броня": NONE,
    },
    weapons: {
      "Простое оружие": { 1: "trained", 5: "expert", 13: "master" },
      "Безоружные атаки": { 1: "trained", 5: "expert", 13: "master" },
    },
  },
  плут: {
    perception: { 1: "expert", 7: "master", 13: "legendary" },
    fortitude: { 1: "trained", 9: "expert" },
    reflex: { 1: "expert", 7: "master", 13: "legendary" },
    will: { 1: "expert", 17: "master" },
    classDc: { 1: "trained", 11: "expert", 19: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "trained", 13: "expert", 19: "master" },
      "Лёгкая броня": { 1: "trained", 13: "expert", 19: "master" },
      "Средняя броня": NONE,
      "Тяжёлая броня": NONE,
    },
    weapons: {
      // Книга даёт плуту простое оружие плюс четыре названных предмета
      // (рапира, дубинка, короткий лук, короткий меч) и безоружные атаки.
      "Простое оружие": { 1: "trained", 5: "expert", 13: "master" },
      "Оружие: Рапира": { 1: "trained", 5: "expert", 13: "master" },
      "Оружие: Дубинка": { 1: "trained", 5: "expert", 13: "master" },
      "Оружие: Короткий лук": { 1: "trained", 5: "expert", 13: "master" },
      "Оружие: Короткий меч": { 1: "trained", 5: "expert", 13: "master" },
      "Безоружные атаки": { 1: "trained", 5: "expert", 13: "master" },
    },
  },
  следопыт: {
    perception: { 1: "expert", 7: "master", 15: "legendary" },
    fortitude: { 1: "expert", 11: "master" },
    reflex: { 1: "expert", 7: "master", 15: "legendary" },
    will: { 1: "trained", 3: "expert" },
    classDc: { 1: "trained", 9: "expert", 17: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "trained", 11: "expert", 19: "master" },
      "Лёгкая броня": { 1: "trained", 11: "expert", 19: "master" },
      "Средняя броня": { 1: "trained", 11: "expert", 19: "master" },
      "Тяжёлая броня": NONE,
    },
    weapons: {
      "Простое оружие": { 1: "trained", 5: "expert", 13: "master" },
      "Воинское оружие": { 1: "trained", 5: "expert", 13: "master" },
    },
  },
  чародей: {
    perception: { 1: "trained", 11: "expert" },
    fortitude: { 1: "trained", 5: "expert" },
    reflex: { 1: "trained", 9: "expert" },
    will: { 1: "expert", 17: "master" },
    classDc: { 1: "trained", 20: "trained" },
    spellDc: { 1: "trained", 7: "expert", 15: "master", 19: "legendary" },
    armor: {
      "Без брони": { 1: "trained", 13: "expert" },
      "Лёгкая броня": NONE,
      "Средняя броня": NONE,
      "Тяжёлая броня": NONE,
    },
    weapons: { "Простое оружие": { 1: "trained", 11: "expert" } },
  },
  волшебник: {
    perception: { 1: "trained", 11: "expert" },
    fortitude: { 1: "trained", 9: "expert" },
    reflex: { 1: "trained", 5: "expert" },
    will: { 1: "expert", 17: "master" },
    classDc: { 1: "trained", 20: "trained" },
    spellDc: { 1: "trained", 7: "expert", 15: "master", 19: "legendary" },
    armor: {
      "Без брони": { 1: "trained", 13: "expert" },
      "Лёгкая броня": NONE,
      "Средняя броня": NONE,
      "Тяжёлая броня": NONE,
    },
    weapons: {
      // Волшебнику книга даёт не категорию, а пять названных предметов.
      "Оружие: Дубина": { 1: "trained", 11: "expert" },
      "Оружие: Арбалет": { 1: "trained", 11: "expert" },
      "Оружие: Кинжал": { 1: "trained", 11: "expert" },
      "Оружие: Тяжёлый арбалет": { 1: "trained", 11: "expert" },
      "Оружие: Боевой посох": { 1: "trained", 11: "expert" },
      "Безоружные атаки": { 1: "trained", 11: "expert" },
    },
  },
  изобретатель: {
    perception: { 1: "trained", 13: "expert" },
    fortitude: { 1: "expert", 17: "master" },
    reflex: { 1: "trained", 7: "expert" },
    will: { 1: "expert", 11: "master" },
    classDc: { 1: "trained", 9: "expert", 17: "master" },
    spellDc: NONE,
    armor: {
      "Без брони": { 1: "trained", 11: "expert", 19: "master" },
      "Лёгкая броня": { 1: "trained", 11: "expert", 19: "master" },
      "Средняя броня": { 1: "trained", 11: "expert", 19: "master" },
      "Тяжёлая броня": NONE,
    },
    weapons: {
      "Простое оружие": { 1: "trained", 5: "expert", 13: "master" },
      "Воинское оружие": { 1: "trained", 5: "expert", 13: "master" },
    },
  },
};

/**
 * Проверяет ступени: на каждом заявленном уровне ранг такой, как в книге, а на
 * уровень раньше — ещё прежний. Именно это и ловит сдвиг на пару уровней,
 * из-за которого следопыт носил среднюю броню как эксперт на два уровня позже.
 */
function checkSteps(
  label: string,
  steps: Steps,
  rankAt: (level: number) => string,
): void {
  const levels = Object.keys(steps).map(Number).sort((a, b) => a - b);
  let previous: Rank | null = null;
  for (const level of levels) {
    expect(rankAt(level), `${label}: ур. ${level}`).toBe(steps[level]);
    if (previous !== null && level > 1) {
      expect(rankAt(level - 1), `${label}: ур. ${level - 1}`).toBe(previous);
    }
    previous = steps[level];
  }
}

describe("владения классов сверены с книгой", () => {
  it("сверены все двенадцать классов, а не выборка", () => {
    expect(Object.keys(BOOK).sort()).toEqual(
      CLASSES.map((c) => c.toLowerCase()).sort(),
    );
  });

  for (const [className, expected] of Object.entries(BOOK)) {
    it(`${className}: восприятие, спасброски и КС класса`, () => {
      const at = (level: number) =>
        getClassSaveProficiencies(className, level, expected.choices);
      checkSteps(`${className}/внимательность`, expected.perception, (l) => at(l).perception);
      checkSteps(`${className}/стойкость`, expected.fortitude, (l) => at(l).fortitude);
      checkSteps(`${className}/реакция`, expected.reflex, (l) => at(l).reflex);
      checkSteps(`${className}/воля`, expected.will, (l) => at(l).will);
      checkSteps(`${className}/КС класса`, expected.classDc, (l) => at(l).classDc);
      checkSteps(`${className}/заклинательство`, expected.spellDc, (l) => at(l).spellDc);
    });

    it(`${className}: броня и оружие`, () => {
      for (const [track, steps] of Object.entries(expected.armor)) {
        checkSteps(`${className}/${track}`, steps, (level) => {
          const table = getArmorProficienciesForClass(
            className,
            level,
            expected.choices,
          );
          return (
            table.find((p) => p.name === track)?.proficiencyLevel ?? "untrained"
          );
        });
      }
      for (const [track, steps] of Object.entries(expected.weapons)) {
        checkSteps(`${className}/${track}`, steps, (level) => {
          const table = getWeaponProficienciesForClass(
            className,
            level,
            expected.choices,
          );
          return (
            table.find((p) => p.name === track)?.proficiencyLevel ?? "untrained"
          );
        });
      }
    });
  }

  it("капеллан отличается от затворника ровно тем, чем в книге", () => {
    const warpriest = { "cleric-doctrine": "doctrine-warpriest" };
    // Броня и Стойкость с первого уровня, воинское оружие с третьего.
    const armorAt = (level: number, track: string) =>
      getArmorProficienciesForClass("жрец", level, warpriest).find(
        (p) => p.name === track,
      )?.proficiencyLevel ?? "untrained";
    expect(armorAt(1, "Лёгкая броня")).toBe("trained");
    expect(armorAt(1, "Средняя броня")).toBe("trained");
    expect(getClassSaveProficiencies("жрец", 1, warpriest).fortitude).toBe(
      "expert",
    );
    expect(getClassSaveProficiencies("жрец", 15, warpriest).fortitude).toBe(
      "master",
    );
    const weaponAt = (level: number, track: string) =>
      getWeaponProficienciesForClass("жрец", level, warpriest).find(
        (p) => p.name === track,
      )?.proficiencyLevel ?? "untrained";
    expect(weaponAt(2, "Воинское оружие")).toBe("untrained");
    expect(weaponAt(3, "Воинское оружие")).toBe("trained");
    expect(weaponAt(6, "Простое оружие")).toBe("trained");
    expect(weaponAt(7, "Простое оружие")).toBe("expert");
    // Легендарного заклинательства у капеллана нет вовсе.
    expect(getClassSaveProficiencies("жрец", 20, warpriest).spellDc).toBe(
      "master",
    );
  });
});
