import { describe, it, expect } from "vitest";
import {
  createMap,
  emptyMapsState,
  lineOfSight,
  paintCell,
  setWall,
} from "@/lib/map-store";

/**
 * Взгляд от клетки к клетке.
 *
 * На боевой карте это ответ на единственный вопрос, который мастер задаёт
 * каждый ход: видит ли этот вон того. Стены стоят на рёбрах, поэтому луч
 * идёт по клеткам ортогональными шагами — иначе он проскакивал бы сквозь
 * угол комнаты, где ни одного ребра между клетками нет.
 */
function mapWith() {
  let state = emptyMapsState();
  state = createMap(state, { campaignId: "c1", name: "Проба", cols: 12, rows: 10 });
  return { state, id: state.maps[0].id };
}

describe("линия взгляда", () => {
  it("на пустом поле видно куда угодно", () => {
    const { state } = mapWith();
    const map = state.maps[0];
    expect(lineOfSight(map, { x: 1, y: 1 }, { x: 9, y: 7 })).toBe(true);
    expect(lineOfSight(map, { x: 4, y: 4 }, { x: 4, y: 4 })).toBe(true);
  });

  it("глухая стена на ребре обрывает взгляд", () => {
    const { state, id } = mapWith();
    const next = setWall(state, id, 5, 3, "v", "wall");
    expect(lineOfSight(next.maps[0], { x: 4, y: 3 }, { x: 6, y: 3 })).toBe(false);
    // Соседний ряд не задет: стена стоит на одном ребре, а не поперёк карты.
    expect(lineOfSight(next.maps[0], { x: 4, y: 4 }, { x: 6, y: 4 })).toBe(true);
  });

  it("сквозь окно и открытую дверь видно, сквозь закрытую — нет", () => {
    const { state, id } = mapWith();
    const window = setWall(state, id, 5, 3, "v", "window");
    expect(lineOfSight(window.maps[0], { x: 4, y: 3 }, { x: 6, y: 3 })).toBe(true);
    const open = setWall(state, id, 5, 3, "v", "doorOpen");
    expect(lineOfSight(open.maps[0], { x: 4, y: 3 }, { x: 6, y: 3 })).toBe(true);
    const shut = setWall(state, id, 5, 3, "v", "door");
    expect(lineOfSight(shut.maps[0], { x: 4, y: 3 }, { x: 6, y: 3 })).toBe(false);
  });

  it("клетка, которая сама закрывает обзор, обрывает луч", () => {
    const { state, id } = mapWith();
    const next = paintCell(state, id, 5, 3, "wall");
    expect(lineOfSight(next.maps[0], { x: 3, y: 3 }, { x: 7, y: 3 })).toBe(false);
  });

  it("взгляд не проскакивает сквозь угол", () => {
    // Клетка (5,3) закрыта с запада и с юга: из (4,4) наискось в (6,2) луч
    // обязан упереться, хотя ни одного ребра ровно по диагонали нет.
    const { state, id } = mapWith();
    let next = setWall(state, id, 5, 3, "v", "wall");
    next = setWall(next, id, 5, 4, "h", "wall");
    expect(lineOfSight(next.maps[0], { x: 4, y: 4 }, { x: 6, y: 2 })).toBe(false);
  });

  it("взгляд симметричен", () => {
    const { state, id } = mapWith();
    const next = setWall(state, id, 5, 3, "v", "wall");
    const map = next.maps[0];
    expect(lineOfSight(map, { x: 2, y: 3 }, { x: 8, y: 3 })).toBe(
      lineOfSight(map, { x: 8, y: 3 }, { x: 2, y: 3 }),
    );
  });
});
