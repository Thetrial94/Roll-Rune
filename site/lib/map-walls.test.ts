/**
 * Стены по границам клеток.
 *
 * Клетка целиком под стену уходить не должна: стена дома — это ладонь камня,
 * а клетка — полтора метра. Комната три на три превращалась в один шаг
 * посередине. Здесь проверяется, что стена стоит на ребре, место не занимает,
 * и при этом честно останавливает движение и свет.
 */

import { describe, expect, it } from "vitest";
import {
  blocksStep,
  blocksView,
  createMap,
  drawRoom,
  edgeBetween,
  emptyMapsState,
  fillFog,
  getCurrentMap,
  isHidden,
  nearestEdge,
  normalizeMapsState,
  resizeMap,
  revealFrom,
  setWall,
  terrainAt,
  toggleWallDoor,
  wallAt,
  wallBetween,
  wallKey,
} from "@/lib/map-store";

function board(cols = 10, rows = 8) {
  const state = createMap(emptyMapsState(), { name: "Дом", cols, rows, campaignId: null });
  return { state, id: getCurrentMap(state)!.id };
}

describe("рёбра между клетками", () => {
  it("общее ребро у пары соседей одно, с какой стороны ни спроси", () => {
    expect(edgeBetween(2, 2, 3, 2)).toEqual({ x: 3, y: 2, side: "v" });
    expect(edgeBetween(3, 2, 2, 2)).toEqual({ x: 3, y: 2, side: "v" });
    expect(edgeBetween(2, 2, 2, 3)).toEqual({ x: 2, y: 3, side: "h" });
    expect(edgeBetween(2, 3, 2, 2)).toEqual({ x: 2, y: 3, side: "h" });
  });

  it("у клеток не по соседству общего ребра нет", () => {
    expect(edgeBetween(2, 2, 4, 2)).toBeNull();
    expect(edgeBetween(2, 2, 3, 3)).toBeNull();
  });

  it("ближайшая граница определяется по месту нажатия внутри клетки", () => {
    expect(nearestEdge(4, 4, 0.5, 0.05)).toEqual({ x: 4, y: 4, side: "h" });
    expect(nearestEdge(4, 4, 0.5, 0.95)).toEqual({ x: 4, y: 5, side: "h" });
    expect(nearestEdge(4, 4, 0.05, 0.5)).toEqual({ x: 4, y: 4, side: "v" });
    expect(nearestEdge(4, 4, 0.95, 0.5)).toEqual({ x: 5, y: 4, side: "v" });
  });
});

describe("постановка стен", () => {
  it("стена встаёт на ребро и не занимает клетку", () => {
    const { state, id } = board();
    const next = setWall(state, id, 3, 3, "v", "wall");
    const map = getCurrentMap(next)!;
    expect(wallAt(map, 3, 3, "v")).toBe("wall");
    // Обе клетки по сторонам стены остались проходимыми.
    expect(terrainAt(map, 2, 3)).toBe("floor");
    expect(terrainAt(map, 3, 3)).toBe("floor");
  });

  it("стена видна с обеих сторон как одна и та же", () => {
    const { state, id } = board();
    const map = getCurrentMap(setWall(state, id, 3, 3, "v", "wall"))!;
    expect(wallBetween(map, 2, 3, 3, 3)).toBe("wall");
    expect(wallBetween(map, 3, 3, 2, 3)).toBe("wall");
  });

  it("стена снимается тем же вызовом", () => {
    const { state, id } = board();
    let next = setWall(state, id, 3, 3, "v", "wall");
    next = setWall(next, id, 3, 3, "v", null);
    expect(wallAt(getCurrentMap(next)!, 3, 3, "v")).toBeNull();
  });

  it("за пределы поля стена не ставится", () => {
    const { state, id } = board(6, 5);
    expect(setWall(state, id, 7, 1, "v", "wall")).toBe(state);
    expect(setWall(state, id, 1, 9, "h", "wall")).toBe(state);
    // А на самую границу — ставится: правый край поля это ребро с x = cols.
    expect(wallAt(getCurrentMap(setWall(state, id, 6, 1, "v", "wall"))!, 6, 1, "v")).toBe("wall");
  });
});

describe("движение и обзор", () => {
  it("стена останавливает шаг, открытая дверь — нет", () => {
    const { state, id } = board();
    const withWall = getCurrentMap(setWall(state, id, 3, 3, "v", "wall"))!;
    expect(blocksStep(withWall, 2, 3, 3, 3)).toBe(true);

    const withDoor = getCurrentMap(setWall(state, id, 3, 3, "v", "doorOpen"))!;
    expect(blocksStep(withDoor, 2, 3, 3, 3)).toBe(false);
  });

  it("окно не пускает, но сквозь него видно", () => {
    const { state, id } = board();
    const map = getCurrentMap(setWall(state, id, 3, 3, "v", "window"))!;
    expect(blocksStep(map, 2, 3, 3, 3)).toBe(true);
    expect(blocksView(map, 2, 3, 3, 3)).toBe(false);
  });

  it("закрытая дверь не пускает и не просвечивает", () => {
    const { state, id } = board();
    const map = getCurrentMap(setWall(state, id, 3, 3, "v", "door"))!;
    expect(blocksStep(map, 2, 3, 3, 3)).toBe(true);
    expect(blocksView(map, 2, 3, 3, 3)).toBe(true);
  });

  it("дверь открывается и закрывается", () => {
    const { state, id } = board();
    let next = setWall(state, id, 3, 3, "v", "door");
    next = toggleWallDoor(next, id, 3, 3, "v");
    expect(wallAt(getCurrentMap(next)!, 3, 3, "v")).toBe("doorOpen");
    next = toggleWallDoor(next, id, 3, 3, "v");
    expect(wallAt(getCurrentMap(next)!, 3, 3, "v")).toBe("door");
  });

  it("переключать нечего, если на ребре стена", () => {
    const { state, id } = board();
    const withWall = setWall(state, id, 3, 3, "v", "wall");
    expect(toggleWallDoor(withWall, id, 3, 3, "v")).toBe(withWall);
  });
});

describe("комната из перегородок", () => {
  it("внутри комнаты пол во всех клетках, стены по границам", () => {
    const { state, id } = board(12, 10);
    const map = getCurrentMap(drawRoom(state, id, 2, 2, 5, 5))!;
    for (let y = 2; y <= 5; y += 1) {
      for (let x = 2; x <= 5; x += 1) expect(terrainAt(map, x, y)).toBe("floor");
    }
    expect(wallAt(map, 2, 2, "h")).toBe("wall");
    expect(wallAt(map, 2, 2, "v")).toBe("wall");
    expect(wallAt(map, 5, 6, "h")).toBeTruthy();
  });

  it("свет из комнаты не выходит сквозь стены", () => {
    const { state, id } = board(12, 10);
    let next = fillFog(state, id, true);
    next = drawRoom(next, id, 2, 2, 5, 5);
    next = revealFrom(next, id, 3, 3);
    const map = getCurrentMap(next)!;
    expect(isHidden(map, 3, 3)).toBe(false);
    expect(isHidden(map, 5, 5)).toBe(false);
    // Через две клетки за стеной уже темно.
    expect(isHidden(map, 8, 3)).toBe(true);
    expect(isHidden(map, 3, 8)).toBe(true);
  });

  it("сквозь открытую дверь свет выходит", () => {
    const { state, id } = board(12, 12);
    let next = fillFog(state, id, true);
    next = drawRoom(next, id, 2, 2, 5, 5);
    // Дверь стоит посередине нижней стены — открываем её.
    const doorX = Math.floor((2 + 5) / 2);
    next = setWall(next, id, doorX, 6, "h", "doorOpen");
    next = revealFrom(next, id, 3, 3);
    expect(isHidden(getCurrentMap(next)!, doorX, 7)).toBe(false);
  });
});

describe("чтение и правка карты", () => {
  it("карты прежних версий получают пустой список стен", () => {
    const raw = {
      maps: [
        {
          id: "m1", campaignId: null, name: "Старая", cols: 6, rows: 5, cellFeet: 5,
          terrain: {}, baseTerrain: "floor", fog: "", background: null, tokens: [],
          createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      currentId: "m1",
    };
    expect(normalizeMapsState(raw).maps[0].walls).toEqual({});
  });

  it("мусор среди стен отбрасывается", () => {
    const raw = {
      maps: [
        {
          id: "m1", campaignId: null, name: "Зал", cols: 6, rows: 5, cellFeet: 5,
          terrain: {}, baseTerrain: "floor", fog: "", background: null, tokens: [],
          walls: {
            [wallKey(1, 1, "v")]: "wall",
            [wallKey(2, 2, "h")]: "лужа",
            "1,1,z": "wall",
            [wallKey(99, 1, "v")]: "wall",
          },
          createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      currentId: "m1",
    };
    expect(Object.keys(normalizeMapsState(raw).maps[0].walls)).toEqual([wallKey(1, 1, "v")]);
  });

  it("при уменьшении поля лишние стены отбрасываются", () => {
    const { state, id } = board(12, 10);
    let next = setWall(state, id, 9, 9, "v", "wall");
    next = setWall(next, id, 1, 1, "v", "wall");
    const smaller = getCurrentMap(resizeMap(next, id, 5, 5))!;
    expect(Object.keys(smaller.walls)).toEqual([wallKey(1, 1, "v")]);
  });
});
