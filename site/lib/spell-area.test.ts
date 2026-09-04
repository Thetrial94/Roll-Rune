import { describe, it, expect } from "vitest";

import {
  areaCells,
  areaLabel,
  conePoints,
  lineEnd,
  needsDirection,
  parseSpellArea,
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
