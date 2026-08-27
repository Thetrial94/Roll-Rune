import { describe, it, expect } from "vitest";
import type { CombatState } from "@/lib/combat-session";
import {
  emptyPlayerCombats,
  startCombat,
  updateCombat,
  renameCombat,
  setCurrentCombat,
  finishCombat,
  resumeCombat,
  removeCombat,
  getCurrentCombat,
  sortedCombats,
  combatsForCharacter,
  activeCombatFor,
  combatSummary,
  normalizePlayerCombats,
  trimCombats,
  MAX_SAVED_COMBATS,
  logToActiveCombat,
  strikeCountFor,
  MAX_COMBAT_LOG,
  type SavedCombat,
} from "@/lib/player-combat-store";

function combat(patch: Partial<CombatState> = {}): CombatState {
  return {
    order: [
      {
        id: "hero",
        name: "Мираэль",
        kind: "player",
        initiative: 18,
        hp: 30,
        hpMax: 40,
        isSelf: true,
        conditions: [],
      },
      {
        id: "goblin",
        name: "Гоблин",
        kind: "foe",
        initiative: 12,
        hp: 6,
        hpMax: 6,
        conditions: [],
      },
    ],
    turnIndex: 0,
    round: 1,
    actionsSpent: 0,
    reactionSpent: false,
    strikeCount: 0,
    targetId: null,
    log: [],
    revision: 0,
    ...patch,
  };
}

const T = (n: number) => `2026-01-0${n}T00:00:00.000Z`;

describe("запуск боя", () => {
  it("бой попадает в журнал и становится открытым", () => {
    const state = startCombat(
      emptyPlayerCombats(),
      { characterId: "hero", combat: combat(), title: "Схватка у моста" },
      { id: "c1", now: T(1) },
    );
    expect(state.combats).toHaveLength(1);
    expect(state.currentId).toBe("c1");
    expect(getCurrentCombat(state)?.title).toBe("Схватка у моста");
    expect(state.combats[0].status).toBe("active");
  });

  it("пустое название заменяется на «Бой»", () => {
    const state = startCombat(
      emptyPlayerCombats(),
      { characterId: "hero", combat: combat(), title: "   " },
      { id: "c1" },
    );
    expect(state.combats[0].title).toBe("Бой");
  });

  it("новый бой не затирает предыдущий", () => {
    let state = startCombat(
      emptyPlayerCombats(),
      { characterId: "hero", combat: combat() },
      { id: "c1", now: T(1) },
    );
    state = startCombat(
      state,
      { characterId: "hero", combat: combat({ round: 3 }) },
      { id: "c2", now: T(2) },
    );
    expect(state.combats.map((c) => c.id)).toEqual(["c2", "c1"]);
    expect(state.currentId).toBe("c2");
  });
});

describe("ход боя", () => {
  const base = startCombat(
    emptyPlayerCombats(),
    { characterId: "hero", combat: combat() },
    { id: "c1", now: T(1) },
  );

  it("состояние сохраняется", () => {
    const moved = updateCombat(base, "c1", combat({ round: 4 }), T(2));
    expect(moved.combats[0].state.round).toBe(4);
    expect(moved.combats[0].updatedAt).toBe(T(2));
  });

  it("то же состояние журнал не трогает", () => {
    const same = updateCombat(base, "c1", base.combats[0].state, T(2));
    expect(same).toBe(base);
  });

  it("несуществующий бой не создаётся", () => {
    expect(updateCombat(base, "нет", combat(), T(2))).toBe(base);
  });

  it("переименование работает, пустое имя игнорируется", () => {
    expect(renameCombat(base, "c1", "Засада", T(2)).combats[0].title).toBe(
      "Засада",
    );
    expect(renameCombat(base, "c1", "  ", T(2))).toBe(base);
  });
});

describe("завершение и возврат", () => {
  const base = startCombat(
    emptyPlayerCombats(),
    { characterId: "hero", combat: combat() },
    { id: "c1", now: T(1) },
  );

  it("завершённый бой закрывается на экране", () => {
    const done = finishCombat(base, "c1", T(2));
    expect(done.combats[0].status).toBe("finished");
    expect(done.currentId).toBe(null);
  });

  it("завершённый бой можно открыть заново", () => {
    const again = resumeCombat(finishCombat(base, "c1", T(2)), "c1", T(3));
    expect(again.combats[0].status).toBe("active");
    expect(again.currentId).toBe("c1");
  });

  it("удаление снимает открытый бой", () => {
    const gone = removeCombat(base, "c1");
    expect(gone.combats).toHaveLength(0);
    expect(gone.currentId).toBe(null);
  });

  it("нельзя открыть бой, которого нет", () => {
    expect(setCurrentCombat(base, "нет")).toBe(base);
  });
});

describe("выбор боя при открытии экрана", () => {
  let state = startCombat(
    emptyPlayerCombats(),
    { characterId: "hero", combat: combat() },
    { id: "c1", now: T(1) },
  );
  state = startCombat(
    state,
    { characterId: "other", combat: combat() },
    { id: "c2", now: T(2) },
  );

  it("возвращается идущий бой этого персонажа", () => {
    expect(activeCombatFor(state, "hero")?.id).toBe("c1");
  });

  it("чужие бои не подхватываются", () => {
    expect(activeCombatFor(state, "third")).toBe(null);
  });

  it("завершённый бой не подхватывается", () => {
    const done = finishCombat(state, "c1", T(3));
    expect(activeCombatFor(done, "hero")).toBe(null);
  });

  it("бои фильтруются по персонажу", () => {
    expect(combatsForCharacter(state, "hero").map((c) => c.id)).toEqual(["c1"]);
  });
});

describe("порядок и сводка", () => {
  it("идущие бои идут впереди завершённых", () => {
    let state = startCombat(
      emptyPlayerCombats(),
      { characterId: "hero", combat: combat() },
      { id: "old", now: T(1) },
    );
    state = startCombat(
      state,
      { characterId: "hero", combat: combat() },
      { id: "new", now: T(3) },
    );
    state = finishCombat(state, "new", T(4));
    expect(sortedCombats(state).map((c) => c.id)).toEqual(["old", "new"]);
  });

  it("сводка берёт раунд и хиты своего персонажа", () => {
    const state = startCombat(
      emptyPlayerCombats(),
      { characterId: "hero", combat: combat({ round: 5 }) },
      { id: "c1" },
    );
    expect(combatSummary(state.combats[0])).toEqual({
      round: 5,
      hp: 30,
      hpMax: 40,
      total: 2,
    });
  });
});

describe("лимит журнала", () => {
  function make(
    id: string,
    status: "active" | "finished",
    day: number,
  ): SavedCombat {
    return {
      id,
      characterId: "hero",
      title: id,
      state: combat(),
      status,
      createdAt: T(day),
      updatedAt: T(day),
    };
  }

  it("в пределах лимита ничего не выбрасывается", () => {
    const list = Array.from({ length: MAX_SAVED_COMBATS }, (_, i) =>
      make(`c${i}`, "active", 1),
    );
    expect(trimCombats(list)).toHaveLength(MAX_SAVED_COMBATS);
  });

  it("сверх лимита вытесняется самый старый завершённый", () => {
    const list = [
      make("свежий", "active", 9),
      ...Array.from({ length: MAX_SAVED_COMBATS - 2 }, (_, i) =>
        make(`c${i}`, "active", 5),
      ),
      make("старый-завершённый", "finished", 1),
      make("новый-завершённый", "finished", 8),
    ];
    const kept = trimCombats(list).map((c) => c.id);
    expect(kept).toHaveLength(MAX_SAVED_COMBATS);
    expect(kept).not.toContain("старый-завершённый");
    expect(kept).toContain("новый-завершённый");
    expect(kept).toContain("свежий");
  });
});

describe("защита от битых данных", () => {
  it("мусор превращается в пустой журнал", () => {
    expect(normalizePlayerCombats(null)).toEqual(emptyPlayerCombats());
    expect(normalizePlayerCombats("строка")).toEqual(emptyPlayerCombats());
    expect(normalizePlayerCombats({ combats: "не массив" })).toEqual(
      emptyPlayerCombats(),
    );
  });

  it("записи без боевого состояния отбрасываются", () => {
    const restored = normalizePlayerCombats({
      combats: [
        { id: "ok", characterId: "hero", state: combat(), status: "active" },
        { id: "плохой", characterId: "hero", state: { order: "нет" } },
      ],
      currentId: "плохой",
    });
    expect(restored.combats.map((c) => c.id)).toEqual(["ok"]);
    expect(restored.currentId).toBe(null);
  });
});

describe("журнал боя с листа персонажа", () => {
  const entry = { id: "r1", text: "Атлетика: 14 +9 = 23", at: 100 };

  function withActive() {
    return startCombat(
      emptyPlayerCombats(),
      { characterId: "hero", combat: combat() },
      { id: "c1", now: "2026-01-01T00:00:00.000Z" },
    );
  }

  it("бросок попадает в журнал идущего боя", () => {
    const state = logToActiveCombat(withActive(), "hero", entry);
    expect(state.combats[0].state.log[0].text).toBe("Атлетика: 14 +9 = 23");
  });

  it("без идущего боя состояние не меняется", () => {
    const base = emptyPlayerCombats();
    expect(logToActiveCombat(base, "hero", entry)).toBe(base);
  });

  it("чужой персонаж в журнал не пишет", () => {
    const base = withActive();
    expect(logToActiveCombat(base, "other", entry)).toBe(base);
  });

  it("удар поднимает счётчик серии атак", () => {
    const first = logToActiveCombat(withActive(), "hero", entry, {
      strike: true,
    });
    expect(strikeCountFor(first, "hero")).toBe(1);
    const second = logToActiveCombat(first, "hero", { ...entry, id: "r2" }, {
      strike: true,
    });
    expect(strikeCountFor(second, "hero")).toBe(2);
  });

  it("обычный бросок счётчик серии не трогает", () => {
    const state = logToActiveCombat(withActive(), "hero", entry);
    expect(strikeCountFor(state, "hero")).toBe(0);
  });

  it("журнал не растёт дальше предела", () => {
    let state = withActive();
    for (let i = 0; i < MAX_COMBAT_LOG + 5; i += 1) {
      state = logToActiveCombat(state, "hero", {
        id: `r${i}`,
        text: `бросок ${i}`,
        at: i,
      });
    }
    expect(state.combats[0].state.log).toHaveLength(MAX_COMBAT_LOG);
    expect(state.combats[0].state.log[0].text).toBe(
      `бросок ${MAX_COMBAT_LOG + 4}`,
    );
  });
});
