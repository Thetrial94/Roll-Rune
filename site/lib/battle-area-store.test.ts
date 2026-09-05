import { describe, it, expect } from "vitest";

import { normalizeArea } from "@/lib/battle-area-store";

describe("область заклинания в хранилище", () => {
  const good = {
    shape: "cone",
    feet: 30,
    origin: { x: 3, y: 4 },
    towards: { x: 8, y: 9 },
  };

  it("правильная запись читается как есть", () => {
    expect(normalizeArea(good)).toEqual(good);
  });

  it("чужая фигура отбрасывается", () => {
    expect(normalizeArea({ ...good, shape: "трапеция" })).toBeNull();
  });

  it("без размера или с нулевым — ничего", () => {
    expect(normalizeArea({ ...good, feet: 0 })).toBeNull();
    expect(normalizeArea({ ...good, feet: "тридцать" })).toBeNull();
  });

  it("битые точки отбрасываются", () => {
    expect(normalizeArea({ ...good, origin: { x: 1 } })).toBeNull();
    expect(normalizeArea({ ...good, towards: null })).toBeNull();
    expect(
      normalizeArea({ ...good, origin: { x: Number.NaN, y: 1 } }),
    ).toBeNull();
  });

  it("пустое — ничего", () => {
    expect(normalizeArea(null)).toBeNull();
    expect(normalizeArea("конус")).toBeNull();
  });
});
