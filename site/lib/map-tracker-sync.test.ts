import { describe, it, expect } from "vitest";
import {
  pullTokensFromTracker,
  pushTokensToTracker,
  combatantHp,
  linkStats,
} from "@/lib/map-tracker-sync";
import { emptyLevel, type BattleMap, type MapToken } from "@/lib/map-store";
import type { Combatant } from "@/lib/tracker";

function combatant(patch: Partial<Combatant> = {}): Combatant {
  return {
    id: "cr1",
    baseName: "Гоблин",
    name: "Гоблин 1",
    kind: "creature",
    initiative: 12,
    hp: 20,
    hpMax: 20,
    conditions: [],
    dead: false,
    ...patch,
  };
}

function token(patch: Partial<MapToken> = {}): MapToken {
  return {
    id: "t1",
    name: "Гоблин 1",
    kind: "foe",
    size: "medium",
    x: 0,
    y: 0,
    combatantId: "cr1",
    hp: 20,
    hpMax: 20,
    dead: false,
    ...patch,
  };
}

function map(tokens: MapToken[]): BattleMap {
  return {
    id: "m1",
    campaignId: null,
    name: "Карта",
    cols: 10,
    rows: 10,
    cellFeet: 5,
    levels: [emptyLevel("Этаж 1")],
    level: 0,
    background: null,
    tokens,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  } as BattleMap;
}

describe("трекер → карта", () => {
  it("хиты участника переезжают на фишку", () => {
    const next = pullTokensFromTracker(map([token()]), [
      combatant({ hp: 7 }),
    ]);
    expect(next.tokens[0].hp).toBe(7);
  });

  it("павший участник помечает фишку павшей", () => {
    const next = pullTokensFromTracker(map([token()]), [
      combatant({ hp: 0, dead: true }),
    ]);
    expect(next.tokens[0].dead).toBe(true);
  });

  it("оживший участник снимает пометку с фишки", () => {
    const next = pullTokensFromTracker(map([token({ hp: 0, dead: true })]), [
      combatant({ hp: 5 }),
    ]);
    expect(next.tokens[0].dead).toBe(false);
    expect(next.tokens[0].hp).toBe(5);
  });

  it("предел хитов тоже переезжает", () => {
    const next = pullTokensFromTracker(map([token()]), [
      combatant({ hp: 30, hpMax: 30 }),
    ]);
    expect(next.tokens[0].hpMax).toBe(30);
  });

  it("фишка без связи с боем не трогается", () => {
    const loose = token({ id: "t2", combatantId: null, hp: 3 });
    const next = pullTokensFromTracker(map([loose]), [combatant({ hp: 7 })]);
    expect(next.tokens[0].hp).toBe(3);
  });

  it("без изменений возвращается та же карта", () => {
    const base = map([token()]);
    expect(pullTokensFromTracker(base, [combatant()])).toBe(base);
  });

  it("пустая очередь карту не трогает", () => {
    const base = map([token()]);
    expect(pullTokensFromTracker(base, [])).toBe(base);
  });
});

describe("карта → трекер", () => {
  it("урон по фишке доходит до участника", () => {
    const next = pushTokensToTracker(
      [combatant()],
      [token({ hp: 4 })],
    );
    expect(next[0].hp).toBe(4);
  });

  it("павшая фишка помечает участника павшим", () => {
    const next = pushTokensToTracker(
      [combatant()],
      [token({ hp: 0, dead: true })],
    );
    expect(next[0].dead).toBe(true);
    expect(next[0].hp).toBe(0);
  });

  it("хиты выше предела обрезаются", () => {
    const next = pushTokensToTracker(
      [combatant()],
      [token({ hp: 99, hpMax: 20 })],
    );
    expect(next[0].hp).toBe(20);
  });

  it("фишка без хитов участника не трогает", () => {
    const base = [combatant({ hp: 11 })];
    const next = pushTokensToTracker(base, [
      { ...token(), hp: undefined, hpMax: undefined },
    ]);
    expect(next).toBe(base);
  });

  it("чужие участники остаются как есть", () => {
    const order = [combatant(), combatant({ id: "cr2", hp: 15 })];
    const next = pushTokensToTracker(order, [token({ hp: 2 })]);
    expect(next[1].hp).toBe(15);
    expect(next[1]).toBe(order[1]);
  });

  it("без изменений возвращается та же очередь", () => {
    const order = [combatant()];
    expect(pushTokensToTracker(order, [token()])).toBe(order);
  });

  it("круг не зацикливается: после обмена обе стороны совпадают", () => {
    const order = pushTokensToTracker([combatant()], [token({ hp: 6 })]);
    const back = pullTokensFromTracker(map([token({ hp: 6 })]), order);
    expect(back.tokens[0].hp).toBe(6);
    expect(pushTokensToTracker(order, back.tokens)).toBe(order);
  });
});

describe("сводка связи", () => {
  it("считает связанные, свободные и разошедшиеся фишки", () => {
    const stats = linkStats(
      map([
        token(),
        token({ id: "t2", combatantId: "cr2", hp: 9 }),
        token({ id: "t3", combatantId: null }),
      ]),
      [combatant(), combatant({ id: "cr2", hp: 3 })],
    );
    expect(stats).toEqual({ linked: 2, loose: 1, drifted: 1 });
  });

  it("хиты участников собираются по идентификатору", () => {
    const byId = combatantHp([combatant(), combatant({ id: "cr2", hp: 4 })]);
    expect(byId.cr2.hp).toBe(4);
    expect(byId.cr1.dead).toBe(false);
  });
});
