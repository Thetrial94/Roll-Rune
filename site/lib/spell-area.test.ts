import { describe, it, expect } from "vitest";

import {
  areaCells,
  areaLabel,
  conePoints,
  lineEnd,
  needsDirection,
  parseSpellArea,
  gridFeet,
  burstCells,
  emanationCells,
  coneCells,
  lineCells,
  areaCoverage,
} from "@/lib/spell-area";

describe("разбор книжной строки области", () => {
  it("узнаёт все книжные фигуры", () => {
    expect(parseSpellArea("взрыв 20 футов")).toEqual({ shape: "burst", feet: 20 });
    expect(parseSpellArea("конус 60 футов")).toEqual({ shape: "cone", feet: 60 });
    expect(parseSpellArea("линия 120 футов")).toEqual({ shape: "line", feet: 120 });
    expect(parseSpellArea("эманация 30 футов")).toEqual({
      shape: "emanation",
      feet: 30,
    });
  });

  it("берёт фигуру даже с хвостом пояснения", () => {
    expect(parseSpellArea("взрыв 20 футов у плоской поверхности")).toEqual({
      shape: "burst",
      feet: 20,
    });
  });

  it("не выдумывает, когда фигуры нет", () => {
    // «до четырёх клеток 5 футов» — своя форма записи, а не книжная фигура.
    // Подставлять сюда взрыв значило бы дорисовать за книгу.
    expect(parseSpellArea("до четырёх клеток 5 футов или один предмет")).toBeNull();
  });

  it("пустая строка — ничего", () => {
    expect(parseSpellArea(undefined)).toBeNull();
    expect(parseSpellArea("")).toBeNull();
    expect(parseSpellArea("одно существо")).toBeNull();
  });

  it("строка без футов — ничего", () => {
    expect(parseSpellArea("взрыв на всё поле")).toBeNull();
  });
});

describe("перевод в клетки", () => {
  it("двадцать футов при клетке в пять — четыре клетки", () => {
    expect(areaCells({ shape: "burst", feet: 20 }, 5)).toBe(4);
  });

  it("клетка в десять футов делит вдвое", () => {
    expect(areaCells({ shape: "burst", feet: 20 }, 10)).toBe(2);
  });

  it("нулевая клетка не роняет расчёт", () => {
    expect(areaCells({ shape: "burst", feet: 20 }, 0)).toBe(4);
  });

  it("подпись называет и футы, и клетки", () => {
    expect(areaLabel({ shape: "cone", feet: 30 }, 5)).toBe(
      "Конус 30 футов (6 кл.)",
    );
  });
});

describe("фигуры", () => {
  it("направление нужно конусу, линии и стене", () => {
    expect(needsDirection("cone")).toBe(true);
    expect(needsDirection("line")).toBe(true);
    expect(needsDirection("wall")).toBe(true);
    expect(needsDirection("burst")).toBe(false);
    expect(needsDirection("emanation")).toBe(false);
  });

  it("конус начинается в точке и смотрит в сторону цели", () => {
    const [origin, a, b] = conePoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 4);
    expect(origin).toEqual({ x: 0, y: 0 });
    expect(a.x).toBeCloseTo(4);
    expect(b.x).toBeCloseTo(4);
    // Раствор в девяносто градусов: полуширина на конце равна длине.
    expect(Math.abs(a.y - b.y)).toBeCloseTo(8);
  });

  it("линия обрывается на своей длине, а не на курсоре", () => {
    const end = lineEnd({ x: 0, y: 0 }, { x: 100, y: 0 }, 6);
    expect(end.x).toBeCloseTo(6);
    expect(end.y).toBeCloseTo(0);
  });

  it("нулевое направление не даёт деления на ноль", () => {
    const end = lineEnd({ x: 3, y: 3 }, { x: 3, y: 3 }, 5);
    expect(Number.isFinite(end.x)).toBe(true);
    expect(Number.isFinite(end.y)).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* Клетки под областью                                                 */
/* ------------------------------------------------------------------ */

describe("расстояние по сетке", () => {
  it("прямая линия — пять футов за клетку", () => {
    expect(gridFeet(3, 0)).toBe(15);
    expect(gridFeet(0, 4)).toBe(20);
  });

  /*
   * «The first square of diagonal movement you make in a turn counts as 5
   * feet, but the second counts as 10 feet, and your count thereafter
   * alternates between the two» — AoN, Diagonal Movement.
   */
  it("диагонали идут через одну: 5, 10, 5, 10", () => {
    expect(gridFeet(1, 1)).toBe(5);
    expect(gridFeet(2, 2)).toBe(15);
    expect(gridFeet(3, 3)).toBe(20);
    expect(gridFeet(4, 4)).toBe(30); // пример из книги: 5+10+5+10
  });

  it("косой ход — диагонали плюс остаток прямыми", () => {
    expect(gridFeet(3, 1)).toBe(15); // одна диагональ 5 + две прямые по 5
    expect(gridFeet(4, 2)).toBe(25); // две диагонали 15 + две прямые
  });

  it("клетка другого размера считается своей мерой", () => {
    expect(gridFeet(1, 1, 10)).toBe(10);
    expect(gridFeet(2, 2, 10)).toBe(30);
  });
});

describe("клетки взрыва", () => {
  const cells = (feet: number) => burstCells({ x: 5, y: 5 }, feet, 5, 12, 12);

  it("взрыв 5 футов от угла накрывает четыре клетки", () => {
    expect(cells(5)).toHaveLength(4);
  });

  it("взрыв 10 футов — двенадцать клеток: угловые дальние не входят", () => {
    const out = cells(10);
    expect(out).toHaveLength(12);
    // Клетки, касающиеся угла, — пять футов; следующая прямо — десять.
    expect(out.some((c) => c.x === 5 && c.y === 5)).toBe(true);
    expect(out.some((c) => c.x === 6 && c.y === 5)).toBe(true);
    // А вот по диагонали через одну — пятнадцать футов, и клетка не входит.
    expect(out.some((c) => c.x === 6 && c.y === 6)).toBe(false);
  });

  it("за край поля область не вылезает", () => {
    const out = burstCells({ x: 0, y: 0 }, 20, 5, 12, 12);
    expect(out.every((c) => c.x >= 0 && c.y >= 0)).toBe(true);
  });
});

describe("клетки эманации", () => {
  it("своя клетка входит, дальняя диагональ — нет", () => {
    const out = emanationCells({ x: 5.4, y: 5.4 }, 10, 5, 12, 12);
    expect(out.some((c) => c.x === 5 && c.y === 5)).toBe(true);
    expect(out.some((c) => c.x === 7 && c.y === 5)).toBe(true); // 10 футов прямо
    expect(out.some((c) => c.x === 7 && c.y === 7)).toBe(false); // 15 футов
  });
});

describe("клетки конуса и линии", () => {
  it("конус смотрит туда, куда его тянут", () => {
    const right = coneCells({ x: 5, y: 5 }, { x: 9, y: 5 }, 30, 5, 20, 20);
    expect(right.some((c) => c.x === 7 && c.y === 5)).toBe(true);
    // Назад конус не бьёт.
    expect(right.some((c) => c.x === 2 && c.y === 5)).toBe(false);
  });

  it("линия шириной в клетку тянется до своей длины", () => {
    const out = lineCells({ x: 2.5, y: 5.5 }, { x: 9, y: 5.5 }, 30, 5, 20, 20);
    expect(out.some((c) => c.x === 4 && c.y === 5)).toBe(true);
    expect(out.some((c) => c.x === 4 && c.y === 7)).toBe(false);
    // Длина шесть клеток — дальше линия не идёт.
    expect(out.some((c) => c.x === 12 && c.y === 5)).toBe(false);
  });
});

describe("общая раскладка", () => {
  it("каждая форма считается по своему правилу", () => {
    const burst = areaCoverage(
      { area: { shape: "burst", feet: 10 }, origin: { x: 5, y: 5 }, towards: { x: 5, y: 5 } },
      5,
      12,
      12,
    );
    expect(burst).toHaveLength(12);

    const wall = areaCoverage(
      { area: { shape: "wall", feet: 20 }, origin: { x: 2.5, y: 2.5 }, towards: { x: 9, y: 2.5 } },
      5,
      12,
      12,
    );
    expect(wall.length).toBeGreaterThan(0);
  });
});
