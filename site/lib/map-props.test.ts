/**
 * Предметы обстановки: рисунок и правила расстановки.
 */

import { describe, expect, it } from "vitest";
import { PROP_LABEL, PROP_ORDER, propArt } from "@/lib/map-props";
import {
  activeLevel,
  addProp,
  clearProps,
  createMap,
  emptyMapsState,
  getCurrentMap,
  isBlocked,
  isDifficult,
  propAt,
  removeProp,
  resizeMap,
  normalizeMapsState,
  findPreset,
  applyPreset,
  seededRandom,
} from "@/lib/map-store";

function board(cols = 8, rows = 6) {
  const state = createMap(emptyMapsState(), { name: "Зал", cols, rows, campaignId: null });
  return { state, id: getCurrentMap(state)!.id };
}

describe("рисунок предметов", () => {
  it("есть у каждого вида", () => {
    for (const kind of PROP_ORDER) {
      expect(propArt(kind, 1, 1).length, kind).toBeGreaterThan(0);
    }
  });

  it("у каждого вида есть название", () => {
    for (const kind of PROP_ORDER) {
      expect(PROP_LABEL[kind]).toBeTruthy();
    }
  });

  it("повторяется при каждой отрисовке", () => {
    expect(propArt("campfire", 3, 4)).toEqual(propArt("campfire", 3, 4));
  });
});

describe("расстановка", () => {
  it("предмет встаёт в клетку", () => {
    const { state, id } = board();
    const next = addProp(state, id, "barrel", 2, 3);
    expect(propAt(getCurrentMap(next)!, 2, 3)?.kind).toBe("barrel");
  });

  it("в клетке всегда один предмет: новый вытесняет прежний", () => {
    const { state, id } = board();
    let next = addProp(state, id, "barrel", 2, 3);
    next = addProp(next, id, "table", 2, 3);
    const map = getCurrentMap(next)!;
    expect(activeLevel(map).props).toHaveLength(1);
    expect(propAt(map, 2, 3)?.kind).toBe("table");
  });

  it("за пределами поля предмет не ставится", () => {
    const { state, id } = board();
    expect(activeLevel(getCurrentMap(addProp(state, id, "barrel", 99, 1))!).props).toHaveLength(0);
    expect(activeLevel(getCurrentMap(addProp(state, id, "barrel", -1, 1))!).props).toHaveLength(0);
  });

  it("предмет убирается из клетки", () => {
    const { state, id } = board();
    const withProp = addProp(state, id, "chest", 1, 1);
    const without = removeProp(withProp, id, 1, 1);
    expect(activeLevel(getCurrentMap(without)!).props).toHaveLength(0);
  });

  it("убрать всё разом", () => {
    const { state, id } = board();
    let next = addProp(state, id, "barrel", 1, 1);
    next = addProp(next, id, "crate", 2, 2);
    expect(activeLevel(getCurrentMap(clearProps(next, id))!).props).toHaveLength(0);
  });

  it("предметы не меняют правил передвижения", () => {
    const { state, id } = board();
    const next = addProp(state, id, "column", 2, 2);
    const map = getCurrentMap(next)!;
    expect(isBlocked(map, 2, 2)).toBe(false);
    expect(isDifficult(map, 2, 2)).toBe(false);
  });

  it("при уменьшении поля лишние предметы отбрасываются", () => {
    const { state, id } = board(10, 10);
    let next = addProp(state, id, "barrel", 9, 9);
    next = addProp(next, id, "crate", 1, 1);
    const smaller = getCurrentMap(resizeMap(next, id, 5, 5))!;
    expect(activeLevel(smaller).props).toHaveLength(1);
    expect(propAt(smaller, 1, 1)?.kind).toBe("crate");
  });
});

describe("чтение из хранилища", () => {
  it("карты прежних версий получают пустой список", () => {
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
    expect(activeLevel(normalizeMapsState(raw).maps[0]).props).toEqual([]);
  });

  it("мусор в списке предметов не проходит", () => {
    const raw = {
      maps: [
        {
          id: "m1", campaignId: null, name: "Зал", cols: 6, rows: 5, cellFeet: 5,
          terrain: {}, baseTerrain: "floor", fog: "", background: null, tokens: [],
          props: [
            { id: "p1", kind: "barrel", x: 1, y: 1 },
            { id: "p2", kind: "дракон", x: 2, y: 2 },
            { kind: "crate", x: 99, y: 99 },
            null,
          ],
          createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      currentId: "m1",
    };
    const props = activeLevel(normalizeMapsState(raw).maps[0]).props;
    expect(props).toHaveLength(2);
    expect(props[0].kind).toBe("barrel");
    // Предмет без имени получает своё, а координаты подрезаются под поле.
    expect(props[1].id).toBeTruthy();
    expect(props[1].x).toBeLessThan(6);
    expect(props[1].y).toBeLessThan(5);
  });
});

describe("заготовки карт", () => {
  it("подземелье с комнатами связно: до любой клетки пола можно дойти", () => {
    const preset = findPreset("warren")!;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const built = preset.build(30, 24, seededRandom(attempt + 1));
      const walkable = (x: number, y: number) => {
        const t = built.terrain[`${x},${y}`] ?? built.baseTerrain;
        return t !== "wall";
      };

      // Обход в ширину от первой проходимой клетки.
      let start: [number, number] | null = null;
      for (let y = 0; y < 24 && !start; y += 1) {
        for (let x = 0; x < 30 && !start; x += 1) {
          if (walkable(x, y)) start = [x, y];
        }
      }
      expect(start).not.toBeNull();

      const seen = new Set<string>();
      const queue: [number, number][] = [start!];
      while (queue.length) {
        const [x, y] = queue.pop()!;
        const key = `${x},${y}`;
        if (seen.has(key) || x < 0 || y < 0 || x >= 30 || y >= 24) continue;
        if (!walkable(x, y)) continue;
        seen.add(key);
        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }

      let total = 0;
      for (let y = 0; y < 24; y += 1) {
        for (let x = 0; x < 30; x += 1) if (walkable(x, y)) total += 1;
      }
      expect(seen.size).toBe(total);
    }
  });

  it("подземелье ставит обстановку только на пол", () => {
    const built = findPreset("warren")!.build(28, 22, seededRandom(7));
    expect(built.props!.length).toBeGreaterThan(0);
    for (const prop of built.props!) {
      expect(built.terrain[`${prop.x},${prop.y}`]).toBe("floor");
    }
  });

  it("деревня даёт улицу, дома со стенами по границам и колодец", () => {
    const built = findPreset("village")!.build(30, 20, seededRandom(11));
    const types = Object.values(built.terrain);
    expect(types).toContain("road");
    // Стены дома стоят на рёбрах, а не съедают клетки: внутри дома пол.
    const walls = Object.values(built.walls ?? {});
    expect(walls).toContain("wall");
    expect(walls).toContain("door");
    expect(types).toContain("floor");
    expect(built.props!.some((p) => p.kind === "well")).toBe(true);
  });

  it("пещера обнесена камнем по краю", () => {
    const built = findPreset("cavern")!.build(24, 18, seededRandom(13));
    for (let x = 0; x < 24; x += 1) {
      expect(built.terrain[`${x},0`]).toBe("wall");
      expect(built.terrain[`${x},17`]).toBe("wall");
    }
  });

  it("заготовка ставит обстановку на карту", () => {
    const { state, id } = board(30, 24);
    const next = applyPreset(state, id, "warren");
    expect(activeLevel(getCurrentMap(next)!).props.length).toBeGreaterThan(0);
    // У каждого предмета своё имя: иначе снятие одного убрало бы соседний.
    const ids = new Set(activeLevel(getCurrentMap(next)!).props.map((p) => p.id));
    expect(ids.size).toBe(activeLevel(getCurrentMap(next)!).props.length);
  });
});
