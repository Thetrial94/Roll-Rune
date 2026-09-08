import { describe, it, expect } from "vitest";
import {
  CONDITION_DEFS,
  findCondition,
  conditionValue,
  conditionLabel,
  conditionEffects,
  skillPenalty,
  addCondition,
  removeCondition,
  normalizeConditions,
  sheetConditions,
  mergeConditions,
  type ActiveCondition,
} from "@/lib/character-conditions";
import {
  emptyConditions,
  setConditions,
  conditionsOf,
  normalizeConditionsState,
} from "@/lib/conditions-store";

describe("справочник состояний", () => {
  it("состояния уникальны и подписаны", () => {
    const keys = CONDITION_DEFS.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const def of CONDITION_DEFS) {
      expect(def.name.trim().length, def.key).toBeGreaterThan(0);
      expect(def.note.trim().length, def.key).toBeGreaterThan(5);
    }
  });

  it("значение по умолчанию — единица, мусор тоже даёт единицу", () => {
    expect(conditionValue({ key: "frightened" })).toBe(1);
    expect(conditionValue({ key: "frightened", value: 0 })).toBe(1);
    expect(conditionValue({ key: "frightened", value: -3 })).toBe(1);
    expect(conditionValue({ key: "fatigued", value: 5 })).toBe(0);
  });

  it("подпись показывает значение только там, где оно есть", () => {
    expect(conditionLabel({ key: "enfeebled", value: 2 })).toBe("Ослаблен 2");
    expect(conditionLabel({ key: "fatigued" })).toBe("Утомлён");
  });

  it("неизвестное состояние не находится", () => {
    expect(findCondition("нет-такого")).toBeUndefined();
  });
});

describe("поправки от состояний", () => {
  it("без состояний ничего не меняется", () => {
    const fx = conditionEffects([]);
    expect(fx.ac).toBe(0);
    expect(fx.attackMelee).toBe(0);
    expect(fx.notes).toEqual([]);
  });

  it("напуган бьёт по всему", () => {
    const fx = conditionEffects([{ key: "frightened", value: 2 }]);
    expect(fx.attackMelee).toBe(-2);
    expect(fx.attackRanged).toBe(-2);
    expect(fx.fortitude).toBe(-2);
    expect(fx.reflex).toBe(-2);
    expect(fx.will).toBe(-2);
    expect(fx.perception).toBe(-2);
    expect(fx.skills.charisma).toBe(-2);
    // КД не проверка — напуган его не трогает.
    expect(fx.ac).toBe(0);
  });

  it("ослаблен бьёт по Силе, но не по стрельбе", () => {
    const fx = conditionEffects([{ key: "enfeebled", value: 2 }]);
    expect(fx.attackMelee).toBe(-2);
    expect(fx.attackRanged).toBe(0);
    expect(fx.skills.strength).toBe(-2);
    expect(fx.skills.dexterity).toBe(0);
  });

  it("неуклюжий бьёт по Ловкости, КД и Реакции", () => {
    const fx = conditionEffects([{ key: "clumsy", value: 1 }]);
    expect(fx.ac).toBe(-1);
    expect(fx.reflex).toBe(-1);
    expect(fx.attackRanged).toBe(-1);
    expect(fx.attackMelee).toBe(0);
    expect(fx.skills.dexterity).toBe(-1);
  });

  it("истощён бьёт по Стойкости", () => {
    const fx = conditionEffects([{ key: "drained", value: 3 }]);
    expect(fx.fortitude).toBe(-3);
    expect(fx.reflex).toBe(0);
  });

  it("отупевший бьёт по Инт, Мдр, Хар, Воле и Восприятию", () => {
    const fx = conditionEffects([{ key: "stupefied", value: 2 }]);
    expect(fx.skills.intelligence).toBe(-2);
    expect(fx.skills.wisdom).toBe(-2);
    expect(fx.skills.charisma).toBe(-2);
    expect(fx.will).toBe(-2);
    expect(fx.perception).toBe(-2);
    expect(fx.skills.strength).toBe(0);
  });

  it("утомлён, застигнут врасплох и лежит дают фиксированные штрафы", () => {
    expect(conditionEffects([{ key: "fatigued" }]).ac).toBe(-1);
    expect(conditionEffects([{ key: "flatFooted" }]).ac).toBe(-2);
    expect(conditionEffects([{ key: "prone" }]).attackMelee).toBe(-2);
  });

  it("без сознания — самый тяжёлый набор", () => {
    // Книга даёт беспамятству два разных штрафа: −4 статуса к КД, Реакции и
    // Восприятию и вдобавок застигнутость (−2 обстоятельств). Виды разные,
    // поэтому к КД они складываются.
    const fx = conditionEffects([{ key: "unconscious" }]);
    expect(fx.ac).toBe(-6);
    expect(fx.reflex).toBe(-4);
    expect(fx.perception).toBe(-4);
  });

  it("штрафы разных состояний складываются", () => {
    const fx = conditionEffects([
      { key: "frightened", value: 1 },
      { key: "clumsy", value: 2 },
      { key: "flatFooted" },
    ]);
    expect(fx.ac).toBe(-4); // 2 неуклюжести + 2 застигнутости
    expect(fx.reflex).toBe(-3); // 1 страха + 2 неуклюжести
    expect(fx.attackRanged).toBe(-3);
    expect(fx.notes).toHaveLength(3);
  });

  it("состояния без чисел ничего не портят", () => {
    // «Глух» чисел не меняет вовсе. «Схвачен» по книге делает застигнутым
    // врасплох, и это единственное, что от него считается.
    const fx = conditionEffects([{ key: "deafened" }]);
    expect(fx.ac).toBe(0);
    expect(fx.notes).toEqual([]);
  });

  it("застигнутость приходит и от схваченности, и не удваивается", () => {
    expect(conditionEffects([{ key: "grabbed" }]).ac).toBe(-2);
    expect(conditionEffects([{ key: "prone" }]).ac).toBe(-2);
    expect(
      conditionEffects([{ key: "grabbed" }, { key: "flatFooted" }]).ac,
    ).toBe(-2);
  });

  it("новые книжные состояния попали в словарь", () => {
    // Двадцать состояний Core Rulebook, которых в наборе не было: положения в
    // бою, отношения существ и состояния предметов.
    for (const key of [
      "concealed",
      "hidden",
      "undetected",
      "unnoticed",
      "observed",
      "invisible",
      "confused",
      "controlled",
      "fascinated",
      "fleeing",
      "paralyzed",
      "petrified",
      "encumbered",
      "persistentDamage",
      "broken",
      "friendly",
      "helpful",
      "indifferent",
      "unfriendly",
      "hostile",
    ]) {
      expect(findCondition(key), key).toBeTruthy();
    }
  });

  it("заворожённость и перегруз считаются числами", () => {
    const fascinated = conditionEffects([{ key: "fascinated" }]);
    expect(fascinated.perception).toBe(-2);
    expect(skillPenalty(fascinated, "Скрытность")).toBe(-2);
    const encumbered = conditionEffects([{ key: "encumbered" }]);
    expect(encumbered.ac).toBe(-1);
    expect(encumbered.reflex).toBe(-1);
  });

  it("поправка к навыку идёт от его характеристики", () => {
    const fx = conditionEffects([{ key: "enfeebled", value: 2 }]);
    expect(skillPenalty(fx, "Атлетика")).toBe(-2);
    expect(skillPenalty(fx, "Скрытность")).toBe(0);
    expect(skillPenalty(fx, "Неизвестный навык")).toBe(0);
  });
});

describe("наложение и снятие", () => {
  it("состояние добавляется со значением по умолчанию", () => {
    const list = addCondition([], "frightened");
    expect(list).toEqual([{ key: "frightened", value: 1 }]);
  });

  it("повторное наложение поднимает значение", () => {
    let list = addCondition([], "frightened");
    list = addCondition(list, "frightened");
    expect(list[0].value).toBe(2);
  });

  it("состояние без значения не дублируется", () => {
    let list = addCondition([], "prone");
    list = addCondition(list, "prone");
    expect(list).toHaveLength(1);
    expect(list[0].value).toBeUndefined();
  });

  it("снятие уменьшает значение, а с единицы убирает", () => {
    let list = addCondition([], "frightened", 2);
    list = removeCondition(list, "frightened");
    expect(list[0].value).toBe(1);
    list = removeCondition(list, "frightened");
    expect(list).toHaveLength(0);
  });

  it("можно снять состояние целиком", () => {
    const list = removeCondition(addCondition([], "frightened", 3), "frightened", {
      whole: true,
    });
    expect(list).toHaveLength(0);
  });

  it("неизвестное состояние не добавляется и не ломает снятие", () => {
    expect(addCondition([], "нет-такого")).toEqual([]);
    expect(removeCondition([], "нет-такого")).toEqual([]);
  });
});

describe("защита от битых данных", () => {
  it("мусор отбрасывается, дубли схлопываются", () => {
    const list = normalizeConditions([
      { key: "frightened", value: 2 },
      { key: "frightened", value: 3 },
      { key: "нет-такого" },
      "строка",
      null,
    ]);
    expect(list).toEqual([{ key: "frightened", value: 2 }]);
  });

  it("не массив читается как пустой список", () => {
    expect(normalizeConditions(null)).toEqual([]);
    expect(normalizeConditions("нет")).toEqual([]);
  });
});

describe("хранилище состояний", () => {
  it("состояния лежат по персонажам", () => {
    let state = emptyConditions();
    state = setConditions(state, "hero", [{ key: "prone" }]);
    state = setConditions(state, "other", [{ key: "fatigued" }]);
    expect(conditionsOf(state, "hero")).toEqual([{ key: "prone" }]);
    expect(conditionsOf(state, "other")).toEqual([{ key: "fatigued" }]);
    expect(conditionsOf(state, "третий")).toEqual([]);
    expect(conditionsOf(state, null)).toEqual([]);
  });

  it("пустой список убирает персонажа из хранилища", () => {
    let state = setConditions(emptyConditions(), "hero", [{ key: "prone" }]);
    state = setConditions(state, "hero", []);
    expect(Object.keys(state)).toEqual([]);
  });

  it("битое хранилище читается как пустое", () => {
    expect(normalizeConditionsState(null)).toEqual({});
    expect(
      normalizeConditionsState({ hero: [{ key: "нет-такого" }] }),
    ).toEqual({});
  });
});

describe("«Умирает» и «Ранен» живут на листе", () => {
  it("не сохраняются в столе: старые записи отбрасываются", () => {
    const list = normalizeConditions([
      { key: "dying", value: 2 },
      { key: "wounded", value: 1 },
      { key: "frightened", value: 2 },
    ]);
    expect(list.map((c) => c.key)).toEqual(["frightened"]);
  });

  it("собираются из чисел листа, только если больше нуля", () => {
    expect(sheetConditions({ dying: 0, wounded: 0 })).toEqual([]);
    expect(sheetConditions({ dying: 2, wounded: 1 })).toEqual([
      { key: "dying", value: 2 },
      { key: "wounded", value: 1 },
    ]);
  });

  it("подмешиваются к состояниям стола и идут первыми", () => {
    const merged = mergeConditions([{ key: "frightened", value: 1 }], {
      dying: 1,
      wounded: 0,
    });
    expect(merged.map((c) => c.key)).toEqual(["dying", "frightened"]);
  });

  it("не задваиваются, если стол всё-таки их держит", () => {
    const merged = mergeConditions(
      [
        { key: "dying", value: 3 },
        { key: "prone" },
      ],
      { dying: 1 },
    );
    expect(merged).toEqual([{ key: "dying", value: 1 }, { key: "prone" }]);
  });
});

describe("умирающий персонаж без сознания", () => {
  it("«Умирает» само даёт штрафы беспамятства", () => {
    const fx = conditionEffects([{ key: "dying", value: 1 }]);
    // −4 статуса от беспамятства плюс −2 обстоятельств застигнутости.
    expect(fx.ac).toBe(-6);
    expect(fx.reflex).toBe(-4);
    expect(fx.perception).toBe(-4);
  });

  it("вместе с «Без сознания» штраф не удваивается", () => {
    const fx = conditionEffects([
      { key: "dying", value: 2 },
      { key: "unconscious" },
    ]);
    expect(fx.ac).toBe(-6);
    expect(fx.perception).toBe(-4);
  });

  it("«Без сознания» само по себе работает как раньше", () => {
    const fx = conditionEffects([{ key: "unconscious" }]);
    expect(fx.ac).toBe(-6);
    expect(fx.reflex).toBe(-4);
  });

  it("«Ранен» чисел не меняет — это напоминание", () => {
    const fx = conditionEffects([{ key: "wounded", value: 2 }]);
    expect(fx.ac).toBe(0);
    expect(fx.attackMelee).toBe(0);
  });
});
