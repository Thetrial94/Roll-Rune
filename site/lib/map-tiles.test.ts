/**
 * Раскладка нарисованных тайлов. Проверяем свойства, ради которых всё
 * и затевалось: повторяемость, отсутствие лоскутов, запасной путь без картинок.
 */

import { describe, expect, it } from "vitest";
import {
  allTilePaths,
  repeatOf,
  scatterFor,
  seedFrom,
  sliceFor,
  tileFor,
  tileTurns,
  type TileManifest,
} from "@/lib/map-tiles";

const manifest: TileManifest = {
  grass: ["1.webp", "2.webp", "3.webp"],
  wall: ["1.webp", "2.webp"],
  tree: ["1.webp", "2.webp", "4.webp"],
  bush: ["1.webp"],
};

describe("выбор картинки", () => {
  it("без набора картинок возвращается пусто — рисует код", () => {
    expect(tileFor(null, "grass", 1, 1)).toBeNull();
    expect(scatterFor(null, "forest", 1, 1)).toEqual([]);
  });

  it("для типа без картинок тоже пусто", () => {
    expect(tileFor(manifest, "lava", 1, 1)).toBeNull();
  });

  it("на всей карте одна и та же картинка", () => {
    const first = tileFor(manifest, "grass", 0, 0, 7);
    for (let x = 0; x < 20; x += 1) {
      for (let y = 0; y < 20; y += 1) {
        expect(tileFor(manifest, "grass", x, y, 7)).toBe(first);
      }
    }
  });

  it("разным картам достаются разные варианты", () => {
    const seen = new Set<string | null>();
    for (let seed = 0; seed < 40; seed += 1) {
      seen.add(tileFor(manifest, "grass", 0, 0, seed));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("лес, куст и дерево берут землю из травы", () => {
    for (const type of ["forest", "bush", "tree"] as const) {
      expect(tileFor(manifest, type, 2, 2, 3)).toBe(tileFor(manifest, "grass", 2, 2, 3));
    }
  });

  it("имя карты превращается в число устойчиво", () => {
    expect(seedFrom("склеп")).toBe(seedFrom("склеп"));
    expect(seedFrom("склеп")).not.toBe(seedFrom("роща"));
  });
});

describe("растяжка на несколько клеток", () => {
  it("природные покрытия растянуты, кладка — нет", () => {
    expect(repeatOf("grass")).toBe(2);
    expect(repeatOf("wall")).toBe(1);
  });

  it("клетки разбирают картинку по кускам без пропусков", () => {
    const seen = new Set<string>();
    for (let x = 0; x < 2; x += 1) {
      for (let y = 0; y < 2; y += 1) {
        const s = sliceFor("grass", x, y);
        seen.add(`${s.sx},${s.sy}`);
        expect(s.sw).toBeCloseTo(0.5);
      }
    }
    expect(seen.size).toBe(4);
  });

  it("куски повторяются через шаг растяжки", () => {
    expect(sliceFor("grass", 0, 0)).toEqual(sliceFor("grass", 2, 2));
    expect(sliceFor("grass", -2, -2)).toEqual(sliceFor("grass", 0, 0));
  });

  it("растянутое не поворачивается, иначе клетки не сложатся", () => {
    for (let x = 0; x < 8; x += 1) expect(tileTurns("grass", x, 3)).toBe(0);
  });

  it("кладка и пол держат направление рядов", () => {
    for (let x = 0; x < 8; x += 1) {
      expect(tileTurns("wall", x, 1)).toBe(0);
      expect(tileTurns("floor", x, 1)).toBe(0);
    }
  });

  it("мост и лестница держат направление", () => {
    // У них направление не украшение, а смысл: настил идёт поперёк потока,
    // ступени — поперёк подъёма. Клетка, повёрнутая на четверть, обрывает и то
    // и другое, а поворот выбирается по её координатам — то есть посреди моста
    // окажется доска поперёк.
    for (let x = 0; x < 8; x += 1) {
      for (let y = 0; y < 8; y += 1) {
        expect(tileTurns("bridge", x, y)).toBe(0);
        expect(tileTurns("stairs", x, y)).toBe(0);
      }
    }
  });

  it("у покрытия без направления повороты всё-таки разные", () => {
    // Обратная сторона той же проверки: если бы поворот не работал вовсе,
    // предыдущая проверка была бы зелёной и ничего не значила.
    const turns = new Set<number>();
    for (let x = 0; x < 8; x += 1) {
      for (let y = 0; y < 8; y += 1) turns.add(tileTurns("lava", x, y));
    }
    expect(turns.size).toBeGreaterThan(1);
  });
});

describe("растения поверх земли", () => {
  it("на лесной клетке их несколько, на клетке дерева одно", () => {
    expect(scatterFor(manifest, "forest", 4, 4).length).toBeGreaterThan(1);
    expect(scatterFor(manifest, "tree", 4, 4)).toHaveLength(1);
  });

  it("повторяются при каждой отрисовке", () => {
    expect(scatterFor(manifest, "forest", 5, 6)).toEqual(scatterFor(manifest, "forest", 5, 6));
  });

  it("в соседних клетках стоят по-разному", () => {
    const a = JSON.stringify(scatterFor(manifest, "forest", 5, 6));
    const b = JSON.stringify(scatterFor(manifest, "forest", 6, 6));
    expect(a).not.toBe(b);
  });

  it("кусты берутся из своей папки, лес — из деревьев", () => {
    expect(scatterFor(manifest, "bush", 1, 1)[0].path).toContain("bush/");
    expect(scatterFor(manifest, "forest", 1, 1)[0].path).toContain("tree/");
  });

  it("мелкие рисуются раньше крупных", () => {
    const sizes = scatterFor(manifest, "forest", 9, 9).map((p) => p.size);
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  });

  it("на клетках без растений пусто", () => {
    expect(scatterFor(manifest, "grass", 1, 1)).toEqual([]);
    expect(scatterFor(manifest, "wall", 1, 1)).toEqual([]);
  });
});

describe("список картинок", () => {
  it("собирает все пути набора", () => {
    expect(allTilePaths(manifest)).toHaveLength(9);
    expect(allTilePaths(manifest)[0]).toMatch(/^tiles\//);
    expect(allTilePaths(null)).toEqual([]);
  });
});
