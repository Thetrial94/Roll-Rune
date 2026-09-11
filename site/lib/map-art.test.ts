/**
 * Рисунок клеток: проверяем не красоту, а свойства, на которых она держится.
 * Повторяемость, отсутствие вылезаний за клетку в нижнем слое и то, что
 * соседи действительно меняют рисунок.
 */

import { tokenSizeForTraits } from "@/lib/map-store";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import { describe, expect, it } from "vitest";
import { tileArt, swatchArt, noise, shade, palette, type Shape } from "@/lib/map-art";
import { TERRAIN_ORDER, type Terrain } from "@/lib/map-store";

const alone = (type: Terrain) => () => type;
const surroundedBy = (type: Terrain) => () => type;

function bounds(shapes: Shape[]): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  const track = (v: number) => {
    min = Math.min(min, v);
    max = Math.max(max, v);
  };
  for (const s of shapes) {
    switch (s.kind) {
      case "rect":
        track(s.x);
        track(s.y);
        track(s.x + s.w);
        track(s.y + s.h);
        break;
      case "circle":
        track(s.cx - s.r);
        track(s.cy - s.r);
        track(s.cx + s.r);
        track(s.cy + s.r);
        break;
      case "ellipse":
        track(s.cx - s.rx);
        track(s.cy - s.ry);
        track(s.cx + s.rx);
        track(s.cy + s.ry);
        break;
      case "poly":
        for (const v of s.points) track(v);
        break;
      case "line":
        track(Math.min(s.x1, s.x2));
        track(Math.min(s.y1, s.y2));
        track(Math.max(s.x1, s.x2));
        track(Math.max(s.y1, s.y2));
        break;
    }
  }
  return { min, max };
}

describe("зерно рисунка", () => {
  it("повторяется для одной и той же клетки", () => {
    expect(noise(3, 7, 11)).toBe(noise(3, 7, 11));
  });

  it("различается у соседних клеток", () => {
    expect(noise(3, 7, 11)).not.toBe(noise(4, 7, 11));
    expect(noise(3, 7, 11)).not.toBe(noise(3, 8, 11));
  });

  it("не выходит за границы", () => {
    for (let x = -5; x < 40; x += 1) {
      for (let y = -5; y < 40; y += 1) {
        const n = noise(x, y, 17);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThan(1);
      }
    }
  });
});

describe("оттенки", () => {
  it("осветляет и затемняет", () => {
    expect(shade("#808080", 0)).toBe("#808080");
    expect(shade("#000000", 1)).toBe("#ffffff");
    expect(shade("#ffffff", -1)).toBe("#000000");
  });

  it("понимает короткую запись цвета", () => {
    expect(shade("#abc", 0)).toBe("#aabbcc");
  });

  it("даёт каждому типу полную палитру", () => {
    for (const type of TERRAIN_ORDER) {
      const p = palette(type);
      for (const value of Object.values(p)) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });
});

describe("рисунок клетки", () => {
  it("есть у каждого типа местности, кроме пустоты", () => {
    for (const type of TERRAIN_ORDER) {
      const art = tileArt(type, 2, 3, alone(type));
      // Пустота не рисуется намеренно: сквозь неё виден нижний этаж.
      if (type === "void") {
        expect(art.ground).toHaveLength(0);
        expect(art.detail).toHaveLength(0);
        continue;
      }
      expect(art.ground.length, type).toBeGreaterThan(0);
    }
  });

  it("повторяется при одинаковых условиях", () => {
    const first = tileArt("grass", 4, 6, alone("grass"));
    const second = tileArt("grass", 4, 6, alone("grass"));
    expect(second).toEqual(first);
  });

  it("отличается в разных клетках", () => {
    const a = JSON.stringify(tileArt("grass", 4, 6, alone("grass")));
    const b = JSON.stringify(tileArt("grass", 5, 6, alone("grass")));
    expect(a).not.toBe(b);
  });

  /**
   * Слой поверхности обязан оставаться внутри клетки. Когда-то плиты пола
   * сдвигались на отрицательный отступ и залезали на соседа — на месте ямы
   * и стены появлялись бежевые квадраты.
   */
  it("нижний слой не вылезает за клетку", () => {
    for (const type of TERRAIN_ORDER) {
      for (let x = 0; x < 6; x += 1) {
        for (let y = 0; y < 6; y += 1) {
          const { min, max } = bounds(tileArt(type, x, y, alone(type)).ground);
          expect(min, `${type} слева/сверху`).toBeGreaterThanOrEqual(-0.03);
          expect(max, `${type} справа/снизу`).toBeLessThanOrEqual(1.03);
        }
      }
    }
  });

  it("кроны намеренно свешиваются на соседей", () => {
    const { min, max } = bounds(tileArt("tree", 2, 2, alone("grass")).detail);
    expect(min < 0 || max > 1).toBe(true);
  });
});

describe("стыки с соседями", () => {
  it("стена среди стен выглядит иначе, чем стена в поле", () => {
    const inside = JSON.stringify(tileArt("wall", 3, 3, surroundedBy("wall")));
    const alone_ = JSON.stringify(tileArt("wall", 3, 3, surroundedBy("grass")));
    expect(inside).not.toBe(alone_);
  });

  it("у воды среди воды нет пены, у берега есть", () => {
    const foam = (art: { detail: Shape[] }) =>
      art.detail.filter((s) => "fill" in s && s.fill === "#e8f4fa").length;
    expect(foam(tileArt("water", 3, 3, surroundedBy("water")))).toBe(0);
    expect(foam(tileArt("water", 3, 3, surroundedBy("grass")))).toBeGreaterThan(0);
  });

  it("дверь разворачивается по стене", () => {
    const horizontal = tileArt("door", 2, 2, (dx) => (dx === 0 ? "floor" : "wall"));
    const vertical = tileArt("door", 2, 2, (dx, dy) => (dy === 0 ? "floor" : "wall"));
    expect(JSON.stringify(horizontal)).not.toBe(JSON.stringify(vertical));
  });

  it("дорога тянет рукав только туда, где путь продолжается", () => {
    const arms = (at: (dx: number, dy: number) => Terrain) =>
      tileArt("road", 2, 2, at).ground.filter(
        (s) => s.kind === "rect" && s.w > 0.5 && s.h > 0.5 && !(s.w === 1 && s.h === 1),
      ).length;
    expect(arms(() => "grass")).toBe(0);
    expect(arms(() => "road")).toBe(4);
  });

  it("образец кисти рисуется без карты вокруг", () => {
    for (const type of TERRAIN_ORDER) {
      if (type === "void") continue;
      expect(swatchArt(type).ground.length, type).toBeGreaterThan(0);
    }
  });
});

describe("размер фишки по размеру существа", () => {
  /**
   * В PF2e размер — признак статблока, и место на поле он занимает по правилам:
   * большое существо два на два, огромное три на три, громадное четыре на
   * четыре. До сих пор фишка любого существа вставала в одну клетку, и облачный
   * великан на карте выглядел ровно как гоблин — расстояния, досягаемость и
   * площадные заклинания считались не по тем клеткам.
   */
  it("признак статблока переводится в клетки", () => {
    expect(tokenSizeForTraits(["средний", "гуманоид"])).toBe("medium");
    expect(tokenSizeForTraits(["большой", "великан"])).toBe("large");
    expect(tokenSizeForTraits(["огромный", "дракон"])).toBe("huge");
    expect(tokenSizeForTraits(["гигантский", "труппа"])).toBe("gargantuan");
    expect(tokenSizeForTraits(["маленький", "гоблин"])).toBe("small");
    expect(tokenSizeForTraits(["крошечный", "зверь"])).toBe("tiny");
  });

  it("размер не назван — средний, как было раньше", () => {
    expect(tokenSizeForTraits(["гуманоид"])).toBe("medium");
    expect(tokenSizeForTraits([])).toBe("medium");
    expect(tokenSizeForTraits(undefined)).toBe("medium");
  });

  it("у каждого существа бестиария размер назван", () => {
    // Проверка в обратную сторону: размер приходит из данных, и запись без
    // него молча встала бы в одну клетку — на карте это не видно, пока кто-то
    // не измерит расстояние до великана.
    const без = BESTIARY_CREATURES.filter(
      (c) => tokenSizeForTraits(c.traits) === "medium" &&
        !(c.traits ?? []).some((t) => t.toLowerCase() === "средний"),
    ).map((c) => c.id);
    expect(без, "существо без признака размера").toEqual([]);
  });

  it("великаны и труппы занимают больше клетки", () => {
    const size = (id: string) =>
      tokenSizeForTraits(BESTIARY_CREATURES.find((c) => c.id === id)?.traits);
    // Сверено по справочнику: Hill Giant — Large, Cloud Giant — Huge,
    // Goblin Rabble и Boggard Dreadknot — Gargantuan.
    expect(size("hill-giant")).toBe("large");
    expect(size("cloud-giant")).toBe("huge");
    expect(size("goblin-rabble")).toBe("gargantuan");
    expect(size("boggard-dreadknot")).toBe("gargantuan");
    expect(size("goblin-warrior")).toBe("small");
  });
});
