/**
 * Нарисованные тайлы поверх рисунка кодом.
 *
 * Клетки умеет рисовать lib/map-art.ts — фигурами, без единой картинки. Это
 * остаётся основой: оно работает всегда и для любого типа местности. Здесь
 * добавляется второй слой: если для типа есть нарисованная картинка, клетка
 * берёт её, а рисунок кодом уходит на подхват.
 *
 * Разделение важно не только для запаса прочности. Картинки есть не для всего
 * (лава, мост, лестница, дверь остаются нарисованными), и они не умеют того,
 * что умеет код: показать берег ровно с той стороны, где кончается вода, или
 * положить тень от стены на соседнюю клетку. Поэтому картинка отвечает за
 * поверхность, а код — за стыки, тени и предметы поверх.
 *
 * Про повтор. Клетка на карте — пять футов. Трава такого масштаба
 * повторяется в каждой клетке и рябит, поэтому покровные текстуры кладутся
 * с растяжкой на несколько клеток: картинка режется на части, и каждая клетка
 * берёт свою. Плюс у каждого типа несколько вариантов, и какой достанется
 * клетке, решает её положение — поэтому поле не выглядит штампованным.
 */

import { noise } from "@/lib/map-art";
import type { Terrain } from "@/lib/map-store";

/** Что лежит в site/public/tiles: имена файлов по папкам. */
export type TileManifest = Record<string, string[]>;

/**
 * Сколько клеток занимает одна картинка по стороне.
 *
 * Природные покрытия растянуты на две клетки: рисунок крупнее, повтор вчетверо
 * реже. Раньше растяжка была невозможна — при выборе варианта на клетку куски
 * разных картинок стыковались посреди растяжки, — но вариант теперь один на
 * карту, и стыковаться нечему.
 *
 * Кладка, мостовая и пол остаются на клетку: у них рисунок и так крупный,
 * а растяжка сделала бы камни размером с человека.
 */
const REPEAT: Partial<Record<Terrain, number>> = {
  grass: 2,
  sand: 2,
  snow: 2,
  water: 2,
  deep: 2,
  swamp: 2,
  ice: 2,
  rubble: 2,
};

/** Типы, у которых поверхность берётся из картинки другого типа. */
const GROUND_OF: Partial<Record<Terrain, Terrain>> = {
  forest: "grass",
  bush: "grass",
  tree: "grass",
};

/** Папки с предметами: они не покрытие, их раскидывают поверх земли. */
export const SCATTER_FOLDERS = ["tree", "bush"] as const;

export function tilesPath(folder: string, file: string): string {
  return `tiles/${folder}/${file}`;
}

/** Сколько клеток занимает картинка этого типа. */
export function repeatOf(type: Terrain): number {
  return REPEAT[type] ?? 1;
}

/**
 * Какой файл достаётся клетке.
 *
 * Вариант выбирается один на карту, а не на клетку. Разные варианты одного
 * покрытия — это разная трава, а не разные её кусочки: положенные вперемешку,
 * они дают не разнообразие, а рябь из квадратов, потому что глаз ловит
 * границу между картинками, даже когда обе бесшовные и сведены по тону.
 * Разнообразие внутри карты даёт поворот клеток и растения поверх, а разные
 * варианты достаются разным картам — по имени карты.
 */
export function tileFor(
  manifest: TileManifest | null,
  type: Terrain,
  x: number,
  y: number,
  seed = 0,
): string | null {
  if (!manifest) return null;
  const folder = GROUND_OF[type] ?? type;
  const files = manifest[folder];
  if (!files || files.length === 0) return null;

  const index = Math.floor(noise(seed, folder.length, 91) * files.length) % files.length;
  return tilesPath(folder, files[index]);
}

/** Число из строки: по нему карта получает свой набор вариантов. */
export function seedFrom(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 9973);
}

/** Кусок картинки для клетки, когда та растянута на несколько клеток. */
export interface TileSlice {
  /** Доли исходной картинки: откуда брать. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function sliceFor(type: Terrain, x: number, y: number): TileSlice {
  const folder = GROUND_OF[type] ?? type;
  const step = repeatOf(folder as Terrain);
  if (step <= 1) return { sx: 0, sy: 0, sw: 1, sh: 1 };
  const ix = ((x % step) + step) % step;
  const iy = ((y % step) + step) % step;
  return { sx: ix / step, sy: iy / step, sw: 1 / step, sh: 1 / step };
}

/**
 * Поворот клетки на четверть оборота. Одна и та же картинка, положенная во все
 * клетки одинаково, читается сеткой; повёрнутая по-разному — ковром.
 */
export function tileTurns(type: Terrain, x: number, y: number): number {
  const folder = GROUND_OF[type] ?? type;
  // Кладка и мостовая должны сохранять направление рядов: повёрнутая стена
  // выглядит сложенной вкривь. У моста и лестницы направление не украшение, а
  // смысл: настил идёт поперёк потока, ступени — поперёк подъёма, и клетка,
  // повёрнутая на четверть, обрывает и то и другое.
  if (
    folder === "wall" ||
    folder === "road" ||
    folder === "floor" ||
    folder === "bridge" ||
    folder === "stairs"
  ) {
    return 0;
  }
  // Растянутую на несколько клеток картинку поворачивать нельзя: клетки
  // перестанут складываться в целое.
  if (repeatOf(folder as Terrain) > 1) return 0;
  return Math.floor(noise(x, y, 113) * 4) % 4;
}

/** Одно растение на клетке: какая картинка, где, какого размера и поворота. */
export interface Scatter {
  path: string;
  /** Центр в долях клетки; может выходить за края — крона свешивается. */
  cx: number;
  cy: number;
  /** Размер в долях клетки. */
  size: number;
  /** Поворот в радианах. */
  angle: number;
}

/** Сколько растений на клетке этого типа. */
const SCATTER_COUNT: Partial<Record<Terrain, [number, number]>> = {
  forest: [2, 3],
  bush: [2, 4],
  tree: [1, 1],
};

const SCATTER_SIZE: Partial<Record<Terrain, [number, number]>> = {
  forest: [0.75, 1.05],
  bush: [0.32, 0.5],
  tree: [1.0, 1.25],
};

/** Из какой папки берутся растения для этого типа. */
const SCATTER_FOLDER: Partial<Record<Terrain, "tree" | "bush">> = {
  forest: "tree",
  bush: "bush",
  tree: "tree",
};

/**
 * Растения на клетке: место, размер и поворот берутся из координат клетки.
 *
 * Именно это спасает лес от вида грядки: картинка одна и та же, но каждая
 * клетка ставит её по-своему, поэтому одинаковых мест на карте не будет.
 */
export function scatterFor(
  manifest: TileManifest | null,
  type: Terrain,
  x: number,
  y: number,
): Scatter[] {
  if (!manifest) return [];
  const folder = SCATTER_FOLDER[type];
  if (!folder) return [];
  const files = manifest[folder];
  if (!files || files.length === 0) return [];

  const [minCount, maxCount] = SCATTER_COUNT[type] ?? [1, 1];
  const [minSize, maxSize] = SCATTER_SIZE[type] ?? [0.8, 1];
  const count =
    minCount + Math.floor(noise(x, y, 101) * (maxCount - minCount + 1));

  const out: Scatter[] = [];
  for (let i = 0; i < count; i += 1) {
    const s = 200 + i * 37;
    const pick = Math.floor(noise(x, y, s) * files.length) % files.length;
    const spread = count > 1 ? 0.3 : 0.14;
    out.push({
      path: tilesPath(folder, files[pick]),
      cx: 0.5 + (noise(x, y, s + 3) - 0.5) * spread * 2,
      cy: 0.5 + (noise(x, y, s + 5) - 0.5) * spread * 2,
      size: minSize + noise(x, y, s + 7) * (maxSize - minSize),
      angle: noise(x, y, s + 9) * Math.PI * 2,
    });
  }
  // Дальние (мелкие) рисуем первыми, чтобы крупные ложились поверх.
  return out.sort((a, b) => a.size - b.size);
}

/** Все картинки, которые могут понадобиться карте: их грузят заранее. */
export function allTilePaths(manifest: TileManifest | null): string[] {
  if (!manifest) return [];
  const out: string[] = [];
  for (const [folder, files] of Object.entries(manifest)) {
    for (const file of files) out.push(tilesPath(folder, file));
  }
  return out;
}
