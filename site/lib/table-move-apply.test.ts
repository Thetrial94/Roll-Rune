/**
 * Применение шага игрока: правило одно на два экрана, поэтому и проверка одна.
 */

import { describe, expect, it } from "vitest";
import { applyPlayerMove } from "@/lib/table-move-apply";
import type { MapsState, MapToken } from "@/lib/map-store";

function token(patch: Partial<MapToken> & { id: string; name: string }): MapToken {
  return { kind: "player", size: "medium", x: 1, y: 1, ...patch };
}

function state(tokens: MapToken[]): MapsState {
  return {
    maps: [
      {
        id: "m1",
        campaignId: null,
        background: null,
        name: "Склеп",
        cols: 12,
        rows: 12,
        cellFeet: 5,
        level: 0,
        levels: [{ name: "Этаж 1", terrain: {}, baseTerrain: "floor", walls: {}, props: [], fog: "" }],
        tokens,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    currentId: "m1",
  };
}

const move = (patch: Partial<{ token: string; x: number; y: number; by: string }> = {}) => ({
  token: "t1",
  x: 4,
  y: 6,
  at: "2026-09-05T12:00:00.000Z",
  by: "Гром",
  ...patch,
});

const spot = (next: MapsState, id: string) => {
  const t = next.maps[0].tokens.find((x) => x.id === id);
  return t ? `${t.x},${t.y}` : "нет";
};

describe("шаг игрока", () => {
  it("своя фишка переезжает", () => {
    const next = applyPlayerMove(state([token({ id: "t1", name: "Гром" })]), move());
    expect(spot(next, "t1")).toBe("4,6");
  });

  it("имя сверяется без учёта регистра и пробелов", () => {
    const next = applyPlayerMove(state([token({ id: "t1", name: "Гром" })]), move({ by: "  гром " }));
    expect(spot(next, "t1")).toBe("4,6");
  });

  it("чужую фишку игрок не двигает", () => {
    const before = state([token({ id: "t1", name: "Гром" })]);
    const next = applyPlayerMove(before, move({ by: "Совсем другой" }));
    expect(next).toBe(before);
  });

  it("без имени шаг не применяется", () => {
    const before = state([token({ id: "t1", name: "Гром" })]);
    expect(applyPlayerMove(before, { token: "t1", x: 2, y: 2, at: "2026-09-05T12:00:00.000Z" })).toBe(before);
  });

  it("противника, ловушку и метку не двигают вовсе", () => {
    for (const kind of ["foe", "hazard", "marker"] as const) {
      const before = state([token({ id: "t1", name: "Тролль", kind })]);
      const next = applyPlayerMove(before, move({ by: "Тролль" }));
      expect(next, kind).toBe(before);
    }
  });

  it("незнакомая фишка ничего не ломает", () => {
    const before = state([token({ id: "t1", name: "Гром" })]);
    expect(applyPlayerMove(before, move({ token: "нет-такой" }))).toBe(before);
  });
});
