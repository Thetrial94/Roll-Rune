/**
 * Числа и ступени, сверенные с книгой по Archives of Nethys (legacy).
 *
 * Тексты черт и классовых особенностей правились большой сверкой: 229 черт,
 * 59 классовых особенностей, 5 черт изобретателя. Здесь закреплено то, что
 * ошибалось в механике, а не в переводе: ступени владения, числа, области,
 * условия срабатывания. Проверяются подстроки, а не тексты целиком — чтобы
 * литературная правка описания не роняла тест, а возврат старой ошибки ронял.
 */

import { describe, it, expect } from "vitest";
import {
  classFeaturesByClass,
  findFeatById,
  druidFeatsByLevel,
} from "@/lib/feats-data";
import { allClassChoices, choicesForFeatures } from "@/lib/class-choices";

function feature(className: string, name: string) {
  const found = classFeaturesByClass[className]?.find((f) =>
    f.name.startsWith(name),
  );
  if (!found) throw new Error(`нет особенности «${name}» у класса ${className}`);
  return found;
}

function effect(id: string) {
  const feat = findFeatById(id);
  if (!feat) throw new Error(`нет черты ${id}`);
  return feat.effect;
}

describe("ступени владения в классовых особенностях", () => {
  it("Уклонение поднимает Ловкость до мастера у плута и следопыта", () => {
    for (const className of ["плут", "следопыт"]) {
      expect(feature(className, "Уклонение").effect).toContain("до Мастера");
    }
  });

  it("Улучшенное уклонение поднимает Ловкость до легенды и даёт половину урона", () => {
    for (const className of ["плут", "следопыт"]) {
      const text = feature(className, "Улучшенное уклонение").effect;
      expect(text).toContain("до Легенды");
      expect(text).toContain("половину урона");
    }
  });

  it("Полевая разведка воина даёт мастера Внимательности", () => {
    expect(feature("воин", "Полевая разведка").effect).toContain("до Мастера");
  });

  it("Разносторонняя легенда воина: оружие до легенды, классовый КС до мастера", () => {
    const text = feature("воин", "Разносторонняя легенда").effect;
    expect(text).toContain("повышается до Легенды");
    expect(text).toContain("классовым КС воина — до Мастера");
  });

  it("Третий путь монаха доводит спасбросок до легенды", () => {
    const text = feature("монах", "Третий путь к совершенству").effect;
    expect(text).toContain("до Легенды");
    expect(text).toContain("половину урона");
  });
});

describe("числа, которые расходились с книгой", () => {
  it("подготовленные заклинатели начинают с пяти заговоров", () => {
    for (const [className, name] of [
      ["бард", "Заклинательство барда"],
      ["друид", "Заклинательство друида"],
    ] as const) {
      expect(feature(className, name).effect).toContain("пяти заговоров");
    }
  });

  it("Ярость варвара даёт временные хиты и вдвое меньший бонус лёгкому оружию", () => {
    const text = feature("варвар", "Ярость").effect;
    expect(text).toContain("временные хиты");
    expect(text).toContain("вдвое меньше");
    expect(text).toContain("1 минуту");
  });

  it("Шквал ударов монаха складывает урон и штрафуется обычным порядком", () => {
    const text = feature("монах", "Шквал ударов").effect;
    expect(text).toContain("сопротивлений и уязвимостей");
    expect(text).toContain("обычным порядком");
  });

  it("Совершенная форма монаха не перебрасывает, а считает бросок десяткой", () => {
    const text = feature("монах", "Совершенная форма").effect;
    expect(text).toContain("равным 10");
    expect(text).not.toContain("перебр");
  });

  it("Подрыв изобретателя — два действия и эманация, а не конус", () => {
    const text = feature("изобретатель", "Подрыв").effect;
    expect(text).toContain("Два действия");
    expect(text).toContain("эманации 5 футов");
    expect(text).not.toContain("конус");
  });

  it("Скрытая атака плута работает фехтовальным и дальнобойным оружием", () => {
    const text = feature("плут", "Скрытая атака").effect;
    expect(text).toContain("фехтовальным");
    expect(text).toContain("дальнобойной");
  });
});

describe("уровни черт", () => {
  it("черты бури друида стоят на книжных уровнях", () => {
    expect(findFeatById("primal-howl")?.level).toBe(10);
    expect(findFeatById("thunderclap-spell")?.level).toBe(10);
    expect(findFeatById("uplifting-winds")?.level).toBe(16);
  });

  it("черта уровня лежит в своей корзине druidFeatsByLevel", () => {
    for (const [id, level] of [
      ["primal-howl", 10],
      ["thunderclap-spell", 10],
      ["uplifting-winds", 16],
    ] as const) {
      expect(druidFeatsByLevel[level]?.some((f) => f.id === id)).toBe(true);
    }
  });

  it("Пристальный взгляд дварфа — 17 уровня, Клеймо общины — 5", () => {
    expect(findFeatById("scrutinizing-gaze")?.level).toBe(17);
    expect(findFeatById("hold-mark")?.level).toBe(5);
  });
});

describe("родовые черты", () => {
  it("родовые «знания» обучают навыку Знание, а не дают общую черту", () => {
    for (const id of [
      "dwarven-lore",
      "elven-lore-elf",
      "elven-lore-half-elf",
      "goblin-lore",
      "halfling-lore",
      "orc-lore",
    ]) {
      expect(effect(id)).not.toContain("Дополнительные знания");
    }
  });

  it("родовое знакомство с оружием не даёт критической специализации", () => {
    for (const id of [
      "dwarven-weapon-familiarity",
      "elven-weapon-familiarity-elf",
      "goblin-weapon-familiarity",
      "gnome-weapon-familiarity",
      "halfling-weapon-familiarity",
      "orc-weapon-familiarity",
    ]) {
      expect(effect(id)).not.toContain("критическ");
    }
  });

  it("Кувырок валуна не работает, когда врагу некуда отойти", () => {
    expect(effect("boulder-roll")).toContain("некуда отойти");
  });

  it("Семенной стручок бьёт на 10 футов и штрафует скорость", () => {
    const text = effect("seedpod");
    expect(text).toContain("10 футов");
    expect(text).toContain("Скорости");
  });
});

describe("удалённое и добавленное", () => {
  it("Неуязвимого исполина в списке больше нет", () => {
    expect(findFeatById("invulnerable-juggernaut")).toBeUndefined();
    expect(findFeatById("unstoppable-juggernaut")).toBeDefined();
  });

  it("третий путь монаха предлагает только уже поднятые спасброски", () => {
    const choice = allClassChoices().find((c) => c.key === "monk-path-3");
    expect(choice).toBeDefined();
    const features = [
      { name: feature("монах", "Третий путь к совершенству").name },
    ];
    const пусто = choicesForFeatures("монах", features, {});
    expect(пусто[0]?.options).toHaveLength(0);
    const сСтойкостью = choicesForFeatures("монах", features, {
      "monk-path-1": "path-fortitude",
    });
    expect(сСтойкостью[0]?.options.map((o) => o.id)).toEqual([
      "path3-fortitude",
    ]);
    const сДвумя = choicesForFeatures("монах", features, {
      "monk-path-1": "path-fortitude",
      "monk-path-2": "path2-will",
    });
    expect(сДвумя[0]?.options.map((o) => o.id)).toEqual([
      "path3-fortitude",
      "path3-will",
    ]);
  });
});
