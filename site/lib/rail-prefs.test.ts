import { describe, it, expect } from "vitest";

import {
  DEFAULT_RAIL,
  isBattleRoute,
  normalizeRail,
  railOpen,
  withRailOpen,
} from "@/lib/rail-prefs";

describe("боевые экраны", () => {
  it("бой, трекер и стол считаются боевыми", () => {
    expect(isBattleRoute("/combat")).toBe(true);
    expect(isBattleRoute("/encounter/run")).toBe(true);
    expect(isBattleRoute("/table")).toBe(true);
  });

  it("остальные — нет", () => {
    expect(isBattleRoute("/character")).toBe(false);
    expect(isBattleRoute("/encounter")).toBe(false);
    expect(isBattleRoute("/gm/maps")).toBe(false);
  });

  it("вложенные пути боевого экрана тоже боевые", () => {
    expect(isBattleRoute("/combat/anything")).toBe(true);
  });
});

describe("предпочтения полосы", () => {
  it("по умолчанию в бою закрыта, везде открыта", () => {
    expect(railOpen(DEFAULT_RAIL, true)).toBe(false);
    expect(railOpen(DEFAULT_RAIL, false)).toBe(true);
  });

  it("переключение в бою не трогает обычные экраны", () => {
    const next = withRailOpen(DEFAULT_RAIL, true, true);
    expect(next.battle).toBe(true);
    expect(next.normal).toBe(true);
  });

  it("переключение вне боя не трогает бой", () => {
    const next = withRailOpen(DEFAULT_RAIL, false, false);
    expect(next.normal).toBe(false);
    expect(next.battle).toBe(false);
  });

  it("битые данные приводятся к умолчанию", () => {
    expect(normalizeRail(null)).toEqual(DEFAULT_RAIL);
    expect(normalizeRail({ normal: "да" })).toEqual(DEFAULT_RAIL);
    expect(normalizeRail({ battle: true })).toEqual({
      normal: true,
      battle: true,
    });
  });
});
