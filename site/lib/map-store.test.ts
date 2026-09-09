import { describe, it, expect } from "vitest";
import {
  activeLevel,
  emptyMapsState,
  createMap,
  renameMap,
  resizeMap,
  addToken,
  moveToken,
  updateToken,
  removeToken,
  clearTokens,
  removeMap,
  setCurrentMap,
  getCurrentMap,
  sortedMaps,
  mapsForCampaign,
  clampToken,
  tokenCells,
  distanceFeet,
  normalizeMapsState,
  MIN_COLS,
  MAX_COLS,
  DEFAULT_COLS,
  DEFAULT_ROWS,
  applyPreset,
  paintCell,
  setBaseTerrain,
  clearTerrain,
  terrainAt,
  isDifficult,
  isBlocked,
  wallAt,
  damageToken,
  tokenGlyph,
  findPreset,
  cellKey,
  MAP_PRESETS,
  TERRAIN,
  TOKEN_ICONS,
  setFog,
  fillFog,
  revealFrom,
  isHidden,
  fogCount,
  toggleDoor,
  drawRoom,
  setBackground,
  updateBackground,
  blocksSight,
  isDoor,
} from "@/lib/map-store";

const T = (n: number) => `2026-01-0${n}T00:00:00.000Z`;

function base() {
  return createMap(
    emptyMapsState(),
    { name: "Склеп", campaignId: "c1", cols: 10, rows: 8 },
    { id: "m1", now: T(1) },
  );
}

describe("создание карты", () => {
  it("карта появляется и становится открытой", () => {
    const state = base();
    expect(state.maps).toHaveLength(1);
    expect(state.currentId).toBe("m1");
    expect(getCurrentMap(state)?.name).toBe("Склеп");
  });

  it("размеры по умолчанию — двадцать на пятнадцать", () => {
    const state = createMap(emptyMapsState(), {}, { id: "m" });
    expect(state.maps[0].cols).toBe(DEFAULT_COLS);
    expect(state.maps[0].rows).toBe(DEFAULT_ROWS);
    expect(state.maps[0].cellFeet).toBe(5);
  });

  it("слишком мелкое и слишком крупное поле подрезается", () => {
    const small = createMap(
      emptyMapsState(),
      { cols: 1, rows: 1 },
      { id: "a" },
    );
    expect(small.maps[0].cols).toBe(MIN_COLS);
    const huge = createMap(
      emptyMapsState(),
      { cols: 500, rows: 500 },
      { id: "b" },
    );
    expect(huge.maps[0].cols).toBe(MAX_COLS);
  });

  it("пустое имя заменяется", () => {
    const state = createMap(emptyMapsState(), { name: "   " }, { id: "m" });
    expect(state.maps[0].name).toBe("Новая карта");
  });
});

describe("фишки", () => {
  it("фишка встаёт в указанную клетку", () => {
    const state = addToken(
      base(),
      "m1",
      { name: "Гоблин", x: 3, y: 2 },
      { id: "t1" },
    );
    expect(state.maps[0].tokens[0]).toMatchObject({
      name: "Гоблин",
      x: 3,
      y: 2,
    });
  });

  it("фишка не выходит за край поля", () => {
    const state = addToken(
      base(),
      "m1",
      { name: "Гоблин", x: 99, y: 99 },
      { id: "t1" },
    );
    expect(state.maps[0].tokens[0]).toMatchObject({ x: 9, y: 7 });
  });

  it("большая фишка занимает больше клеток и не свисает за край", () => {
    const state = addToken(
      base(),
      "m1",
      { name: "Тролль", size: "huge", x: 9, y: 7 },
      { id: "t1" },
    );
    const token = state.maps[0].tokens[0];
    expect(tokenCells(token)).toBe(3);
    expect(token).toMatchObject({ x: 7, y: 5 });
  });

  it("перемещение округляет до клетки и держит в границах", () => {
    let state = addToken(base(), "m1", { name: "Гоблин" }, { id: "t1" });
    state = moveToken(state, "m1", "t1", 4.4, -3, T(2));
    expect(state.maps[0].tokens[0]).toMatchObject({ x: 4, y: 0 });
  });

  it("перемещение в ту же клетку журнал не трогает", () => {
    const state = addToken(
      base(),
      "m1",
      { name: "Гоблин", x: 2, y: 2 },
      { id: "t1" },
    );
    expect(moveToken(state, "m1", "t1", 2, 2, T(3))).toBe(state);
  });

  it("рост размера подтягивает фишку внутрь поля", () => {
    let state = addToken(
      base(),
      "m1",
      { name: "Гоблин", x: 9, y: 7 },
      { id: "t1" },
    );
    state = updateToken(state, "m1", "t1", { size: "gargantuan" }, T(2));
    expect(state.maps[0].tokens[0]).toMatchObject({ x: 6, y: 4 });
  });

  it("фишку можно пометить павшей", () => {
    let state = addToken(base(), "m1", { name: "Гоблин" }, { id: "t1" });
    state = updateToken(state, "m1", "t1", { dead: true }, T(2));
    expect(state.maps[0].tokens[0].dead).toBe(true);
  });

  it("удаление и очистка", () => {
    let state = addToken(base(), "m1", { name: "Гоблин" }, { id: "t1" });
    state = addToken(state, "m1", { name: "Орк" }, { id: "t2" });
    expect(removeToken(state, "m1", "t1", T(2)).maps[0].tokens).toHaveLength(1);
    expect(clearTokens(state, "m1", T(2)).maps[0].tokens).toHaveLength(0);
  });

  it("несуществующая фишка ничего не меняет", () => {
    const state = base();
    expect(moveToken(state, "m1", "нет", 1, 1)).toBe(state);
    expect(removeToken(state, "m1", "нет")).toBe(state);
  });
});

describe("размер поля", () => {
  it("сжатие поля подтягивает фишки внутрь", () => {
    let state = addToken(
      base(),
      "m1",
      { name: "Гоблин", x: 9, y: 7 },
      { id: "t1" },
    );
    state = resizeMap(state, "m1", 6, 6, T(2));
    expect(state.maps[0].tokens[0]).toMatchObject({ x: 5, y: 5 });
  });

  it("переименование работает, пустое имя игнорируется", () => {
    expect(renameMap(base(), "m1", "Пещера", T(2)).maps[0].name).toBe("Пещера");
    expect(renameMap(base(), "m1", "  ", T(2))).toEqual(base());
  });
});

describe("расстояние по правилам", () => {
  const map = base().maps[0];

  it("по прямой — пять футов за клетку", () => {
    expect(distanceFeet(map, { x: 0, y: 0 }, { x: 3, y: 0 })).toBe(15);
  });

  it("первая диагональ стоит одну клетку", () => {
    expect(distanceFeet(map, { x: 0, y: 0 }, { x: 1, y: 1 })).toBe(5);
  });

  it("вторая диагональ стоит две клетки", () => {
    expect(distanceFeet(map, { x: 0, y: 0 }, { x: 2, y: 2 })).toBe(15);
  });

  it("третья диагональ снова одна", () => {
    expect(distanceFeet(map, { x: 0, y: 0 }, { x: 3, y: 3 })).toBe(20);
  });

  it("смешанный ход считает диагонали и прямые", () => {
    expect(distanceFeet(map, { x: 0, y: 0 }, { x: 4, y: 2 })).toBe(25);
  });
});

describe("список карт", () => {
  it("карты фильтруются по кампании", () => {
    let state = base();
    state = createMap(
      state,
      { name: "Лес", campaignId: "c2" },
      { id: "m2", now: T(2) },
    );
    expect(mapsForCampaign(state, "c1").map((m) => m.id)).toEqual(["m1"]);
    expect(mapsForCampaign(state, "c2").map((m) => m.id)).toEqual(["m2"]);
  });

  it("сначала недавно изменённые", () => {
    let state = base();
    state = createMap(state, { name: "Лес" }, { id: "m2", now: T(3) });
    expect(sortedMaps(state).map((m) => m.id)).toEqual(["m2", "m1"]);
  });

  it("удаление снимает открытую карту", () => {
    const state = removeMap(base(), "m1");
    expect(state.maps).toHaveLength(0);
    expect(state.currentId).toBe(null);
  });

  it("нельзя открыть карту, которой нет", () => {
    const state = base();
    expect(setCurrentMap(state, "нет")).toBe(state);
  });
});

describe("границы", () => {
  it("clampToken держит фишку на поле", () => {
    const map = base().maps[0];
    expect(clampToken(map, -5, -5, "medium")).toEqual({ x: 0, y: 0 });
    expect(clampToken(map, 100, 100, "large")).toEqual({ x: 8, y: 6 });
  });
});

describe("защита от битых данных", () => {
  it("мусор превращается в пустое состояние", () => {
    expect(normalizeMapsState(null)).toEqual(emptyMapsState());
    expect(normalizeMapsState({ maps: "нет" })).toEqual(emptyMapsState());
  });

  it("битые фишки отбрасываются, остальные подрезаются под поле", () => {
    const restored = normalizeMapsState({
      maps: [
        {
          id: "m1",
          name: "Склеп",
          cols: 6,
          rows: 6,
          cellFeet: 5,
          tokens: [
            {
              id: "ok",
              name: "Гоблин",
              x: 99,
              y: 99,
              size: "medium",
              kind: "foe",
            },
            { name: "без id" },
            null,
          ],
        },
      ],
      currentId: "нет такой",
    });
    expect(restored.maps[0].tokens.map((t) => t.id)).toEqual(["ok"]);
    expect(restored.maps[0].tokens[0]).toMatchObject({ x: 5, y: 5 });
    expect(restored.currentId).toBe(null);
  });

  it("неизвестный размер и вид фишки заменяются на средний и противника", () => {
    const restored = normalizeMapsState({
      maps: [
        {
          id: "m1",
          cols: 10,
          rows: 10,
          tokens: [
            { id: "t", name: "X", size: "колоссальный", kind: "дракон" },
          ],
        },
      ],
    });
    expect(restored.maps[0].tokens[0].size).toBe("medium");
    expect(restored.maps[0].tokens[0].kind).toBe("foe");
  });
});

describe("местность", () => {
  it("по умолчанию карта — чистый пол", () => {
    const map = base().maps[0];
    expect(activeLevel(map).baseTerrain).toBe("floor");
    expect(activeLevel(map).terrain).toEqual({});
    expect(terrainAt(map, 0, 0)).toBe("floor");
  });

  it("клетка закрашивается и читается", () => {
    const state = paintCell(base(), "m1", 2, 3, "water", T(2));
    expect(terrainAt(state.maps[0], 2, 3)).toBe("water");
    expect(isDifficult(state.maps[0], 2, 3)).toBe(true);
  });

  it("стена непроходима, трава — нет", () => {
    let state = paintCell(base(), "m1", 1, 1, "wall", T(2));
    state = paintCell(state, "m1", 2, 1, "grass", T(2));
    expect(isBlocked(state.maps[0], 1, 1)).toBe(true);
    expect(isBlocked(state.maps[0], 2, 1)).toBe(false);
  });

  it("закраска в цвет фона запись не создаёт", () => {
    const start = base();
    expect(paintCell(start, "m1", 2, 3, "floor", T(2))).toBe(start);
  });

  it("повторная закраска тем же типом ничего не меняет", () => {
    const painted = paintCell(base(), "m1", 2, 3, "lava", T(2));
    expect(paintCell(painted, "m1", 2, 3, "lava", T(3))).toBe(painted);
  });

  it("возврат к фону убирает клетку из хранения", () => {
    let state = paintCell(base(), "m1", 2, 3, "lava", T(2));
    state = paintCell(state, "m1", 2, 3, "floor", T(3));
    expect(activeLevel(state.maps[0]).terrain[cellKey(2, 3)]).toBeUndefined();
  });

  it("за границей поля не рисуется", () => {
    const state = base();
    expect(paintCell(state, "m1", 99, 0, "wall")).toBe(state);
    expect(paintCell(state, "m1", -1, 0, "wall")).toBe(state);
  });

  it("смена фона выкидывает совпавшие клетки", () => {
    let state = paintCell(base(), "m1", 1, 1, "grass", T(2));
    state = paintCell(state, "m1", 2, 2, "water", T(2));
    state = setBaseTerrain(state, "m1", "grass", T(3));
    expect(activeLevel(state.maps[0]).baseTerrain).toBe("grass");
    expect(activeLevel(state.maps[0]).terrain[cellKey(1, 1)]).toBeUndefined();
    expect(activeLevel(state.maps[0]).terrain[cellKey(2, 2)]).toBe("water");
  });

  it("очистка возвращает пустое поле", () => {
    const state = clearTerrain(
      paintCell(base(), "m1", 1, 1, "wall", T(2)),
      "m1",
      T(3),
    );
    expect(activeLevel(state.maps[0]).terrain).toEqual({});
  });

  it("сжатие поля выбрасывает местность за границей", () => {
    let state = paintCell(base(), "m1", 9, 7, "wall", T(2));
    state = resizeMap(state, "m1", 6, 6, T(3));
    expect(activeLevel(state.maps[0]).terrain[cellKey(9, 7)]).toBeUndefined();
  });
});

describe("заготовки под сценарии", () => {
  it("у каждой заготовки есть подпись и подсказка", () => {
    for (const preset of MAP_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(0);
      expect(preset.hint.length).toBeGreaterThan(0);
    }
  });

  it("подземелье обносит поле стенами и ставит дверь", () => {
    const state = createMap(
      emptyMapsState(),
      { preset: "dungeon", cols: 12, rows: 10 },
      { id: "d" },
    );
    const map = state.maps[0];
    // Скала снаружи остаётся клеткой: подземелье вырублено в камне.
    expect(terrainAt(map, 0, 0)).toBe("wall");
    expect(terrainAt(map, 11, 9)).toBe("wall");
    // А перегородки внутри — кладка на границе клеток, и дверь теперь в ней.
    expect(Object.values(activeLevel(map).walls)).toContain("door");
    expect(Object.values(activeLevel(map).terrain)).not.toContain("door");
  });

  it("лес — трава с зарослями и ручьём", () => {
    const map = createMap(
      emptyMapsState(),
      { preset: "forest", cols: 20, rows: 15 },
      { id: "f" },
    ).maps[0];
    expect(activeLevel(map).baseTerrain).toBe("grass");
    const kinds = new Set(Object.values(activeLevel(map).terrain));
    expect(kinds.has("forest")).toBe(true);
    expect(kinds.has("water")).toBe(true);
  });

  it("переправа кладёт реку и переправу через неё при любом зерне", () => {
    // Река и мост встают каждый раз в новом месте, поэтому проверяем не
    // координаты, а суть: вода есть, и через неё можно перейти.
    for (const seed of [1, 2, 3, 17, 99]) {
      const map = createMap(
        emptyMapsState(),
        { preset: "crossing", cols: 20, rows: 15, seed },
        { id: `c${seed}` },
      ).maps[0];
      const types = Object.values(activeLevel(map).terrain);
      expect(types).toContain("water");
      expect(types).toContain("road");
    }
  });

  it("одно зерно — одна и та же местность", () => {
    const a = createMap(
      emptyMapsState(),
      { preset: "cave", cols: 16, rows: 12, seed: 4242 },
      { id: "a" },
    );
    const b = createMap(
      emptyMapsState(),
      { preset: "cave", cols: 16, rows: 12, seed: 4242 },
      { id: "b" },
    );
    expect(activeLevel(a.maps[0]).terrain).toEqual(activeLevel(b.maps[0]).terrain);
  });

  it("каждое построение даёт другую карту: дороги, реки и дома встают иначе", () => {
    // Мастер жмёт «перестелить» до тех пор, пока карта ему не понравится —
    // значит, повторно та же местность выпадать не должна.
    for (const key of ["dungeon", "cave", "forest", "town", "crossing", "tavern", "volcano", "tundra"]) {
      const shapes = new Set<string>();
      for (let i = 0; i < 5; i += 1) {
        const map = createMap(
          emptyMapsState(),
          { preset: key, cols: 22, rows: 16 },
          { id: `${key}${i}` },
        ).maps[0];
        // Сравнивается вся карта, а не только пол: у дома планировка живёт в
        // стенах и мебели, и «другая карта» — это другая планировка, даже
        // когда пятно пола осталось прежним.
        const level = activeLevel(map);
        shapes.add(
          JSON.stringify([level.terrain, level.walls, level.props.map((pr) => [pr.kind, pr.x, pr.y])]),
        );
      }
      expect(shapes.size, `заготовка «${key}» повторяется`).toBeGreaterThan(3);
    }
  });

  it("имя по умолчанию берётся у заготовки", () => {
    const map = createMap(emptyMapsState(), { preset: "volcano" }, { id: "v" })
      .maps[0];
    expect(map.name).toBe("Вулкан");
  });

  it("заготовку можно применить к готовой карте, фишки остаются", () => {
    let state = addToken(
      base(),
      "m1",
      { name: "Гоблин", x: 2, y: 2 },
      { id: "t1" },
    );
    state = applyPreset(state, "m1", "dungeon", T(2));
    expect(state.maps[0].tokens).toHaveLength(1);
    expect(Object.keys(activeLevel(state.maps[0]).terrain).length).toBeGreaterThan(0);
  });

  it("неизвестная заготовка ничего не портит", () => {
    const state = base();
    expect(applyPreset(state, "m1", "нет такой")).toBe(state);
    expect(findPreset("нет такой")).toBe(null);
  });

  it("у каждого типа местности есть подпись и цвет", () => {
    for (const def of Object.values(TERRAIN)) {
      expect(def.label.length).toBeGreaterThan(0);
      expect(def.fill).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("значки и внешний вид фишки", () => {
  it("значок находится по ключу", () => {
    expect(tokenGlyph("dragon")).toBe(
      TOKEN_ICONS.find((i) => i.key === "dragon")!.glyph,
    );
  });

  it("неизвестный значок не подставляется", () => {
    expect(tokenGlyph("нет")).toBe(null);
    expect(tokenGlyph(null)).toBe(null);
  });

  it("значок, цвет и картинка сохраняются на фишке", () => {
    let state = addToken(
      base(),
      "m1",
      { name: "Дракон", icon: "dragon", color: "#8b1a1a" },
      { id: "t1" },
    );
    state = updateToken(
      state,
      "m1",
      "t1",
      { avatar: "data:image/webp;base64,AAAA" },
      T(2),
    );
    expect(state.maps[0].tokens[0]).toMatchObject({
      icon: "dragon",
      color: "#8b1a1a",
      avatar: "data:image/webp;base64,AAAA",
    });
  });

  it("при чтении отбрасывается неизвестный значок и чужая картинка", () => {
    const restored = normalizeMapsState({
      maps: [
        {
          id: "m1",
          cols: 10,
          rows: 10,
          tokens: [
            {
              id: "t",
              name: "X",
              icon: "несуществующий",
              avatar: "javascript:alert(1)",
            },
          ],
        },
      ],
    });
    expect(restored.maps[0].tokens[0].icon).toBe(null);
    expect(restored.maps[0].tokens[0].avatar).toBe(null);
  });

  it("настоящая картинка переживает чтение", () => {
    const restored = normalizeMapsState({
      maps: [
        {
          id: "m1",
          cols: 10,
          rows: 10,
          tokens: [
            { id: "t", name: "X", avatar: "data:image/png;base64,AAAA" },
          ],
        },
      ],
    });
    expect(restored.maps[0].tokens[0].avatar).toBe(
      "data:image/png;base64,AAAA",
    );
  });
});

describe("хиты противников на карте", () => {
  function withHp() {
    return addToken(
      base(),
      "m1",
      { name: "Огр", hp: 20, hpMax: 20 },
      { id: "t1" },
    );
  }

  it("урон снимает хиты", () => {
    const state = damageToken(withHp(), "m1", "t1", 7, T(2));
    expect(state.maps[0].tokens[0].hp).toBe(13);
    expect(state.maps[0].tokens[0].dead).toBe(false);
  });

  it("до нуля — фишка помечается павшей", () => {
    const state = damageToken(withHp(), "m1", "t1", 25, T(2));
    expect(state.maps[0].tokens[0].hp).toBe(0);
    expect(state.maps[0].tokens[0].dead).toBe(true);
  });

  it("лечение отрицательным уроном возвращает в строй", () => {
    let state = damageToken(withHp(), "m1", "t1", 25, T(2));
    state = damageToken(state, "m1", "t1", -6, T(3));
    expect(state.maps[0].tokens[0].hp).toBe(6);
    expect(state.maps[0].tokens[0].dead).toBe(false);
  });

  it("выше максимума не лечит", () => {
    const state = damageToken(withHp(), "m1", "t1", -50, T(2));
    expect(state.maps[0].tokens[0].hp).toBe(20);
  });

  it("у фишки без хитов урон ничего не делает", () => {
    const state = addToken(base(), "m1", { name: "Метка" }, { id: "t1" });
    expect(damageToken(state, "m1", "t1", 5)).toBe(state);
  });

  it("нулевой урон состояние не трогает", () => {
    const state = withHp();
    expect(damageToken(state, "m1", "t1", 0)).toBe(state);
  });
});

describe("двери и окна", () => {
  it("дверь закрыта: не пройти и не увидеть", () => {
    const map = paintCell(base(), "m1", 3, 3, "door", T(2)).maps[0];
    expect(isBlocked(map, 3, 3)).toBe(true);
    expect(blocksSight(map, 3, 3)).toBe(true);
  });

  it("нажатие открывает дверь и снимает оба запрета", () => {
    let state = paintCell(base(), "m1", 3, 3, "door", T(2));
    state = toggleDoor(state, "m1", 3, 3, T(3));
    const map = state.maps[0];
    expect(terrainAt(map, 3, 3)).toBe("doorOpen");
    expect(isBlocked(map, 3, 3)).toBe(false);
    expect(blocksSight(map, 3, 3)).toBe(false);
  });

  it("повторное нажатие закрывает обратно", () => {
    let state = paintCell(base(), "m1", 3, 3, "door", T(2));
    state = toggleDoor(state, "m1", 3, 3, T(3));
    state = toggleDoor(state, "m1", 3, 3, T(4));
    expect(terrainAt(state.maps[0], 3, 3)).toBe("door");
  });

  it("не дверь переключать нечего", () => {
    const state = paintCell(base(), "m1", 3, 3, "wall", T(2));
    expect(toggleDoor(state, "m1", 3, 3, T(3))).toBe(state);
    expect(isDoor("wall")).toBe(false);
    expect(isDoor("doorOpen")).toBe(true);
  });

  it("сквозь окно видно, но не пройти", () => {
    const map = paintCell(base(), "m1", 4, 4, "window", T(2)).maps[0];
    expect(isBlocked(map, 4, 4)).toBe(true);
    expect(blocksSight(map, 4, 4)).toBe(false);
  });
});

describe("туман войны", () => {
  it("новая карта открыта целиком", () => {
    const map = base().maps[0];
    expect(activeLevel(map).fog).toBe("");
    expect(isHidden(map, 0, 0)).toBe(false);
  });

  it("клетку можно скрыть и открыть", () => {
    let state = setFog(base(), "m1", 2, 3, true, T(2));
    expect(isHidden(state.maps[0], 2, 3)).toBe(true);
    expect(fogCount(state.maps[0])).toBe(1);
    state = setFog(state, "m1", 2, 3, false, T(3));
    expect(isHidden(state.maps[0], 2, 3)).toBe(false);
    expect(activeLevel(state.maps[0]).fog).toBe("");
  });

  it("повторное скрытие ничего не меняет", () => {
    const hidden = setFog(base(), "m1", 1, 1, true, T(2));
    expect(setFog(hidden, "m1", 1, 1, true, T(3))).toBe(hidden);
  });

  it("за границей поля тумана нет", () => {
    const state = base();
    expect(setFog(state, "m1", 99, 0, true)).toBe(state);
  });

  it("скрыть всё и открыть всё", () => {
    const map = base().maps[0];
    const hidden = fillFog(base(), "m1", true, T(2));
    expect(fogCount(hidden.maps[0])).toBe(map.cols * map.rows);
    const shown = fillFog(hidden, "m1", false, T(3));
    expect(activeLevel(shown.maps[0]).fog).toBe("");
  });

  it("смена размера поля переносит туман клетка в клетку", () => {
    let state = fillFog(base(), "m1", true, T(2));
    state = setFog(state, "m1", 1, 1, false, T(3));
    state = resizeMap(state, "m1", 20, 15, T(4));
    const map = state.maps[0];
    expect(isHidden(map, 1, 1)).toBe(false);
    expect(isHidden(map, 0, 0)).toBe(true);
    // Новые клетки за прежней границей открыты.
    expect(isHidden(map, 15, 12)).toBe(false);
  });
});

describe("открытие комнаты по обзору", () => {
  /** Комната 0..4 по обеим осям со стеной по периметру и дверью снизу. */
  function room() {
    let state = fillFog(base(), "m1", true, T(2));
    state = drawRoom(state, "m1", 0, 0, 4, 4, T(3));
    return state;
  }

  it("здание рисуется одним движением: пол внутри, стены по границам", () => {
    const map = room().maps[0];
    // Стены больше не съедают клетки: пол во всей комнате, включая углы.
    expect(terrainAt(map, 0, 0)).toBe("floor");
    expect(terrainAt(map, 2, 2)).toBe("floor");
    expect(wallAt(map, 0, 0, "h")).toBe("wall");
    expect(wallAt(map, 0, 0, "v")).toBe("wall");
    expect(wallAt(map, 2, 5, "h")).toBe("door");
  });

  it("прямоугольник в одну клетку комнатой не считается", () => {
    const state = base();
    expect(drawRoom(state, "m1", 0, 0, 0, 0, T(2))).toBe(state);
  });

  it("заливка открывает комнату и останавливается на стенах", () => {
    const state = revealFrom(room(), "m1", 2, 2, T(4));
    const map = state.maps[0];
    expect(isHidden(map, 2, 2)).toBe(false);
    expect(isHidden(map, 0, 0)).toBe(false); // стену комнаты видно
    expect(isHidden(map, 6, 6)).toBe(true); // за стеной по-прежнему темно
  });

  it("через закрытую дверь свет не проходит", () => {
    const state = revealFrom(room(), "m1", 2, 2, T(4));
    expect(isHidden(state.maps[0], 2, 6)).toBe(true);
  });

  it("открыли дверь — и видно за ней", () => {
    let state = toggleDoor(room(), "m1", 2, 4, T(4));
    state = revealFrom(state, "m1", 2, 2, T(5));
    expect(isHidden(state.maps[0], 2, 5)).toBe(false);
  });

  it("через окно тоже видно", () => {
    let state = paintCell(room(), "m1", 2, 0, "window", T(4));
    state = revealFrom(state, "m1", 2, 2, T(5));
    expect(isHidden(state.maps[0], 2, 0)).toBe(false);
    // Комната вскрыта не полностью: окно светит наружу, а не сквозь стены.
    expect(isHidden(state.maps[0], 8, 6)).toBe(true);
  });

  it("заливка снаружи комнаты внутрь не попадает", () => {
    const state = revealFrom(room(), "m1", 8, 6, T(4));
    expect(isHidden(state.maps[0], 8, 6)).toBe(false);
    expect(isHidden(state.maps[0], 2, 2)).toBe(true);
  });

  it("на полностью открытой карте заливка ничего не меняет", () => {
    const start = drawRoom(base(), "m1", 0, 0, 4, 4, T(2));
    expect(revealFrom(start, "m1", 2, 2, T(3))).toBe(start);
  });
});

describe("подложка карты", () => {
  const bg = {
    url: "data:image/webp;base64,AAAA",
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    opacity: 0.9,
  };

  it("подложка ставится и снимается", () => {
    let state = setBackground(base(), "m1", bg, T(2));
    expect(state.maps[0].background?.url).toBe(bg.url);
    state = setBackground(state, "m1", null, T(3));
    expect(state.maps[0].background).toBe(null);
  });

  it("масштаб и сдвиг правятся отдельно", () => {
    let state = setBackground(base(), "m1", bg, T(2));
    state = updateBackground(state, "m1", { scale: 1.4, offsetX: -2 }, T(3));
    expect(state.maps[0].background).toMatchObject({ scale: 1.4, offsetX: -2 });
  });

  it("без подложки править нечего", () => {
    const state = base();
    expect(updateBackground(state, "m1", { scale: 2 }, T(2))).toBe(state);
  });

  it("при чтении отбрасывается чужая ссылка и правятся числа", () => {
    const restored = normalizeMapsState({
      maps: [
        {
          id: "m1",
          cols: 10,
          rows: 10,
          background: { url: "https://example.com/map.png" },
        },
        {
          id: "m2",
          cols: 10,
          rows: 10,
          background: {
            url: "data:image/png;base64,AAAA",
            scale: 999,
            opacity: 5,
          },
        },
      ],
    });
    expect(restored.maps[0].background).toBe(null);
    expect(restored.maps[1].background).toMatchObject({ scale: 6, opacity: 1 });
  });

  it("битый туман читается как отсутствие тумана", () => {
    const restored = normalizeMapsState({
      maps: [{ id: "m1", cols: 4, rows: 4, fog: "xyz" }],
    });
    expect(activeLevel(restored.maps[0]).fog).toBe("");
  });

  it("короткая строка тумана дополняется открытыми клетками", () => {
    const restored = normalizeMapsState({
      maps: [{ id: "m1", cols: 5, rows: 5, fog: "11" }],
    });
    expect(activeLevel(restored.maps[0]).fog.length).toBe(25);
    expect(isHidden(restored.maps[0], 0, 0)).toBe(true);
    expect(isHidden(restored.maps[0], 4, 4)).toBe(false);
  });
});

describe("здания в заготовках", () => {
  /*
   * Раньше проверка искала двери и окна среди типов местности: таверна
   * обводилась клетками «скалы», то есть стеной в полтора метра толщиной.
   * Теперь дом строится стенами по границам клеток — как это давно делает
   * инструмент «Здание» и заготовка «Деревня», — и проверка спрашивает то же
   * самое у стен, а не у пола.
   */
  it("таверна построена стенами по границам, а не клетками", () => {
    const map = createMap(
      emptyMapsState(),
      { preset: "tavern", cols: 20, rows: 15 },
      { id: "t" },
    ).maps[0];
    const level = activeLevel(map);
    const walls = new Set(Object.values(level.walls));
    expect(walls.has("wall")).toBe(true);
    expect(walls.has("door")).toBe(true);
    expect(walls.has("window")).toBe(true);
    // Ни одной клетки-стены: внутри дома везде можно стоять.
    expect(Object.values(level.terrain)).not.toContain("wall");
  });

  it("в таверне дощатый пол и двор вокруг", () => {
    const map = createMap(
      emptyMapsState(),
      { preset: "tavern", cols: 20, rows: 15 },
      { id: "t2" },
    ).maps[0];
    const kinds = new Set(Object.values(activeLevel(map).terrain));
    expect(kinds.has("grass")).toBe(true);
    expect(activeLevel(map).baseTerrain).toBe("plank");
  });

  it("в таверне есть стойка, очаг и столы со стульями", () => {
    const map = createMap(
      emptyMapsState(),
      { preset: "tavern", cols: 20, rows: 15 },
      { id: "t3" },
    ).maps[0];
    const kinds = activeLevel(map).props.map((p) => p.kind);
    expect(kinds).toContain("bar");
    expect(kinds).toContain("campfire");
    expect(kinds).toContain("table");
    // Стул рядом со столом — это и есть масштаб: по нему видно, что за клетку
    // садится человек.
    expect(kinds).toContain("chair");
  });

  it("в городской улице дома со стенами по границам и окнами", () => {
    const map = createMap(
      emptyMapsState(),
      { preset: "town", cols: 24, rows: 18 },
      { id: "c" },
    ).maps[0];
    const level = activeLevel(map);
    // Дом три на три — это девять клеток пола, а не одна: раньше восемь из
    // девяти занимала стена.
    expect(Object.values(level.walls)).toContain("window");
    expect(Object.values(level.walls)).toContain("door");
    expect(Object.values(level.terrain)).not.toContain("wall");
    expect(Object.values(level.terrain)).toContain("plank");
  });
});
