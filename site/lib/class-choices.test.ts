import { describe, it, expect } from "vitest";

import {
  CLASS_CHOICES,
  allClassChoices,
  choiceForFeature,
  choicesForFeatures,
  combinedEffects,
  describeChoice,
  registerClassChoices,
  traditionFromChoices,
  weaponGroupChoice,
} from "./class-choices";
import { classFeaturesByClass } from "./feats-data";
import { WEAPON_GROUPS, findWeapon } from "./pf2e-weapons";
import { SPELLS } from "./magic-spells";
import { getWeaponProficiencyRank } from "./attack-utils";
import type { Pf2eCharacter } from "./models";

registerClassChoices([weaponGroupChoice(WEAPON_GROUPS)]);

const SKILLS = [
  "Акробатика",
  "Аркана",
  "Атлетика",
  "Дипломатия",
  "Запугивание",
  "Изготовление",
  "Ловкость рук",
  "Оккультизм",
  "Медицина",
  "Обман",
  "Общество",
  "Природа",
  "Религия",
  "Скрытность",
  "Спектакль",
  "Выживание",
];

/** Особенности, чей текст обещает выбор. */
function featuresPromisingChoice(): { className: string; name: string }[] {
  const out: { className: string; name: string }[] = [];
  for (const [className, features] of Object.entries(classFeaturesByClass)) {
    for (const f of features) {
      // «Выберите …» в постоянной особенности — обещание выбора при получении.
      // Действия и ежедневная подготовка сюда не попадают: там выбор делается
      // каждый раз заново, а не один раз на всю жизнь персонажа.
      if (!/^Выберите /.test(f.effect ?? "")) continue;
      if (/Одно действие|ежедневной подготовке/i.test(f.effect ?? "")) continue;
      out.push({ className, name: f.name });
    }
  }
  return out;
}

describe("выбор внутри классовых особенностей", () => {
  it("каждой особенности, обещающей выбор, выбор и дан", () => {
    const missing = featuresPromisingChoice().filter(
      (f) => !choiceForFeature(f.className, f.name),
    );
    expect(
      missing.map((m) => `${m.className}: ${m.name}`),
      "особенность обещает выбор, но выбирать негде",
    ).toEqual([]);
  });

  it("каждый выбор привязан к существующей особенности", () => {
    for (const choice of allClassChoices()) {
      const features = classFeaturesByClass[choice.className] ?? [];
      expect(
        features.some((f) => f.name === choice.featureName),
        `${choice.className}: ${choice.featureName}`,
      ).toBe(true);
    }
  });

  it("у каждого выбора есть из чего выбирать", () => {
    for (const choice of allClassChoices()) {
      expect(choice.options.length, choice.key).toBeGreaterThanOrEqual(2);
    }
  });

  it("внутри выбора идентификаторы вариантов не повторяются", () => {
    // Между выборами повторы законны: список божеств один и тот же у жреца и
    // у чемпиона, и это нарочно — божества общие.
    for (const choice of allClassChoices()) {
      const ids = choice.options.map((o) => o.id);
      expect(new Set(ids).size, choice.key).toBe(ids.length);
    }
  });

  it("ключи выборов не повторяются", () => {
    const keys = allClassChoices().map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("эффекты выбора настоящие", () => {
  it("обучение назначается существующим навыкам", () => {
    for (const choice of allClassChoices()) {
      for (const option of choice.options) {
        for (const skill of option.effect.trainedSkills ?? []) {
          expect(SKILLS, `${option.id}: ${skill}`).toContain(skill);
        }
      }
    }
  });

  it("фокус-заклинания есть в справочнике", () => {
    const focusIds = new Set(
      SPELLS.filter((s) => s.kind === "focus").map((s) => s.id),
    );
    for (const choice of allClassChoices()) {
      for (const option of choice.options) {
        const id = option.effect.focusSpellId;
        if (!id) continue;
        expect(focusIds.has(id), `${option.id}: ${id}`).toBe(true);
      }
    }
  });

  it("группы оружия воина взяты из таблицы оружия", () => {
    const choice = choiceForFeature(
      "воин",
      "Мастерское владение оружием воина (Fighter Weapon Mastery)",
    );
    expect(choice?.options.length).toBe(WEAPON_GROUPS.length);
    expect(choice?.options.every((o) => o.effect.weaponProficiency)).toBe(true);
  });

  it("любимое оружие божества существует в таблице оружия", () => {
    const choice = choiceForFeature("жрец", "Божество (Deity)");
    expect(choice?.options.length).toBeGreaterThanOrEqual(10);
    for (const option of choice!.options) {
      const track = option.effect.weaponProficiency?.name ?? "";
      const weaponName = track.replace(/^Оружие: /, "");
      expect(findWeapon(weaponName), `${option.id}: ${weaponName}`).not.toBeNull();
    }
  });

  it("традицию задаёт только кровь чародея", () => {
    for (const choice of allClassChoices()) {
      for (const option of choice.options) {
        if (option.effect.tradition) {
          expect(choice.key, option.id).toBe("sorcerer-bloodline");
        }
      }
    }
    expect(traditionFromChoices({ "sorcerer-bloodline": "bloodline-angelic" }))
      .toBe("divine");
    expect(traditionFromChoices({ "sorcerer-bloodline": "bloodline-fey" }))
      .toBe("primal");
    expect(traditionFromChoices(undefined)).toBeUndefined();
  });

  it("путь монаха поднимает спасбросок до мастера", () => {
    const choice = choiceForFeature(
      "монах",
      "Путь к совершенству (Path to Perfection)",
    );
    expect(choice?.options.map((o) => o.effect.saveMaster)).toEqual([
      "fortitude",
      "reflex",
      "will",
    ]);
  });

  it("сводный эффект собирает всё выбранное", () => {
    const effects = combinedEffects({
      "rogue-racket": "racket-ruffian",
      "cleric-deity": "deity-war",
    });
    const skills = effects.flatMap((e) => e.trainedSkills ?? []);
    expect(skills).toContain("Запугивание");
    expect(skills).toContain("Атлетика");
    expect(effects.some((e) => e.armorProficiency?.name === "Средняя броня"))
      .toBe(true);
    expect(effects.some((e) => e.deity === "Покровитель войны")).toBe(true);
  });

  it("неизвестный выбор ничего не ломает", () => {
    expect(describeChoice("нет-такого", "нет")).toBeUndefined();
    expect(combinedEffects({ "нет-такого": "нет" })).toEqual([]);
  });
});

describe("владение оружием от выбора доходит до атаки", () => {
  function hero(profs: { name: string; proficiencyLevel: string }[]) {
    return {
      characterClass: "Жрец",
      level: 3,
      weaponProficiencies: profs,
    } as unknown as Pf2eCharacter;
  }

  it("любимое оружие божества делает жреца обученным именно ему", () => {
    // Жрец воинским оружием не владеет: без любимого оружия длинный меч для
    // него — необученное. С выбором божества войны — обученное.
    expect(getWeaponProficiencyRank(hero([]), "Длинный меч")).toBe("untrained");
    expect(
      getWeaponProficiencyRank(
        hero([{ name: "Оружие: Длинный меч", proficiencyLevel: "trained" }]),
        "Длинный меч",
      ),
    ).toBe("trained");
    // На другое оружие это не распространяется.
    expect(
      getWeaponProficiencyRank(
        hero([{ name: "Оружие: Длинный меч", proficiencyLevel: "trained" }]),
        "Боевой топор",
      ),
    ).toBe("untrained");
  });

  it("мастерское владение группой поднимает всю группу", () => {
    const fighter = {
      characterClass: "Воин",
      level: 5,
      weaponProficiencies: [
        { name: "Группа: меч", proficiencyLevel: "master" },
      ],
    } as unknown as Pf2eCharacter;
    expect(getWeaponProficiencyRank(fighter, "Длинный меч")).toBe("master");
    expect(getWeaponProficiencyRank(fighter, "Рапира")).toBe("master");
    // Топор в другой группе — по классовой таблице, а не мастер.
    expect(getWeaponProficiencyRank(fighter, "Боевой топор")).not.toBe("master");
  });
});

describe("состав справочника", () => {
  it("выборы заведены для всех классов, где книга их требует", () => {
    const classes = new Set(CLASS_CHOICES.map((c) => c.className));
    for (const cls of [
      "плут",
      "жрец",
      "чародей",
      "бард",
      "варвар",
      "друид",
      "волшебник",
      "монах",
      "чемпион",
      "следопыт",
    ]) {
      expect(classes.has(cls), cls).toBe(true);
    }
  });

  it("особенности первого уровня плута и жреца требуют выбора", () => {
    const rogue = choicesForFeatures(
      "плут",
      (classFeaturesByClass["плут"] ?? []).filter((f) => f.level === 1),
    );
    expect(rogue.map((c) => c.key)).toContain("rogue-racket");

    const cleric = choicesForFeatures(
      "жрец",
      (classFeaturesByClass["жрец"] ?? []).filter((f) => f.level === 1),
    );
    expect(cleric.map((c) => c.key)).toEqual(
      expect.arrayContaining(["cleric-doctrine", "cleric-deity"]),
    );
  });
});
