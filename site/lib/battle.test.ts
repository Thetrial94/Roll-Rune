import { describe, it, expect } from "vitest";

import {
  battleFromSession,
  battleFromTracker,
  conditionLabel,
  currentParticipant,
  healthBand,
  healthShare,
  neededRoll,
  participantsBySide,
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
