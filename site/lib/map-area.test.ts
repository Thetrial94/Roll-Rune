import { describe, it, expect } from "vitest";
import {
  addProp,
  createMap,
  emptyMapsState,
  fillRect,
  fogRect,
  clearPropsIn,
  outlineRect,
  propAt,
  terrainAt,
  wallAt,
  isHidden,
} from "@/lib/map-store";

/**
 * Работа с областью.
 *
 * Кистью по клетке комнату десять на десять красили сто раз — и это было
 * единственным занятием при подготовке карты. Выделение области закрывает её
 * одним движением, а стены при этом остаются на границах клеток: комната три
 * на три — девять клеток, где можно стоять, а не семь.
 */
function mapWith() {
  let state = emptyMapsState();
  state = createMap(state, { campaignId: "c1", name: "Проба", cols: 10, rows: 8 });
  const map = state.maps[0];
  return { state, id: map.id };
}

describe("заливка области", () => {
  it("красит прямоугольник и не трогает соседей", () => {
    const { state, id } = mapWith();
    const next = fillRect(state, id, { x: 2, y: 2 }, { x: 4, y: 3 }, "grass");
    const m = next.maps[0];
    for (let y = 2; y <= 3; y++) {
      for (let x = 2; x <= 4; x++) expect(terrainAt(m, x, y)).toBe("grass");
    }
    expect(terrainAt(m, 1, 2)).not.toBe("grass");
    expect(terrainAt(m, 5, 2)).not.toBe("grass");
    expect(terrainAt(m, 2, 4)).not.toBe("grass");
  });

  it("углы можно указать в любом порядке", () => {
    const { state, id } = mapWith();
    const a = fillRect(state, id, { x: 4, y: 3 }, { x: 2, y: 2 }, "water");
    expect(terrainAt(a.maps[0], 3, 2)).toBe("water");
  });

  it("за край карты не вылезает", () => {
    const { state, id } = mapWith();
    const next = fillRect(state, id, { x: -5, y: -5 }, { x: 99, y: 99 }, "sand");
    const m = next.maps[0];
    expect(terrainAt(m, 0, 0)).toBe("sand");
    expect(terrainAt(m, 9, 7)).toBe("sand");
  });
});

describe("стены по контуру", () => {
  it("встают по границам, а не по клеткам", () => {
    const { state, id } = mapWith();
    const m = outlineRect(state, id, { x: 2, y: 2 }, { x: 4, y: 4 }, "wall").maps[0];
    // Верх и низ.
    expect(wallAt(m, 2, 2, "h")).toBe("wall");
    expect(wallAt(m, 4, 5, "h")).toBe("wall");
    // Лево и право.
    expect(wallAt(m, 2, 3, "v")).toBe("wall");
    expect(wallAt(m, 5, 3, "v")).toBe("wall");
    // Внутри стен нет: все девять клеток остаются проходимыми.
    expect(wallAt(m, 3, 3, "v")).toBeNull();
    expect(terrainAt(m, 3, 3)).not.toBe("wall");
  });

  it("null снимает контур", () => {
    const { state, id } = mapWith();
    const put = outlineRect(state, id, { x: 1, y: 1 }, { x: 3, y: 3 }, "wall");
    const off = outlineRect(put, id, { x: 1, y: 1 }, { x: 3, y: 3 }, null);
    expect(wallAt(off.maps[0], 1, 1, "h")).toBeNull();
  });
});

describe("предметы и туман в области", () => {
  it("предметы внутри убираются, снаружи остаются", () => {
    const { state, id } = mapWith();
    let next = addProp(state, id, "barrel", 3, 3);
    next = addProp(next, id, "barrel", 8, 6);
    next = clearPropsIn(next, id, { x: 2, y: 2 }, { x: 5, y: 5 });
    expect(propAt(next.maps[0], 3, 3)).toBeNull();
    expect(propAt(next.maps[0], 8, 6)).not.toBeNull();
  });

  it("туман ложится и снимается по области", () => {
    const { state, id } = mapWith();
    const hidden = fogRect(state, id, { x: 0, y: 0 }, { x: 2, y: 2 }, true);
    expect(isHidden(hidden.maps[0], 1, 1)).toBe(true);
    expect(isHidden(hidden.maps[0], 5, 5)).toBe(false);
    const open = fogRect(hidden, id, { x: 0, y: 0 }, { x: 2, y: 2 }, false);
    expect(isHidden(open.maps[0], 1, 1)).toBe(false);
    // Пустой туман хранится пустой строкой, а не рядом нулей.
    expect(open.maps[0].levels[open.maps[0].level].fog).toBe("");
  });
});
