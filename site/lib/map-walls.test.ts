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
  activeLevel,
  addLevel,
  addToken,
  blocksStep,
  blocksView,
  createMap,
  drawRoom,
  drawTower,
  drawBuilding,
  BUILD_SHAPE_LABEL,
  BUILD_SHAPE_ORDER,
  edgeBetween,
  emptyMapsState,
  fillFog,
  getCurrentMap,
  isHidden,
  isStairs,
  levelCount,
  nearestEdge,
  normalizeMapsState,
  paintCell,
  removeLevel,
  setBaseTerrain,
  renameLevel,
  setLevel,
  tokensOnLevel,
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
      for (let x = 2; x <= 5; x += 1) {
        // У дальней от двери стены стоит лестница — она тоже проходима.
        const type = terrainAt(map, x, y);
        expect(type === "floor" || type === "stairs", `${x},${y}: ${type}`).toBe(true);
      }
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
    expect(activeLevel(normalizeMapsState(raw).maps[0]).walls).toEqual({});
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
    expect(Object.keys(activeLevel(normalizeMapsState(raw).maps[0]).walls)).toEqual([wallKey(1, 1, "v")]);
  });

  it("при уменьшении поля лишние стены отбрасываются", () => {
    const { state, id } = board(12, 10);
    let next = setWall(state, id, 9, 9, "v", "wall");
    next = setWall(next, id, 1, 1, "v", "wall");
    const smaller = getCurrentMap(resizeMap(next, id, 5, 5))!;
    expect(Object.keys(activeLevel(smaller).walls)).toEqual([wallKey(1, 1, "v")]);
  });
});

describe("этажи", () => {
  it("новая карта — один этаж", () => {
    const { state } = board();
    const map = getCurrentMap(state)!;
    expect(levelCount(map)).toBe(1);
    expect(map.level).toBe(0);
    expect(activeLevel(map).name).toBe("Этаж 1");
  });

  it("этаж добавляется и сразу открывается", () => {
    const { state, id } = board();
    const map = getCurrentMap(addLevel(state, id))!;
    expect(levelCount(map)).toBe(2);
    expect(map.level).toBe(1);
  });

  it("этажи не мешают друг другу: стены и местность у каждого свои", () => {
    const { state, id } = board();
    let next = setWall(state, id, 3, 3, "v", "wall");
    next = paintCell(next, id, 1, 1, "water");
    next = addLevel(next, id);

    // На втором этаже пусто: ни стен, ни пола — сквозь пустоту виден нижний.
    const upper = getCurrentMap(next)!;
    expect(wallAt(upper, 3, 3, "v")).toBeNull();
    expect(terrainAt(upper, 1, 1)).toBe("void");

    // Строим на втором и возвращаемся: первый остался как был.
    next = setWall(next, id, 5, 5, "v", "wall");
    next = setLevel(next, id, 0);
    const lower = getCurrentMap(next)!;
    expect(wallAt(lower, 3, 3, "v")).toBe("wall");
    expect(wallAt(lower, 5, 5, "v")).toBeNull();
    expect(terrainAt(lower, 1, 1)).toBe("water");
  });

  it("туман у каждого этажа свой", () => {
    const { state, id } = board();
    let next = fillFog(state, id, true);
    next = addLevel(next, id);
    expect(isHidden(getCurrentMap(next)!, 1, 1)).toBe(false);
    next = setLevel(next, id, 0);
    expect(isHidden(getCurrentMap(next)!, 1, 1)).toBe(true);
  });

  it("фишка появляется на открытом этаже и видна только на нём", () => {
    const { state, id } = board();
    let next = addToken(state, id, { name: "Страж", x: 2, y: 2 });
    next = addLevel(next, id);
    next = addToken(next, id, { name: "Лучник", x: 4, y: 4 });

    const upper = getCurrentMap(next)!;
    expect(upper.tokens).toHaveLength(2);
    expect(tokensOnLevel(upper).map((t) => t.name)).toEqual(["Лучник"]);

    next = setLevel(next, id, 0);
    expect(tokensOnLevel(getCurrentMap(next)!).map((t) => t.name)).toEqual(["Страж"]);
  });

  it("последний этаж не убирается", () => {
    const { state, id } = board();
    expect(removeLevel(state, id, 0)).toBe(state);
  });

  it("убранный этаж уносит свои фишки, остальные съезжают вниз", () => {
    const { state, id } = board();
    let next = addToken(state, id, { name: "Первый", x: 1, y: 1 });
    next = addLevel(next, id);
    next = addToken(next, id, { name: "Второй", x: 2, y: 2 });
    next = addLevel(next, id);
    next = addToken(next, id, { name: "Третий", x: 3, y: 3 });

    next = removeLevel(next, id, 1);
    const map = getCurrentMap(next)!;
    expect(levelCount(map)).toBe(2);
    expect(map.tokens.map((t) => t.name)).toEqual(["Первый", "Третий"]);
    expect(map.tokens.find((t) => t.name === "Третий")!.level).toBe(1);
  });

  it("этаж переименовывается", () => {
    const { state, id } = board();
    const map = getCurrentMap(renameLevel(state, id, 0, "Подвал"))!;
    expect(activeLevel(map).name).toBe("Подвал");
  });

  it("карта прежней версии становится картой с одним этажом", () => {
    const raw = {
      maps: [
        {
          id: "m1", campaignId: null, name: "Старая", cols: 8, rows: 6, cellFeet: 5,
          terrain: { "1,1": "water" }, baseTerrain: "grass", fog: "", background: null,
          tokens: [], walls: { "2,2,v": "wall" },
          createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      currentId: "m1",
    };
    const map = normalizeMapsState(raw).maps[0];
    expect(levelCount(map)).toBe(1);
    expect(terrainAt(map, 1, 1)).toBe("water");
    expect(activeLevel(map).baseTerrain).toBe("grass");
    expect(wallAt(map, 2, 2, "v")).toBe("wall");
  });
});

describe("круглая башня", () => {
  it("внутри пол, стены обходят круг", () => {
    const { state, id } = board(14, 14);
    // Фон делаем травой: тогда видно, что угол описанного прямоугольника
    // остался снаружи башни, а не превратился в её пол.
    const grass = setBaseTerrain(state, id, "grass");
    const map = getCurrentMap(drawTower(grass, id, 3, 3, 9, 9))!;
    expect(terrainAt(map, 6, 6)).toBe("floor");
    expect(terrainAt(map, 3, 3)).toBe("grass");
    // Стена есть сверху над серединой и снизу под ней.
    expect(wallAt(map, 6, 3, "h")).toBe("wall");
    expect(Object.values(activeLevel(map).walls)).toContain("door");
  });

  it("стены стоят ровно там, где круг кончается", () => {
    const { state, id } = board(14, 14);
    const map = getCurrentMap(drawTower(state, id, 3, 3, 9, 9))!;
    const level = activeLevel(map);
    // Внутри башни стен нет: перегородки только по контуру.
    expect(level.walls[wallKey(6, 6, "v")]).toBeUndefined();
    expect(level.walls[wallKey(6, 6, "h")]).toBeUndefined();
  });

  it("слишком маленькая башня не строится", () => {
    const { state, id } = board();
    expect(drawTower(state, id, 1, 1, 2, 2)).toBe(state);
  });
});

describe("лестницы в зданиях", () => {
  it("в комнате прямой марш стоит внутри, у дальней от двери стены", () => {
    const { state, id } = board(14, 12);
    const map = getCurrentMap(drawRoom(state, id, 3, 3, 8, 8))!;
    const stairs: [number, number][] = [];
    for (let y = 0; y < 12; y += 1) {
      for (let x = 0; x < 14; x += 1) {
        if (terrainAt(map, x, y) === "stairs") stairs.push([x, y]);
      }
    }
    expect(stairs.length).toBeGreaterThanOrEqual(1);
    expect(stairs.length).toBeLessThanOrEqual(2);
    // Все ступени — внутри стен комнаты, а не снаружи.
    for (const [x, y] of stairs) {
      expect(x).toBeGreaterThanOrEqual(3);
      expect(x).toBeLessThanOrEqual(8);
      expect(y).toBeGreaterThanOrEqual(3);
      expect(y).toBeLessThanOrEqual(8);
    }
  });

  it("в маленькой комнате марш в одну клетку", () => {
    const { state, id } = board(10, 10);
    const map = getCurrentMap(drawRoom(state, id, 2, 2, 4, 3))!;
    let count = 0;
    for (let y = 0; y < 10; y += 1) {
      for (let x = 0; x < 10; x += 1) if (terrainAt(map, x, y) === "stairs") count += 1;
    }
    expect(count).toBe(1);
  });

  it("в башне винтовая лестница в одну клетку и внутри стен", () => {
    const { state, id } = board(14, 14);
    const map = getCurrentMap(drawTower(state, id, 3, 3, 9, 9))!;
    const spiral: [number, number][] = [];
    for (let y = 0; y < 14; y += 1) {
      for (let x = 0; x < 14; x += 1) {
        if (terrainAt(map, x, y) === "spiral") spiral.push([x, y]);
      }
    }
    expect(spiral).toHaveLength(1);
    const [sx, sy] = spiral[0];
    // Лестница стоит на полу башни, а не за её стеной.
    const dx = (sx + 0.5 - 6.5) / 3.5;
    const dy = (sy + 0.5 - 6.5) / 3.5;
    expect(dx * dx + dy * dy).toBeLessThanOrEqual(1);
  });

  it("лестница узнаётся по типу", () => {
    expect(isStairs("stairs")).toBe(true);
    expect(isStairs("spiral")).toBe(true);
    expect(isStairs("floor")).toBe(false);
  });
});

describe("здания не только прямоугольные", () => {
  /** Внутри здания можно стоять и на полу, и на ступенях. */
  const standable = (map: ReturnType<typeof getCurrentMap>, x: number, y: number) => {
    const t = terrainAt(map!, x, y);
    return t === "floor" || t === "stairs" || t === "spiral";
  };

  /** Клетки пола и лестниц: всё, где внутри здания можно стоять. */
  function insideCells(map: ReturnType<typeof getCurrentMap>, cols: number, rows: number) {
    const cells: [number, number][] = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const t = terrainAt(map!, x, y);
        if (t === "floor" || t === "stairs" || t === "spiral") cells.push([x, y]);
      }
    }
    return cells;
  }

  it("у каждой формы есть название и подсказка", () => {
    for (const shape of BUILD_SHAPE_ORDER) {
      expect(BUILD_SHAPE_LABEL[shape], shape).toBeTruthy();
    }
    // Прямоугольник и башня остались, к ним добавились ломаные формы.
    expect(BUILD_SHAPE_ORDER).toContain("ell");
    expect(BUILD_SHAPE_ORDER).toContain("yard");
    expect(BUILD_SHAPE_ORDER).toContain("cross");
  });

  it("буквой Г: дальний от начала угол остаётся снаружи", () => {
    const { state, id } = board(16, 16);
    const grass = setBaseTerrain(state, id, "grass");
    // Тянем от левого верхнего угла — значит вырезан правый нижний.
    const map = getCurrentMap(drawBuilding(grass, id, "ell", 2, 2, 9, 9))!;
    expect(standable(map, 2, 2)).toBe(true);
    expect(standable(map, 9, 2)).toBe(true);
    expect(standable(map, 2, 9)).toBe(true);
    // Вырезанный угол — снаружи здания, там прежняя трава.
    expect(terrainAt(map, 9, 9)).toBe("grass");
    expect(terrainAt(map, 8, 8)).toBe("grass");
  });

  it("буквой Г: вырез поворачивается вслед за движением мыши", () => {
    const { state, id } = board(16, 16);
    const grass = setBaseTerrain(state, id, "grass");
    // Тянем от правого нижнего угла к левому верхнему — вырезан левый верхний.
    const map = getCurrentMap(drawBuilding(grass, id, "ell", 9, 9, 2, 2))!;
    expect(terrainAt(map, 2, 2)).toBe("grass");
    expect(standable(map, 9, 9)).toBe(true);
  });

  it("буквой П: проём внутри, крылья по краям", () => {
    const { state, id } = board(18, 16);
    const grass = setBaseTerrain(state, id, "grass");
    const map = getCurrentMap(drawBuilding(grass, id, "yard", 2, 2, 11, 9))!;
    // Крылья по краям.
    expect(standable(map, 2, 9)).toBe(true);
    expect(standable(map, 11, 9)).toBe(true);
    // Между ними двор — снаружи здания.
    expect(terrainAt(map, 6, 9)).toBe("grass");
    // Задняя стенка на месте: сверху дом сплошной.
    expect(standable(map, 6, 2)).toBe(true);
  });

  it("крестом: срезаны все четыре угла", () => {
    const { state, id } = board(16, 16);
    const grass = setBaseTerrain(state, id, "grass");
    const map = getCurrentMap(drawBuilding(grass, id, "cross", 2, 2, 10, 10))!;
    for (const [x, y] of [[2, 2], [10, 2], [2, 10], [10, 10]]) {
      expect(terrainAt(map, x, y), `${x},${y}`).toBe("grass");
    }
    // Середина и концы крыльев — внутри.
    expect(standable(map, 6, 6)).toBe(true);
    expect(standable(map, 6, 2)).toBe(true);
    expect(standable(map, 2, 6)).toBe(true);
  });

  it("у любой формы стены идут по контуру, а внутри их нет", () => {
    const { state, id } = board(18, 18);
    // Фон — трава: иначе полом окажется вся карта и «внутри» потеряет смысл.
    const grass = setBaseTerrain(state, id, "grass");
    for (const shape of BUILD_SHAPE_ORDER) {
      const map = getCurrentMap(drawBuilding(grass, id, shape, 3, 3, 11, 11))!;
      const level = activeLevel(map);
      const cells = insideCells(map, 18, 18);
      expect(cells.length, shape).toBeGreaterThan(0);

      for (const [x, y] of cells) {
        const isInside = (cx: number, cy: number) =>
          cells.some(([ax, ay]) => ax === cx && ay === cy);
        // Между двумя внутренними клетками перегородки быть не должно.
        if (isInside(x + 1, y)) {
          expect(level.walls[wallKey(x + 1, y, "v")], `${shape} ${x},${y}`).toBeUndefined();
        }
        if (isInside(x, y + 1)) {
          expect(level.walls[wallKey(x, y + 1, "h")], `${shape} ${x},${y}`).toBeUndefined();
        }
        // А на границе с улицей — обязательно стена или дверь.
        if (!isInside(x, y - 1)) {
          expect(level.walls[wallKey(x, y, "h")], `${shape} ${x},${y}`).toBeTruthy();
        }
      }
    }
  });

  it("в каждом здании есть дверь, и она на стене здания", () => {
    const { state, id } = board(18, 18);
    const grass = setBaseTerrain(state, id, "grass");
    for (const shape of BUILD_SHAPE_ORDER) {
      const map = getCurrentMap(drawBuilding(grass, id, shape, 3, 3, 11, 11))!;
      const level = activeLevel(map);
      const doors = Object.entries(level.walls).filter(([, kind]) => kind === "door");
      expect(doors, shape).toHaveLength(1);
      // Дверь стоит под клеткой, где можно стоять: в пустоту она не смотрит.
      const [key] = doors[0];
      const [dx, dy] = key.split(",").map(Number);
      expect(standable(map, dx, dy - 1), shape).toBe(true);
    }
  });

  it("в каждом здании есть лестница, и она внутри стен", () => {
    const { state, id } = board(18, 18);
    const grass = setBaseTerrain(state, id, "grass");
    for (const shape of BUILD_SHAPE_ORDER) {
      const map = getCurrentMap(drawBuilding(grass, id, shape, 3, 3, 11, 11))!;
      let steps = 0;
      for (let y = 0; y < 18; y += 1) {
        for (let x = 0; x < 18; x += 1) {
          const t = terrainAt(map, x, y);
          if (t !== "stairs" && t !== "spiral") continue;
          steps += 1;
          expect(x >= 3 && x <= 11 && y >= 3 && y <= 11, `${shape} ${x},${y}`).toBe(true);
        }
      }
      expect(steps, shape).toBeGreaterThanOrEqual(1);
      expect(steps, shape).toBeLessThanOrEqual(2);
    }
  });

  it("на маленьком следе ломаная форма становится комнатой, а не пропадает", () => {
    const { state, id } = board(12, 12);
    const grass = setBaseTerrain(state, id, "grass");
    const map = getCurrentMap(drawBuilding(grass, id, "cross", 2, 2, 4, 4))!;
    // Три на три — для креста мало, поэтому просто комната: углы на месте.
    expect(standable(map, 2, 2)).toBe(true);
    expect(standable(map, 4, 4)).toBe(true);
  });
});

describe("дом по частям", () => {
  /** Сколько в здании дверей и сколько клеток занято лестницей. */
  function counts(map: ReturnType<typeof getCurrentMap>, cols: number, rows: number) {
    const level = activeLevel(map!);
    const doors = Object.entries(level.walls).filter(
      ([, kind]) => kind === "door" || kind === "doorOpen",
    );
    let steps = 0;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const t = terrainAt(map!, x, y);
        if (t === "stairs" || t === "spiral") steps += 1;
      }
    }
    return { doors: doors.map(([key]) => key), steps };
  }

  it("вторая часть вплотную к первой становится крылом: проём вместо глухой стены", () => {
    const { state, id } = board(20, 16);
    const grass = setBaseTerrain(state, id, "grass");
    let next = drawRoom(grass, id, 2, 2, 5, 7);
    next = drawRoom(next, id, 6, 2, 9, 7);
    const map = getCurrentMap(next)!;
    const level = activeLevel(map);

    // Общая стена осталась перегородкой, но в ней прорублен проход.
    const sharedKeys = [2, 3, 4, 5, 6, 7].map((y) => wallKey(6, y, "v"));
    const kinds = sharedKeys.map((k) => level.walls[k]);
    expect(kinds.filter((k) => k === "door")).toHaveLength(1);
    expect(kinds.every((k) => k === "wall" || k === "door")).toBe(true);

    // Крыльцо на весь дом одно, и лестница одна.
    const { doors, steps } = counts(map, 20, 16);
    const outer = doors.filter((k) => k.endsWith(",h"));
    expect(outer, doors.join(" ")).toHaveLength(1);
    expect(steps).toBeLessThanOrEqual(2);
  });

  it("крыло можно пристроить и сверху, и сбоку", () => {
    const { state, id } = board(20, 16);
    const grass = setBaseTerrain(state, id, "grass");
    let next = drawRoom(grass, id, 4, 6, 9, 11);
    next = drawRoom(next, id, 4, 2, 9, 5); // сверху, вплотную
    const level = activeLevel(getCurrentMap(next)!);
    const kinds = [4, 5, 6, 7, 8, 9].map((x) => level.walls[wallKey(x, 6, "h")]);
    expect(kinds.filter((k) => k === "door")).toHaveLength(1);
    // Внешняя дверь по-прежнему одна — та, что у первой части.
    const { doors } = counts(getCurrentMap(next)!, 20, 16);
    expect(doors).toHaveLength(2); // крыльцо и проём между крыльями
  });

  it("между частями с зазором в клетку — два отдельных дома", () => {
    const { state, id } = board(20, 16);
    const grass = setBaseTerrain(state, id, "grass");
    let next = drawRoom(grass, id, 2, 2, 5, 7);
    next = drawRoom(next, id, 7, 2, 10, 7);
    const map = getCurrentMap(next)!;
    const { doors, steps } = counts(map, 20, 16);
    // У каждого дома своё крыльцо и своя лестница.
    expect(doors.every((k) => k.endsWith(",h"))).toBe(true);
    expect(doors).toHaveLength(2);
    expect(steps).toBeGreaterThanOrEqual(3);
  });

  it("если на общей стене уже есть дверь, второй проём не прорубается", () => {
    const { state, id } = board(20, 16);
    const grass = setBaseTerrain(state, id, "grass");
    let next = drawRoom(grass, id, 2, 2, 5, 7);
    // Пристраиваем снизу: там у первой части уже стоит входная дверь.
    next = drawRoom(next, id, 2, 8, 5, 12);
    const level = activeLevel(getCurrentMap(next)!);
    const between = [2, 3, 4, 5].map((x) => level.walls[wallKey(x, 8, "h")]);
    expect(between.filter((k) => k === "door")).toHaveLength(1);
  });

  it("новая часть поверх старой не оставляет стен посреди комнаты", () => {
    const { state, id } = board(20, 16);
    const grass = setBaseTerrain(state, id, "grass");
    let next = drawRoom(grass, id, 2, 2, 7, 7);
    next = drawRoom(next, id, 4, 4, 9, 9);
    const level = activeLevel(getCurrentMap(next)!);
    // Прежняя правая стена дома оказалась внутри новой части — её нет.
    expect(level.walls[wallKey(8, 5, "v")]).toBeUndefined();
    // И прежняя нижняя.
    expect(level.walls[wallKey(5, 8, "h")]).toBeUndefined();
  });

  it("башню тоже можно пристроить к дому", () => {
    const { state, id } = board(22, 18);
    const grass = setBaseTerrain(state, id, "grass");
    let next = drawRoom(grass, id, 2, 4, 8, 10);
    next = drawBuilding(next, id, "tower", 9, 4, 15, 10);
    const map = getCurrentMap(next)!;
    const level = activeLevel(map);
    // Круглая стена башни местами касается стены дома — там появился проход.
    const shared = [4, 5, 6, 7, 8, 9, 10]
      .map((y) => level.walls[wallKey(9, y, "v")])
      .filter((k) => k === "door");
    expect(shared).toHaveLength(1);
    // Винтовой лестницы у пристройки нет: подниматься есть где.
    const { steps } = counts(map, 22, 18);
    expect(steps).toBeLessThanOrEqual(2);
  });
});
