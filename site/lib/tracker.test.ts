import { describe, it, expect } from "vitest";
import type { EncounterEntry } from "@/lib/encounter";
import {
  type Combatant,
  type Condition,
  type TrackerState,
  buildCombatants,
  groupCombatants,
  tickConditions,
  renumber,
  sortInitiative,
  initiativeTotal,
  initiativeTargets,
  initiativeModifier,
  trackerReducer,
  createTracker,
  combatantFromCreature,
} from "./tracker";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";

function C(p: Partial<Combatant> & { id: string; baseName: string }): Combatant {
  return {
    name: p.baseName,
    kind: "creature",
    initiative: null,
    hp: 10,
    hpMax: 10,
    conditions: [],
    dead: false,
    ...p,
  };
}

describe("Автонумерация участников", () => {
  it("группа ≥2 нумеруется, одиночка — без номера", () => {
    const order = renumber([
      C({ id: "a", baseName: "Гоблин" }),
      C({ id: "b", baseName: "Гоблин" }),
      C({ id: "c", baseName: "Тролль" }),
    ]);
    expect(order.map((c) => c.name)).toEqual(["Гоблин 1", "Гоблин 2", "Тролль"]);
  });

  it("buildCombatants: труппа из 4 гоблинов → Гоблин 1..4, партия сохраняет имена", () => {
    const entries: EncounterEntry[] = [
      {
        kind: "creature",
        creature: { id: "g", name: "Гоблин", level: 1, traits: [], hp: 6, perception: 4 },
        adjustment: "NONE",
        count: 4,
      },
    ];
    const list = buildCombatants(entries, [{ name: "Ксандр", perception: 7, hp: 30 }]);
    const names = list.map((c) => c.name);
    expect(names).toContain("Ксандр");
    expect(names).toContain("Гоблин 1");
    expect(names).toContain("Гоблин 4");
    const player = list.find((c) => c.kind === "player")!;
    expect(player.name).toBe("Ксандр");
    expect(player.hpMax).toBe(30);
  });

  it("Elite увеличивает hp существа при развороте", () => {
    const entries: EncounterEntry[] = [
      {
        kind: "creature",
        creature: { id: "o", name: "Огр", level: 3, traits: [], hp: 50 },
        adjustment: "ELITE",
        count: 1,
      },
    ];
    const [ogre] = buildCombatants(entries);
    expect(ogre.hpMax).toBe(50 + 15); // уровень 3 → Elite HP +15
    expect(ogre.level).toBe(5); // 3 + 2
  });
});

describe("Сортировка инициативы", () => {
  it("по убыванию, мёртвые в конце, стабильный тай-брейк", () => {
    const order = sortInitiative([
      C({ id: "a", baseName: "A", initiative: 15 }),
      C({ id: "b", baseName: "B", initiative: 20 }),
      C({ id: "c", baseName: "C", initiative: 20 }), // равен B → сохраняет порядок после B
      C({ id: "d", baseName: "D", initiative: 25, dead: true }), // мёртв → в конец
      C({ id: "e", baseName: "E", initiative: null }), // не бросил → ниже живых с числом
    ]);
    expect(order.map((c) => c.id)).toEqual(["b", "c", "a", "e", "d"]);
  });

  /*
   * Ничья по книге: «If your result is tied with a foe's result, the adversary
   * goes first». Порядок в списке этого не решает — решает правило.
   */
  it("при равных числах противник опережает игрока, как бы ни стояли в списке", () => {
    const first = sortInitiative([
      C({ id: "hero", baseName: "Герой", kind: "player", initiative: 18 }),
      C({ id: "ogre", baseName: "Огр", initiative: 18 }),
    ]);
    expect(first.map((c) => c.id)).toEqual(["ogre", "hero"]);

    const second = sortInitiative([
      C({ id: "ogre", baseName: "Огр", initiative: 18 }),
      C({ id: "hero", baseName: "Герой", kind: "player", initiative: 18 }),
    ]);
    expect(second.map((c) => c.id)).toEqual(["ogre", "hero"]);
  });

  it("опасность при ничьей тоже идёт раньше игрока", () => {
    const order = sortInitiative([
      C({ id: "hero", baseName: "Герой", kind: "player", initiative: 12 }),
      C({ id: "trap", baseName: "Ловушка", kind: "hazard", initiative: 12 }),
    ]);
    expect(order.map((c) => c.id)).toEqual(["trap", "hero"]);
  });

  it("двое игроков при ничьей договариваются сами: порядок не переставляется", () => {
    const order = sortInitiative([
      C({ id: "p1", baseName: "Первый", kind: "player", initiative: 14 }),
      C({ id: "p2", baseName: "Второй", kind: "player", initiative: 14 }),
    ]);
    expect(order.map((c) => c.id)).toEqual(["p1", "p2"]);
  });

  it("двое существ при ничьей остаются в порядке мастера", () => {
    const order = sortInitiative([
      C({ id: "a", baseName: "Гоблин", initiative: 9 }),
      C({ id: "b", baseName: "Волк", initiative: 9 }),
    ]);
    expect(order.map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("не бросивший игрок правилом ничьей не задет: числа у него нет", () => {
    const order = sortInitiative([
      C({ id: "hero", baseName: "Герой", kind: "player", initiative: null }),
      C({ id: "ogre", baseName: "Огр", initiative: null }),
    ]);
    expect(order.map((c) => c.id)).toEqual(["hero", "ogre"]);
  });
});

describe("initiativeTotal", () => {
  it("d20 + модификатор", () => {
    expect(initiativeTotal(14, 7)).toBe(21);
    expect(initiativeTotal(1, 0)).toBe(1);
  });
});

function stateOf(order: Combatant[]): TrackerState {
  return createTracker("Бой", order, "2026-01-01T00:00:00Z");
}

describe("Ход и раунды", () => {
  it("nextTurn перебирает по кругу и увеличивает раунд, пропуская мёртвых", () => {
    let s = stateOf([
      C({ id: "a", baseName: "A" }),
      C({ id: "b", baseName: "B", dead: true }),
      C({ id: "c", baseName: "C" }),
    ]);
    expect(s.turnIndex).toBe(0);
    s = trackerReducer(s, { type: "nextTurn" }); // пропускает мёртвого b → c
    expect(s.turnIndex).toBe(2);
    expect(s.round).toBe(1);
    s = trackerReducer(s, { type: "nextTurn" }); // круг → a, раунд 2
    expect(s.turnIndex).toBe(0);
    expect(s.round).toBe(2);
  });
});

describe("HP, состояния, мёртв", () => {
  it("урон/лечение с ограничением [0, max]", () => {
    let s = stateOf([C({ id: "a", baseName: "A", hp: 10, hpMax: 10 })]);
    s = trackerReducer(s, { type: "damage", id: "a", amount: 15 });
    expect(s.order[0].hp).toBe(0);
    s = trackerReducer(s, { type: "heal", id: "a", amount: 100 });
    expect(s.order[0].hp).toBe(10);
    s = trackerReducer(s, { type: "setHp", id: "a", value: 7 });
    expect(s.order[0].hp).toBe(7);
  });
  it("toggleDead и сортировка отправляют в конец", () => {
    let s = stateOf([
      C({ id: "a", baseName: "A", initiative: 10 }),
      C({ id: "b", baseName: "B", initiative: 5 }),
    ]);
    s = trackerReducer(s, { type: "toggleDead", id: "a" });
    s = trackerReducer(s, { type: "sort" });
    expect(s.order.map((c) => c.id)).toEqual(["b", "a"]);
  });
  it("состояния с числовым значением: добавление/замена/удаление", () => {
    let s = stateOf([C({ id: "a", baseName: "A" })]);
    s = trackerReducer(s, { type: "addCondition", id: "a", name: "Напуган", value: 1 });
    s = trackerReducer(s, { type: "addCondition", id: "a", name: "Напуган", value: 2 });
    expect(s.order[0].conditions).toEqual([{ name: "Напуган", value: 2 }]);
    s = trackerReducer(s, { type: "removeCondition", id: "a", name: "Напуган" });
    expect(s.order[0].conditions).toEqual([]);
  });
});

describe("Дублирование и удаление", () => {
  it("duplicate добавляет копию и перенумеровывает группу", () => {
    let s = stateOf([C({ id: "a", baseName: "Гоблин", hp: 6, hpMax: 6 })]);
    s = trackerReducer(s, { type: "duplicate", id: "a" });
    expect(s.order.length).toBe(2);
    expect(s.order.map((c) => c.name)).toEqual(["Гоблин 1", "Гоблин 2"]);
    // remove одного → снова без номера
    const secondId = s.order[1].id;
    s = trackerReducer(s, { type: "remove", id: secondId });
    expect(s.order.map((c) => c.name)).toEqual(["Гоблин"]);
  });
  it("move меняет порядок (ручной тай-брейк)", () => {
    let s = stateOf([C({ id: "a", baseName: "A" }), C({ id: "b", baseName: "B" })]);
    s = trackerReducer(s, { type: "move", id: "b", dir: -1 });
    expect(s.order.map((c) => c.id)).toEqual(["b", "a"]);
    // выход за границы — без изменений
    s = trackerReducer(s, { type: "move", id: "b", dir: -1 });
    expect(s.order.map((c) => c.id)).toEqual(["b", "a"]);
  });
});

/* ------------------------------------------------------------------ */
/* Длительность состояний                                              */
/* ------------------------------------------------------------------ */

describe("отсчёт состояний в конце хода", () => {
  function fighter(conditions: Condition[]): Combatant {
    return {
      id: "a",
      baseName: "Воин",
      name: "Воин",
      kind: "player",
      initiative: 15,
      hp: 20,
      hpMax: 20,
      conditions,
      dead: false,
    };
  }

  function goblin(): Combatant {
    return {
      id: "b",
      baseName: "Гоблин",
      name: "Гоблин",
      kind: "creature",
      initiative: 10,
      hp: 6,
      hpMax: 6,
      conditions: [],
      dead: false,
    };
  }

  function battle(conditions: Condition[]): TrackerState {
    return {
      id: "enc",
      title: "Бой",
      round: 1,
      turnIndex: 0,
      order: [fighter(conditions), goblin()],
      createdAt: "2026-01-01T00:00:00.000Z",
    };
  }

  it("длительность уменьшается на раунд", () => {
    const next = trackerReducer(
      battle([{ name: "Замедлен", rounds: 3 }]),
      { type: "nextTurn" }
    );
    expect(next.order[0].conditions[0].rounds).toBe(2);
  });

  it("истёкшее состояние снимается само", () => {
    const next = trackerReducer(
      battle([{ name: "Замедлен", rounds: 1 }]),
      { type: "nextTurn" }
    );
    expect(next.order[0].conditions).toHaveLength(0);
  });

  it("состояние без длительности держится сколько угодно", () => {
    let state = battle([{ name: "Схвачен" }]);
    for (let i = 0; i < 5; i++) {
      state = trackerReducer(state, { type: "nextTurn" });
    }
    expect(state.order[0].conditions[0].name).toBe("Схвачен");
  });

  it("«Напуган» убывает по правилам и уходит на нуле", () => {
    let state = battle([{ name: "Напуган", value: 2 }]);
    state = trackerReducer(state, { type: "nextTurn" });
    expect(state.order[0].conditions[0].value).toBe(1);

    // Возвращаемся к воину: гоблин, затем снова воин.
    state = trackerReducer(state, { type: "nextTurn" });
    state = trackerReducer(state, { type: "nextTurn" });
    expect(state.order[0].conditions).toHaveLength(0);
  });

  it("тикает только у того, чей ход закончился", () => {
    const next = trackerReducer(
      battle([{ name: "Замедлен", rounds: 3 }]),
      { type: "nextTurn" }
    );
    // Ход был у воина — у гоблина ничего не менялось.
    expect(next.order[1].conditions).toHaveLength(0);
    expect(next.turnIndex).toBe(1);
  });

  it("состояние можно добавить сразу с длительностью", () => {
    const next = trackerReducer(battle([]), {
      type: "addCondition",
      id: "a",
      name: "Ошеломлён",
      value: 1,
      rounds: 2,
    });
    expect(next.order[0].conditions[0]).toEqual({
      name: "Ошеломлён",
      value: 1,
      rounds: 2,
    });
  });

  it("tickConditions не трогает исходный объект", () => {
    const original = fighter([{ name: "Замедлен", rounds: 2 }]);
    const ticked = tickConditions(original);
    expect(original.conditions[0].rounds).toBe(2);
    expect(ticked.conditions[0].rounds).toBe(1);
  });
});

describe("группировка одинаковых существ", () => {
  function creature(id: string, name: string): Combatant {
    return {
      id,
      baseName: name,
      name,
      kind: "creature",
      initiative: 10,
      hp: 6,
      hpMax: 6,
      conditions: [],
      dead: false,
    };
  }

  function player(id: string, name: string): Combatant {
    return { ...creature(id, name), kind: "player", initiative: 18 };
  }

  it("соседние одинаковые существа сходятся в одну строку", () => {
    const order = [
      player("p1", "Воин"),
      creature("g1", "Гоблин"),
      creature("g2", "Гоблин"),
      creature("g3", "Гоблин"),
    ];
    const groups = groupCombatants(order);
    expect(groups).toHaveLength(2);
    expect(groups[1].members).toHaveLength(3);
    expect(groups[1].baseName).toBe("Гоблин");
    expect(groups[1].indexes).toEqual([1, 2, 3]);
  });

  it("разорванные очередью не группируются", () => {
    const order = [
      creature("g1", "Гоблин"),
      player("p1", "Воин"),
      creature("g2", "Гоблин"),
    ];
    const groups = groupCombatants(order);
    expect(groups).toHaveLength(3);
  });

  it("игроки не группируются между собой", () => {
    const groups = groupCombatants([player("p1", "Воин"), player("p2", "Воин")]);
    expect(groups).toHaveLength(2);
  });

  it("разные существа остаются раздельными", () => {
    const groups = groupCombatants([
      creature("g1", "Гоблин"),
      creature("w1", "Волк"),
    ]);
    expect(groups).toHaveLength(2);
  });

  it("выключенная группировка оставляет всех по одному", () => {
    const order = [creature("g1", "Гоблин"), creature("g2", "Гоблин")];
    expect(groupCombatants(order, false)).toHaveLength(2);
  });

  it("порядок очереди сохраняется", () => {
    const order = [
      player("p1", "Воин"),
      creature("g1", "Гоблин"),
      creature("g2", "Гоблин"),
      creature("w1", "Волк"),
    ];
    const groups = groupCombatants(order);
    expect(groups.map((g) => g.baseName)).toEqual(["Воин", "Гоблин", "Волк"]);
    expect(groups.flatMap((g) => g.indexes)).toEqual([0, 1, 2, 3]);
  });

  it("пустая очередь даёт пустой список", () => {
    expect(groupCombatants([])).toEqual([]);
  });
});

describe("инициатива за существ одним нажатием", () => {
  function party(): Combatant[] {
    return [
      {
        id: "p1", baseName: "Мираэль", name: "Мираэль", kind: "player",
        initiative: null, hp: 30, hpMax: 30, conditions: [], dead: false,
        perception: 9,
      },
      {
        id: "c1", baseName: "Гоблин", name: "Гоблин 1", kind: "creature",
        initiative: null, hp: 6, hpMax: 6, conditions: [], dead: false,
        perception: 5,
      },
      {
        id: "c2", baseName: "Гоблин", name: "Гоблин 2", kind: "creature",
        initiative: null, hp: 6, hpMax: 6, conditions: [], dead: true,
        perception: 5,
      },
      {
        id: "h1", baseName: "Ловушка", name: "Ловушка", kind: "hazard",
        initiative: null, hp: 0, hpMax: 0, conditions: [], dead: false,
      },
    ];
  }

  it("бросает мастер за существ и опасности, но не за игроков", () => {
    const targets = initiativeTargets(party()).map((c) => c.id);
    expect(targets).toEqual(["c1", "h1"]);
  });

  it("модификатор берётся из Восприятия, у опасности — ноль", () => {
    const order = party();
    expect(initiativeModifier(order[1])).toBe(5);
    expect(initiativeModifier(order[3])).toBe(0);
  });

  it("бросок складывает кость с Восприятием", () => {
    const state = stateOf(party());
    const next = trackerReducer(state, {
      type: "rollInitiative",
      dice: { c1: 12, h1: 3 },
    });
    expect(next.order.find((c) => c.id === "c1")!.initiative).toBe(17);
    expect(next.order.find((c) => c.id === "h1")!.initiative).toBe(3);
  });

  it("инициатива игрока остаётся нетронутой", () => {
    const state = stateOf(party());
    const next = trackerReducer(state, {
      type: "rollInitiative",
      dice: { c1: 12 },
    });
    expect(next.order.find((c) => c.id === "p1")!.initiative).toBeNull();
  });

  it("после броска очередь сама пересортирована", () => {
    const order = party();
    order[0].initiative = 15;
    const next = trackerReducer(stateOf(order), {
      type: "rollInitiative",
      dice: { c1: 20, h1: 1 },
    });
    expect(next.order[0].id).toBe("c1");
    expect(next.turnIndex).toBe(0);
  });
});

describe("противник посреди боя", () => {
  /**
   * За столом это обычное дело: партия нашумела, и на шум пришли ещё двое.
   * Добавить их было нечем — кнопка в трекере заводила только своего, с именем
   * и хитами вручную, без статблока и без портрета. Мастер уходил в раздел
   * «Карты», ставил фишку там и вёл хиты отдельно от трекера.
   */
  const goblin = BESTIARY_CREATURES.find((c) => c.id === "goblin-warrior")!;

  it("приходит со своим: уровень, хиты, КД, Восприятие и запись бестиария", () => {
    const c = combatantFromCreature(goblin);
    expect(c.kind).toBe("creature");
    expect(c.baseName).toBe(goblin.name);
    expect(c.level).toBe(goblin.level);
    expect(c.hpMax).toBe(goblin.hp);
    expect(c.ac).toBe(goblin.ac);
    expect(c.perception).toBe(goblin.perception);
    // Статблок открывается по этой ссылке — без неё противник немой.
    expect(c.creatureId).toBe(goblin.id);
  });

  it("считается ровно так же, как при сборке столкновения", () => {
    /*
     * Проверка в обратную сторону: два пути к одному и тому же участнику —
     * через генератор столкновений и через кнопку в бою — должны давать одно
     * число. Иначе гоблин, пришедший посреди боя, окажется крепче или слабее
     * своего близнеца из первой волны.
     *
     * Сравниваем с генератором, а не с «на единицу больше»: у существа уровня
     * −1 поправка Elite поднимает уровень на две ступени, и захардкоженная
     * единица здесь соврала бы.
     */
    for (const adjustment of ["NONE", "ELITE", "WEAK"] as const) {
      const [viaEncounter] = buildCombatants([
        { kind: "creature", creature: goblin, adjustment, count: 1 },
      ]);
      const direct = combatantFromCreature(goblin, adjustment);
      expect(direct.level, adjustment).toBe(viaEncounter.level);
      expect(direct.hpMax, adjustment).toBe(viaEncounter.hpMax);
      expect(direct.ac, adjustment).toBe(viaEncounter.ac);
      expect(direct.perception, adjustment).toBe(viaEncounter.perception);
    }
  });

  it("двое одинаковых получают номера", () => {
    let state = createTracker("Бой", [], "2026-01-01T00:00:00.000Z");
    state = trackerReducer(state, {
      type: "addCombatant",
      combatant: combatantFromCreature(goblin),
    });
    state = trackerReducer(state, {
      type: "addCombatant",
      combatant: combatantFromCreature(goblin),
    });
    expect(state.order.map((c) => c.name)).toEqual([
      `${goblin.name} 1`,
      `${goblin.name} 2`,
    ]);
  });

  it("у каждого свой идентификатор — иначе урон пойдёт обоим", () => {
    const a = combatantFromCreature(goblin);
    const b = combatantFromCreature(goblin);
    expect(a.id).not.toBe(b.id);
  });
});
