import { describe, it, expect } from "vitest";

import {
  battleFromSession,
  battleFromTable,
  battleFromTracker,
  conditionLabel,
  conditionsFromTable,
  currentParticipant,
  healthBand,
  healthShare,
  neededRoll,
  participantsBySide,
  upcomingTurns,
} from "@/lib/battle";

const tracker = {
  id: "b1",
  title: "Засада",
  round: 2,
  turnIndex: 1,
  order: [
    {
      id: "p1", name: "Мираэль", kind: "player", initiative: 21,
      hp: 40, hpMax: 58, ac: 21, conditions: [], dead: false,
    },
    {
      id: "f1", name: "Гоблин 1", kind: "creature", initiative: 18,
      hp: 6, hpMax: 6, ac: 16,
      conditions: [{ name: "Напуган", value: 2 }], dead: false,
      creatureId: "goblin",
    },
    {
      id: "h1", name: "Яма", kind: "hazard", initiative: null,
      hp: 0, hpMax: 0, conditions: [], dead: false,
    },
  ],
};

describe("бой мастера приводится к общему виду", () => {
  it("стороны расставлены по виду участника", () => {
    const view = battleFromTracker(tracker);
    expect(view.order.map((p) => p.side)).toEqual(["player", "foe", "hazard"]);
  });

  it("раунд, очередь и название переносятся", () => {
    const view = battleFromTracker(tracker);
    expect(view.round).toBe(2);
    expect(view.turnIndex).toBe(1);
    expect(view.title).toBe("Засада");
  });

  it("свой участник помечается", () => {
    const view = battleFromTracker(tracker, "p1");
    expect(view.order[0].isSelf).toBe(true);
    expect(view.order[1].isSelf).toBe(false);
  });

  it("состояния со значением сохраняются", () => {
    const view = battleFromTracker(tracker);
    expect(view.order[1].conditions).toEqual([{ name: "Напуган", value: 2 }]);
  });
});

describe("бой игрока приводится к общему виду", () => {
  const session = {
    round: 1,
    turnIndex: 0,
    order: [
      { id: "me", name: "Я", kind: "player", initiative: 15, hp: 20, hpMax: 20, isSelf: true },
      { id: "a1", name: "Ксандр", kind: "ally", initiative: 12, hp: 30, hpMax: 30 },
      { id: "f1", name: "Орк", kind: "foe", initiative: 9, hp: 0, hpMax: 25 },
    ],
  };

  it("свой — игрок, остальные союзники — союзники", () => {
    const view = battleFromSession(session);
    expect(view.order.map((p) => p.side)).toEqual(["player", "ally", "foe"]);
  });

  it("нулевые хиты считаются повержением", () => {
    const view = battleFromSession(session);
    expect(view.order[2].dead).toBe(true);
  });
});

describe("состав по сторонам", () => {
  it("опасности идут к противникам", () => {
    const view = battleFromTracker(tracker);
    const { allies, foes } = participantsBySide(view);
    expect(allies.map((p) => p.name)).toEqual(["Мираэль"]);
    expect(foes.map((p) => p.name)).toEqual(["Гоблин 1", "Яма"]);
  });

  it("чей ход — по индексу очереди", () => {
    expect(currentParticipant(battleFromTracker(tracker))?.name).toBe("Гоблин 1");
  });
});

describe("грубая полоса здоровья", () => {
  it("ступени идут сверху вниз", () => {
    expect(healthBand(58, 58)).toBe("unharmed");
    expect(healthBand(50, 58)).toBe("scratched");
    expect(healthBand(29, 58)).toBe("wounded");
    expect(healthBand(28, 58)).toBe("bloodied");
    expect(healthBand(20, 58)).toBe("bloodied");
    expect(healthBand(5, 58)).toBe("critical");
    expect(healthBand(0, 58)).toBe("down");
  });

  it("ровно половина — ещё «Ранен», а не «Тяжело ранен»", () => {
    expect(healthBand(30, 60)).toBe("wounded");
    expect(healthBand(29, 60)).toBe("bloodied");
  });

  it("отрицательные хиты — тоже повержен", () => {
    expect(healthBand(-4, 58)).toBe("down");
  });

  it("у участника без хитов (опасность) полоса не ломается", () => {
    expect(healthBand(0, 0)).toBe("down");
    expect(healthShare(0, 0)).toBe(0);
  });

  it("доля не выходит за границы", () => {
    expect(healthShare(70, 58)).toBe(1);
    expect(healthShare(-5, 58)).toBe(0);
  });
});

describe("подпись состояния", () => {
  it("значение и длительность попадают в подпись", () => {
    expect(conditionLabel({ name: "Напуган", value: 2 })).toBe("Напуган 2");
    expect(conditionLabel({ name: "Замедлен", value: 1, rounds: 2 })).toBe(
      "Замедлен 1 (2 р.)",
    );
    expect(conditionLabel({ name: "Схвачен" })).toBe("Схвачен");
  });
});

describe("сколько нужно выбросить", () => {
  it("обычный случай — разница между КД и бонусом", () => {
    expect(neededRoll(11, 18).value).toBe(7);
    expect(neededRoll(11, 18).text).toBe("нужно 7+");
  });

  it("бонус перекрывает КД — попадает всем, кроме единицы", () => {
    const r = neededRoll(20, 18);
    expect(r.always).toBe(true);
    expect(r.text).toBe("попадает любым броском, кроме 1");
  });

  it("ровно единица тоже считается «любым броском»", () => {
    // Нужно выбросить 1 — но натуральная единица всё равно проваливает.
    expect(neededRoll(17, 18).always).toBe(true);
  });

  it("КД недостижима — только двадцатка", () => {
    const r = neededRoll(2, 25);
    expect(r.onlyTwenty).toBe(true);
    expect(r.text).toBe("только естественная 20");
  });

  it("ровно двадцать — ещё обычный случай", () => {
    expect(neededRoll(2, 22).text).toBe("нужно 20+");
  });
});

describe("бой, пришедший со стола мастера", () => {
  const table = {
    title: "Засада",
    round: 3,
    turnIndex: 1,
    order: [
      { id: "p1", name: "Мираэль", side: "player" as const, initiative: 21,
        dead: false, hp: 20, hpMax: 58, conditions: [] },
      { id: "p2", name: "Ксандр", side: "player" as const, initiative: 17,
        dead: false, hp: 50, hpMax: 60, conditions: [] },
      { id: "f1", name: "Орк", side: "foe" as const, initiative: 14,
        dead: false, band: "bloodied" as const, conditions: [{ name: "Напуган", value: 1 }] },
    ],
  };

  it("свой узнаётся по имени, остальные игроки — союзники", () => {
    const view = battleFromTable(table, "Мираэль");
    expect(view.order.map((p) => p.side)).toEqual(["player", "ally", "foe"]);
    expect(view.order[0].isSelf).toBe(true);
    expect(view.order[1].isSelf).toBe(false);
  });

  it("у своих хиты как есть", () => {
    const view = battleFromTable(table, "Мираэль");
    expect(view.order[0].hp).toBe(20);
    expect(view.order[0].hpMax).toBe(58);
  });

  it("у противника полоса рисуется по ступени, а не по числам", () => {
    const view = battleFromTable(table, "Мираэль");
    const foe = view.order[2];
    expect(foe.hpMax).toBe(100);
    expect(healthBand(foe.hp, foe.hpMax)).toBe("bloodied");
  });

  it("раунд и очередь переносятся", () => {
    const view = battleFromTable(table, "Мираэль");
    expect(view.round).toBe(3);
    expect(currentParticipant(view)?.name).toBe("Ксандр");
  });

  it("без своего имени все игроки — союзники", () => {
    const view = battleFromTable(table);
    expect(view.order.every((p) => !p.isSelf)).toBe(true);
  });
});

describe("состояния мастера доходят до броска игрока", () => {
  const view = battleFromTable(
    {
      title: "Засада",
      round: 1,
      turnIndex: 0,
      order: [
        {
          id: "p1", name: "Мираэль", side: "player" as const, initiative: 20,
          dead: false, hp: 40, hpMax: 58,
          conditions: [
            { key: "frightened", name: "Напуган", value: 2 },
            { key: "flatFooted", name: "Застигнут врасплох" },
            // Старая запись мастера — без ключа.
            { name: "Раненый", value: 1 },
          ],
        },
        {
          id: "f1", name: "Орк", side: "foe" as const, initiative: 10,
          dead: false, band: "wounded" as const,
          conditions: [{ key: "slowed", name: "Замедлен", value: 1 }],
        },
      ],
    },
    "Мираэль",
  );

  it("берутся только состояния своего участника", () => {
    const mine = conditionsFromTable(view);
    expect(mine.map((c) => c.key)).toEqual(["frightened", "flatFooted"]);
  });

  it("значение переносится, а состояния без ключа отбрасываются", () => {
    const mine = conditionsFromTable(view);
    expect(mine[0]).toEqual({ key: "frightened", value: 2 });
    expect(mine[1]).toEqual({ key: "flatFooted" });
    expect(mine.some((c) => c.key === undefined)).toBe(false);
  });

  it("без боя — пусто", () => {
    expect(conditionsFromTable(null)).toEqual([]);
    expect(conditionsFromTable(undefined)).toEqual([]);
  });

  it("никто не помечен своим — пусто", () => {
    const anonymous = battleFromTable({
      title: "Засада",
      round: 1,
      turnIndex: 0,
      order: [
        { id: "p1", name: "Мираэль", side: "player" as const, initiative: 20,
          dead: false, hp: 40, hpMax: 58,
          conditions: [{ key: "frightened", name: "Напуган", value: 2 }] },
      ],
    });
    expect(conditionsFromTable(anonymous)).toEqual([]);
  });
});

/**
 * Ближайшие ходы. На телефоне очередь уезжает под сгиб — она и стала строкой
 * «сейчас — Гоблин, следом — вы» наверху экрана; отсюда и требования к списку.
 */
describe("ближайшие ходы", () => {
  const view = battleFromTracker(tracker);

  it("первым идёт тот, чей ход сейчас", () => {
    expect(upcomingTurns(view, 2).map((p) => p.name)).toEqual([
      currentParticipant(view)!.name,
      "Яма",
    ]);
  });

  it("список замыкается в круг", () => {
    const last = battleFromTracker({ ...tracker, turnIndex: 2 });
    expect(upcomingTurns(last, 2).map((p) => p.name)).toEqual([
      "Яма",
      "Мираэль",
    ]);
  });

  it("никого не повторяет, когда участников меньше, чем просят", () => {
    const alone = battleFromTracker({
      ...tracker,
      turnIndex: 0,
      order: [tracker.order[0]],
    });
    expect(upcomingTurns(alone, 3)).toHaveLength(1);
  });

  it("павшего не пропускает: ход переходит и к нему", () => {
    // Мастер пролистывает такой ход вручную, и подсказка обязана обещать
    // ровно то, что произойдёт, — иначе она врёт про «следом».
    const dead = battleFromTracker({
      ...tracker,
      turnIndex: 1,
      order: [
        tracker.order[0],
        tracker.order[1],
        { ...tracker.order[2], dead: true },
      ],
    });
    expect(upcomingTurns(dead, 2)[1].dead).toBe(true);
  });

  it("без участников — пусто", () => {
    expect(
      upcomingTurns(battleFromTracker({ ...tracker, turnIndex: 0, order: [] }))
    ).toEqual([]);
  });
});
