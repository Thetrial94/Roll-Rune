import { describe, expect, it } from "vitest";
import type { TrackerState } from "./tracker";
import {
  battleSummary,
  battlesForCampaign,
  emptyBattlesState,
  finishBattle,
  getCurrentBattle,
  migrateLegacyTracker,
  normalizeBattlesState,
  removeBattle,
  renameBattle,
  setCurrentBattle,
  sortedBattles,
  startBattle,
  updateBattleState,
} from "./battles-store";

function tracker(overrides: Partial<TrackerState> = {}): TrackerState {
  return {
    id: "enc-1",
    title: "Засада у моста",
    round: 1,
    turnIndex: 0,
    order: [
      {
        id: "cr-1",
        baseName: "Гоблин",
        name: "Гоблин",
        kind: "creature",
        initiative: null,
        hp: 6,
        hpMax: 6,
        conditions: [],
        dead: false,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function withBattle() {
  return startBattle(
    emptyBattlesState(),
    { tracker: tracker(), campaignId: "c1" },
    { id: "b1", now: "2026-01-01T00:00:00.000Z" }
  );
}

describe("журнал боёв", () => {
  it("сохраняет награду за бой", () => {
    const state = startBattle(
      emptyBattlesState(),
      { tracker: tracker(), xpAward: 80 },
      { id: "b1" }
    );
    expect(state.battles[0].xpAward).toBe(80);
  });

  it("без награды в бою стоит ноль", () => {
    expect(withBattle().battles[0].xpAward).toBe(0);
  });

  it("запускает бой и делает его открытым", () => {
    const state = withBattle();
    expect(state.battles).toHaveLength(1);
    expect(state.currentId).toBe("b1");
    expect(getCurrentBattle(state)?.title).toBe("Засада у моста");
    expect(state.battles[0].status).toBe("active");
    expect(state.battles[0].campaignId).toBe("c1");
  });

  it("новый бой не затирает предыдущий", () => {
    let state = withBattle();
    state = startBattle(
      state,
      { tracker: tracker({ id: "enc-2", title: "Второй" }), campaignId: "c1" },
      { id: "b2", now: "2026-01-02T00:00:00.000Z" }
    );
    expect(state.battles).toHaveLength(2);
    expect(state.currentId).toBe("b2");
    // Первый бой на месте и доступен для возврата.
    expect(state.battles.find((b) => b.id === "b1")).toBeTruthy();
  });

  it("сохраняет ход боя", () => {
    let state = withBattle();
    const advanced = tracker({ round: 4, turnIndex: 0 });
    state = updateBattleState(state, "b1", advanced, "2026-01-03T00:00:00.000Z");
    expect(state.battles[0].state.round).toBe(4);
    expect(state.battles[0].updatedAt).toBe("2026-01-03T00:00:00.000Z");
  });

  it("переключается между боями", () => {
    let state = withBattle();
    state = startBattle(
      state,
      { tracker: tracker({ id: "enc-2" }), campaignId: "c1" },
      { id: "b2" }
    );
    state = setCurrentBattle(state, "b1");
    expect(getCurrentBattle(state)?.id).toBe("b1");
  });

  it("не открывает несуществующий бой", () => {
    const state = withBattle();
    expect(setCurrentBattle(state, "нет-такого")).toBe(state);
  });

  it("переименование меняет заголовок и внутри трекера", () => {
    let state = renameBattle(withBattle(), "b1", "  Бой у ворот  ");
    expect(state.battles[0].title).toBe("Бой у ворот");
    expect(state.battles[0].state.title).toBe("Бой у ворот");
    state = renameBattle(state, "b1", "   ");
    expect(state.battles[0].title).toBe("Бой у ворот");
  });

  it("завершение закрывает бой, но не удаляет его", () => {
    const state = finishBattle(withBattle(), "b1", "2026-01-05T00:00:00.000Z");
    expect(state.battles[0].status).toBe("finished");
    expect(state.currentId).toBeNull();
    expect(state.battles).toHaveLength(1);
  });

  it("удаление снимает открытый бой", () => {
    const state = removeBattle(withBattle(), "b1");
    expect(state.battles).toHaveLength(0);
    expect(state.currentId).toBeNull();
  });

  it("идущие бои идут впереди завершённых", () => {
    let state = withBattle();
    state = startBattle(
      state,
      { tracker: tracker({ id: "enc-2", title: "Второй" }) },
      { id: "b2", now: "2026-01-02T00:00:00.000Z" }
    );
    state = finishBattle(state, "b2", "2026-01-03T00:00:00.000Z");
    expect(sortedBattles(state).map((b) => b.id)).toEqual(["b1", "b2"]);
  });

  it("фильтрует бои по кампании", () => {
    let state = withBattle();
    state = startBattle(
      state,
      { tracker: tracker({ id: "enc-2" }), campaignId: "c2" },
      { id: "b2" }
    );
    state = startBattle(
      state,
      { tracker: tracker({ id: "enc-3" }), campaignId: null },
      { id: "b3" }
    );
    expect(battlesForCampaign(state, "c1").map((b) => b.id)).toEqual(["b1"]);
    expect(battlesForCampaign(state, null).map((b) => b.id)).toEqual(["b3"]);
  });

  it("сводка считает раунд и живых", () => {
    const state = startBattle(
      emptyBattlesState(),
      {
        tracker: tracker({
          round: 3,
          order: [
            { ...tracker().order[0], id: "a", dead: false },
            { ...tracker().order[0], id: "b", dead: true },
          ],
        }),
      },
      { id: "b1" }
    );
    expect(battleSummary(state.battles[0])).toEqual({
      round: 3,
      alive: 1,
      total: 2,
    });
  });
});

describe("чтение журнала", () => {
  it("мусор превращается в пустой журнал", () => {
    expect(normalizeBattlesState(null)).toEqual(emptyBattlesState());
    expect(normalizeBattlesState({ battles: "не массив" })).toEqual(
      emptyBattlesState()
    );
  });

  it("бои без состояния трекера отбрасываются", () => {
    const restored = normalizeBattlesState({
      battles: [{ id: "b1" }, { id: "b2", state: tracker() }],
      currentId: "b1",
    });
    expect(restored.battles).toHaveLength(1);
    expect(restored.battles[0].id).toBe("b2");
    // Открытый бой не пережил чистку — журнал не держит ссылку в пустоту.
    expect(restored.currentId).toBeNull();
  });

  it("сохранённый журнал читается без потерь", () => {
    const state = withBattle();
    expect(normalizeBattlesState(JSON.parse(JSON.stringify(state)))).toEqual(
      state
    );
  });
});

describe("перенос старого боя", () => {
  it("переносит бой из старого хранилища", () => {
    const migrated = migrateLegacyTracker(emptyBattlesState(), tracker(), {
      id: "legacy",
      now: "2026-01-01T00:00:00.000Z",
    });
    expect(migrated.battles).toHaveLength(1);
    expect(migrated.battles[0].title).toBe("Засада у моста");
    expect(migrated.currentId).toBe("legacy");
  });

  it("не трогает журнал, если в нём уже есть бои", () => {
    const state = withBattle();
    expect(migrateLegacyTracker(state, tracker())).toBe(state);
  });

  it("пустой или битый старый бой не переносится", () => {
    const empty = emptyBattlesState();
    expect(migrateLegacyTracker(empty, null)).toBe(empty);
    expect(migrateLegacyTracker(empty, { id: "x", order: [] })).toBe(empty);
  });
});
