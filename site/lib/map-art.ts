/**
 * Рисунок клеток карты.
 *
 * Раньше клетка была цветным квадратом: трава — зелёный, стена — коричневый.
 * Читалось это сносно, но на карту было неприятно смотреть, а разница между
 * «лесом» и «обломками» держалась на одном оттенке.
 *
 * Здесь клетка описывается набором простых фигур в местных координатах, где
 * сторона клетки равна единице. Кто и чем это нарисует — дело вызывающей
 * стороны: на экране фигуры уходят на canvas, в выгрузке PNG — на такой же
 * canvas большего размера. Один источник рисунка на оба случая, поэтому
 * раздатка игрокам гарантированно совпадает с тем, что видит мастер.
 *
 * Рисунок детерминирован: он зависит только от координат клетки и её соседей.
 * Одна и та же карта выглядит одинаково при каждой перерисовке, на любом
 * устройстве и в любой выгрузке — иначе фишки «прыгали» бы по траве.
 *
 * Соседи учитываются намеренно. Именно стыки превращают набор квадратов в
 * местность: стена складывается в кладку с углами, у воды появляется берег,
 * лес свешивает кроны на соседнюю клетку, дорога вливается в перекрёсток.
 */

import { TERRAIN, type Terrain, type WallKind, type WallSide } from "@/lib/map-store";

/* ------------------------------------------------------------------ */
/* Фигуры                                                              */
/* ------------------------------------------------------------------ */

/**
 * Координаты — доли клетки: 0 — левый верхний угол, 1 — правый нижний.
 * Значения могут выходить за пределы: крона дерева свешивается на соседа.
 */
export type Shape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill: string; alpha?: number }
  | { kind: "circle"; cx: number; cy: number; r: number; fill: string; alpha?: number }
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; fill: string; alpha?: number }
  | { kind: "poly"; points: number[]; fill: string; alpha?: number }
  | {
      kind: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
      width: number;
      alpha?: number;
      round?: boolean;
    };

/** Что вокруг клетки: возвращает тип соседа или null за краем карты. */
export type NeighborLookup = (dx: number, dy: number) => Terrain | null;

/* ------------------------------------------------------------------ */
/* Случайность без случайности                                         */
/* ------------------------------------------------------------------ */

/**
 * Число 0…1 из координат клетки. Не Math.random: рисунок обязан повторяться
 * при каждой перерисовке, иначе трава шевелилась бы при каждом движении фишки.
 */
export function noise(x: number, y: number, salt: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 100000) / 100000;
}

/** Значение в промежутке — то же зерно, но сразу в нужных границах. */
function between(x: number, y: number, salt: number, lo: number, hi: number): number {
  return lo + noise(x, y, salt) * (hi - lo);
}

/* ------------------------------------------------------------------ */
/* Цвета                                                               */
/* ------------------------------------------------------------------ */

/** Осветление и затемнение цвета: палитра задаётся одним тоном на тип. */
export function shade(hex: string, amount: number): string {
  const value = hex.replace("#", "");
  const full =
    value.length === 3
      ? value.split("").map((c) => c + c).join("")
      : value.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(full, 16);
  const channel = (shift: number) => {
    const c = (num >> shift) & 255;
    const next = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.max(0, Math.min(255, Math.round(next)));
  };
  const to2 = (n: number) => n.toString(16).padStart(2, "0");
  return `#${to2(channel(16))}${to2(channel(8))}${to2(channel(0))}`;
}

export interface Palette {
  base: string;
  dark: string;
  darker: string;
  light: string;
  lighter: string;
  accent: string;
}

const PALETTE_CACHE = new Map<Terrain, Palette>();

/** Палитра типа местности: пять ступеней от одного цвета плюс свой акцент. */
export function palette(type: Terrain): Palette {
  const cached = PALETTE_CACHE.get(type);
  if (cached) return cached;

  const base = TERRAIN[type].fill;
  const made: Palette = {
    base,
    dark: shade(base, -0.14),
    darker: shade(base, -0.3),
    light: shade(base, 0.12),
    lighter: shade(base, 0.26),
    accent: ACCENT[type] ?? shade(base, -0.45),
  };
  PALETTE_CACHE.set(type, made);
  return made;
}

/** Цвет, который не выводится из основного: пена, стволы, свечение лавы. */
const ACCENT: Partial<Record<Terrain, string>> = {
  grass: "#6f9a4e",
  forest: "#3c5a30",
  water: "#cfe6f2",
  deep: "#0f3d5c",
  swamp: "#5c6b3a",
  sand: "#c9b47f",
  snow: "#b9cddd",
  ice: "#7fb4d6",
  lava: "#ffcf5c",
  rubble: "#6f6558",
  wall: "#2f2822",
  floor: "#b9a98f",
  plank: "#7a5230",
  road: "#8d7d68",
  bridge: "#7a5a34",
  stairs: "#9b8c78",
  pit: "#0a0908",
  door: "#5d3a1a",
  doorOpen: "#5d3a1a",
  window: "#e6f2f7",
  bush: "#4e7038",
  tree: "#3a5730",
};

/* ------------------------------------------------------------------ */
/* Родство типов                                                       */
/* ------------------------------------------------------------------ */

/** Мокрое: между собой берега не рисуют, наружу — рисуют. */
const WET: ReadonlySet<Terrain> = new Set<Terrain>(["water", "deep", "swamp"]);

/** Построенное: кладка соединяется, углы срастаются. */
const BUILT: ReadonlySet<Terrain> = new Set<Terrain>(["wall", "door", "window"]);

/** Пути: дорога, мост и лестница вливаются друг в друга. */
const PATHY: ReadonlySet<Terrain> = new Set<Terrain>(["road", "bridge", "stairs", "floor", "plank"]);

function inGroup(group: ReadonlySet<Terrain>, type: Terrain | null): boolean {
  return type !== null && group.has(type);
}

/** Стороны, с которых сосед того же рода: по ним стык не рисуется. */
interface Sides {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

function sidesIn(group: ReadonlySet<Terrain>, at: NeighborLookup): Sides {
  return {
    n: inGroup(group, at(0, -1)),
    e: inGroup(group, at(1, 0)),
    s: inGroup(group, at(0, 1)),
    w: inGroup(group, at(-1, 0)),
  };
}

/* ------------------------------------------------------------------ */
/* Кирпичики рисунка                                                   */
/* ------------------------------------------------------------------ */

function fillCell(fill: string): Shape {
  return { kind: "rect", x: 0, y: 0, w: 1, h: 1, fill };
}

/**
 * Пятна по клетке: главный приём против «штампованности». Размер, место и
 * количество пятен зависят от координат, поэтому две соседние клетки травы
 * никогда не выглядят одинаково.
 */
function mottle(
  x: number,
  y: number,
  colors: string[],
  count: number,
  salt: number,
  size: [number, number] = [0.12, 0.3],
  alpha = 0.5,
): Shape[] {
  const out: Shape[] = [];
  for (let i = 0; i < count; i += 1) {
    const s = salt + i * 17;
    const rx = Math.min(0.5, between(x, y, s + 5, size[0], size[1]));
    const ry = Math.min(0.5, between(x, y, s + 7, size[0], size[1]) * 0.75);
    // Пятно целиком внутри клетки: вылезшее пятно легло бы поверх соседа,
    // нарисованного раньше, и на карте появился бы шов.
    out.push({
      kind: "ellipse",
      cx: Math.min(1 - rx, Math.max(rx, between(x, y, s, 0.05, 0.95))),
      cy: Math.min(1 - ry, Math.max(ry, between(x, y, s + 3, 0.05, 0.95))),
      rx,
      ry,
      fill: colors[i % colors.length],
      alpha,
    });
  }
  return out;
}

/** Мелкая крошка: песчинки, искры на снегу, щебень. */
function speckles(
  x: number,
  y: number,
  color: string,
  count: number,
  salt: number,
  radius: [number, number] = [0.01, 0.028],
  alpha = 0.6,
): Shape[] {
  const out: Shape[] = [];
  for (let i = 0; i < count; i += 1) {
    const s = salt + i * 29;
    out.push({
      kind: "circle",
      cx: between(x, y, s, 0.06, 0.94),
      cy: between(x, y, s + 11, 0.06, 0.94),
      r: between(x, y, s + 13, radius[0], radius[1]),
      fill: color,
      alpha,
    });
  }
  return out;
}

/**
 * Мягкий переход к соседу: вдоль общей стороны раскидываются пятнышки его
 * цвета. Граница перестаёт быть линейкой и становится похожей на природную.
 */
function blendEdges(
  x: number,
  y: number,
  at: NeighborLookup,
  self: Terrain,
  salt: number,
): Shape[] {
  const out: Shape[] = [];
  const dirs: [number, number][] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  dirs.forEach(([dx, dy], index) => {
    const other = at(dx, dy);
    if (other === null || other === self) return;
    // Со стенами, водой и постройками мягкий переход неуместен: там нужен
    // чёткий край, иначе непонятно, где кончается проходимое.
    if (BUILT.has(other) || WET.has(other) || other === "pit" || other === "lava") return;
    if (BUILT.has(self) || WET.has(self) || self === "pit" || self === "lava") return;

    const p = palette(other);
    for (let i = 0; i < 3; i += 1) {
      const s = salt + index * 41 + i * 7;
      const along = between(x, y, s, 0.1, 0.9);
      const depth = between(x, y, s + 3, 0.02, 0.16);
      const cx = dx === 0 ? along : dx > 0 ? 1 - depth : depth;
      const cy = dy === 0 ? along : dy > 0 ? 1 - depth : depth;
      const rx = between(x, y, s + 5, 0.06, 0.16);
      const ry = between(x, y, s + 9, 0.05, 0.13);
      // Пятно перехода тоже держим внутри клетки: вылезшее оно легло бы
      // поверх уже нарисованного соседа и дало шов вместо мягкой границы.
      out.push({
        kind: "ellipse",
        cx: Math.min(1 - rx, Math.max(rx, cx)),
        cy: Math.min(1 - ry, Math.max(ry, cy)),
        rx,
        ry,
        fill: p.base,
        alpha: 0.55,
      });
    }
  });

  return out;
}

/** Тень от того, что стоит выше клетки: стен, деревьев, колонн. */
function castShadow(at: NeighborLookup): Shape[] {
  const out: Shape[] = [];
  const casts = (t: Terrain | null) =>
    t !== null && (BUILT.has(t) || t === "tree" || t === "rubble");

  // Свет падает сверху слева, поэтому тень ложится вниз и вправо.
  if (casts(at(0, -1))) {
    out.push({ kind: "rect", x: 0, y: 0, w: 1, h: 0.22, fill: "#000000", alpha: 0.18 });
  }
  if (casts(at(-1, 0))) {
    out.push({ kind: "rect", x: 0, y: 0, w: 0.2, h: 1, fill: "#000000", alpha: 0.16 });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Рисунок по типам                                                    */
/* ------------------------------------------------------------------ */

export interface CellArt {
  /** Слой поверхности: рисуется для всех клеток первым. */
  ground: Shape[];
  /** Слой подробностей: кроны и тени свешиваются на соседей, поэтому позже. */
  detail: Shape[];
}

/** Земля с травинками: пучки разной длины и наклона, проплешины. */
function grassArt(x: number, y: number, at: NeighborLookup, type: Terrain): CellArt {
  const p = palette(type);
  // Пятна намеренно слабые и мелкие: крупные и контрастные читались как
  // пузыри, а нужен ковёр из разнотравья.
  const ground: Shape[] = [
    fillCell(p.base),
    ...mottle(x, y, [p.light, p.dark], 4, 5, [0.1, 0.24], 0.22),
    ...mottle(x, y, [p.dark, p.accent], 3, 71, [0.05, 0.12], 0.28),
    ...blendEdges(x, y, at, type, 61),
  ];

  const detail: Shape[] = [];
  const blades = 9 + Math.floor(noise(x, y, 9) * 5);
  for (let i = 0; i < blades; i += 1) {
    const s = 100 + i * 13;
    const bx = between(x, y, s, 0.08, 0.92);
    const by = between(x, y, s + 3, 0.15, 0.95);
    const height = between(x, y, s + 5, 0.1, 0.2);
    const lean = between(x, y, s + 7, -0.06, 0.06);
    detail.push({
      kind: "line",
      x1: bx,
      y1: by,
      x2: bx + lean,
      y2: by - height,
      stroke: i % 3 === 0 ? p.accent : i % 3 === 1 ? p.dark : p.lighter,
      width: 0.022,
      alpha: 0.6,
      round: true,
    });
  }
  return { ground, detail };
}

/** Пол: плиты со швами, сколы по краям, редкие трещины. */
function floorArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("floor");
  // Плиты не выходят за клетку: раньше нижний ряд сдвигался на отрицательный
  // отступ и залезал на соседа — на месте ямы и стены появлялись бежевые
  // квадраты, будто кто-то стёр кусок карты.
  const wide = (x + y) % 2 === 0;
  const ground: Shape[] = [
    fillCell(p.dark),
    {
      kind: "rect",
      x: 0.03,
      y: 0.03,
      w: 0.94,
      h: 0.44,
      fill: noise(x, y, 3) > 0.5 ? p.base : p.light,
    },
    {
      kind: "rect",
      x: 0.03,
      y: 0.53,
      w: wide ? 0.58 : 0.36,
      h: 0.44,
      fill: noise(x, y, 4) > 0.5 ? p.base : p.light,
    },
    {
      kind: "rect",
      x: wide ? 0.65 : 0.43,
      y: 0.53,
      w: wide ? 0.32 : 0.54,
      h: 0.44,
      fill: noise(x, y, 5) > 0.5 ? p.light : p.base,
    },
    ...speckles(x, y, p.darker, 5, 21, [0.008, 0.02], 0.35),
  ];

  const detail: Shape[] = [];
  if (noise(x, y, 7) > 0.82) {
    const cx = between(x, y, 33, 0.2, 0.8);
    detail.push({
      kind: "line",
      x1: cx,
      y1: 0.12,
      x2: cx + between(x, y, 35, -0.2, 0.2),
      y2: 0.88,
      stroke: p.darker,
      width: 0.02,
      alpha: 0.5,
    });
  }
  detail.push(...castShadow(at));
  return { ground, detail };
}

/** Песок: волнистая рябь поперёк клетки и редкие камешки. */
function sandArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("sand");
  const ground: Shape[] = [
    fillCell(p.base),
    ...mottle(x, y, [p.light, p.dark], 3, 13, [0.18, 0.4], 0.4),
    ...blendEdges(x, y, at, "sand", 63),
  ];

  const detail: Shape[] = [];
  for (let i = 0; i < 3; i += 1) {
    const s = 200 + i * 19;
    const yy = between(x, y, s, 0.15, 0.85);
    detail.push({
      kind: "line",
      x1: 0.05,
      y1: yy,
      x2: 0.95,
      y2: yy + between(x, y, s + 3, -0.08, 0.08),
      stroke: p.accent,
      width: 0.022,
      alpha: 0.45,
      round: true,
    });
  }
  detail.push(...speckles(x, y, p.darker, 4, 41, [0.012, 0.026], 0.4));
  return { ground, detail };
}

/** Снег: наносы, синеватая тень в низинах, искры наста. */
function snowArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("snow");
  const ground: Shape[] = [
    fillCell(p.base),
    ...mottle(x, y, [p.accent, p.lighter], 3, 17, [0.2, 0.42], 0.35),
    ...blendEdges(x, y, at, "snow", 65),
  ];
  const detail: Shape[] = [
    ...speckles(x, y, "#ffffff", 6, 51, [0.01, 0.022], 0.8),
    ...castShadow(at),
  ];
  return { ground, detail };
}

/** Лёд: гладкие плиты, трещины и блик. */
function iceArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("ice");
  const ground: Shape[] = [
    fillCell(p.base),
    ...mottle(x, y, [p.light, p.accent], 2, 19, [0.25, 0.5], 0.3),
    ...blendEdges(x, y, at, "ice", 67),
  ];

  const detail: Shape[] = [];
  for (let i = 0; i < 2; i += 1) {
    const s = 300 + i * 23;
    const ax = between(x, y, s, 0.1, 0.9);
    const ay = between(x, y, s + 3, 0.1, 0.9);
    detail.push({
      kind: "line",
      x1: ax,
      y1: ay,
      x2: ax + between(x, y, s + 5, -0.35, 0.35),
      y2: ay + between(x, y, s + 7, -0.35, 0.35),
      stroke: p.accent,
      width: 0.018,
      alpha: 0.7,
    });
  }
  detail.push({
    kind: "ellipse",
    cx: between(x, y, 71, 0.25, 0.7),
    cy: between(x, y, 73, 0.2, 0.6),
    rx: 0.16,
    ry: 0.07,
    fill: "#ffffff",
    alpha: 0.35,
  });
  return { ground, detail };
}

/** Вода: глубина к центру, волны и пена у берега. */
function waterArt(x: number, y: number, at: NeighborLookup, type: Terrain): CellArt {
  const p = palette(type);

  // Глубина показывается вытянутыми полосами, а не пятном по центру клетки:
  // круг в каждой клетке складывался в узор из шариков по всей реке.
  const ground: Shape[] = [fillCell(p.base)];
  for (let i = 0; i < 3; i += 1) {
    const s = 380 + i * 23;
    const rx = between(x, y, s + 5, 0.22, 0.45);
    const ry = between(x, y, s + 7, 0.06, 0.14);
    ground.push({
      kind: "ellipse",
      cx: Math.min(1 - rx, Math.max(rx, between(x, y, s, 0.1, 0.9))),
      cy: Math.min(1 - ry, Math.max(ry, between(x, y, s + 3, 0.1, 0.9))),
      rx,
      ry,
      fill: i === 0 ? p.dark : i === 1 ? p.darker : p.light,
      alpha: 0.3,
    });
  }

  const detail: Shape[] = [];
  const waves = type === "deep" ? 2 : 3;
  for (let i = 0; i < waves; i += 1) {
    const s = 400 + i * 31;
    const yy = between(x, y, s, 0.18, 0.82);
    const from = between(x, y, s + 3, 0.08, 0.4);
    detail.push({
      kind: "line",
      x1: from,
      y1: yy,
      x2: from + between(x, y, s + 5, 0.25, 0.5),
      y2: yy,
      stroke: p.accent,
      width: 0.026,
      alpha: type === "deep" ? 0.35 : 0.55,
      round: true,
    });
  }

  detail.push(...foamEdges(x, y, at));

  return { ground, detail };
}

/** Пена там, где вода упирается в сушу. Нужна и поверх нарисованной картинки. */
function foamEdges(x: number, y: number, at: NeighborLookup): Shape[] {
  const wet = sidesIn(WET, at);
  const out: Shape[] = [];
  const foam = "#e8f4fa";

  for (const side of ["n", "e", "s", "w"] as (keyof Sides)[]) {
    if (wet[side]) continue;
    const horizontal = side === "n" || side === "s";
    const at0 = side === "n" ? 0 : side === "s" ? 1 : side === "w" ? 0 : 1;
    for (let i = 0; i < 4; i += 1) {
      const s = 500 + i * 37 + side.charCodeAt(0);
      const along = between(x, y, s, 0.05, 0.95);
      const depth = between(x, y, s + 3, 0.03, 0.12);
      out.push({
        kind: "ellipse",
        cx: horizontal ? along : at0 === 0 ? depth : 1 - depth,
        cy: horizontal ? (at0 === 0 ? depth : 1 - depth) : along,
        rx: horizontal ? between(x, y, s + 5, 0.08, 0.18) : 0.06,
        ry: horizontal ? 0.05 : between(x, y, s + 5, 0.08, 0.18),
        fill: foam,
        alpha: 0.6,
      });
    }
  }
  return out;
}

/** Болото: муть, лужи, кочки и торчащий камыш. */
function swampArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("swamp");
  const ground: Shape[] = [
    fillCell(p.base),
    ...mottle(x, y, [p.dark, p.darker], 3, 27, [0.15, 0.35], 0.55),
    ...mottle(x, y, ["#4a6b6b"], 2, 29, [0.1, 0.24], 0.5),
  ];

  const detail: Shape[] = [];
  const reeds = 3 + Math.floor(noise(x, y, 31) * 3);
  for (let i = 0; i < reeds; i += 1) {
    const s = 600 + i * 17;
    const bx = between(x, y, s, 0.12, 0.88);
    const by = between(x, y, s + 3, 0.5, 0.95);
    detail.push({
      kind: "line",
      x1: bx,
      y1: by,
      x2: bx + between(x, y, s + 5, -0.08, 0.08),
      y2: by - between(x, y, s + 7, 0.18, 0.32),
      stroke: "#7c8a4a",
      width: 0.025,
      alpha: 0.8,
      round: true,
    });
  }
  detail.push(...castShadow(at));
  return { ground, detail };
}

/** Обломки: угловатые камни с подсветкой сверху и тенью снизу. */
function rubbleArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("rubble");
  const ground: Shape[] = [
    fillCell(p.base),
    ...mottle(x, y, [p.dark, p.light], 3, 33, [0.15, 0.3], 0.4),
  ];

  const detail: Shape[] = [];
  const stones = 3 + Math.floor(noise(x, y, 35) * 3);
  for (let i = 0; i < stones; i += 1) {
    const s = 700 + i * 23;
    const cx = between(x, y, s, 0.15, 0.85);
    const cy = between(x, y, s + 3, 0.15, 0.85);
    const r = between(x, y, s + 5, 0.08, 0.17);
    const tilt = between(x, y, s + 7, -0.4, 0.4);
    detail.push({
      kind: "poly",
      points: [
        cx - r, cy + r * 0.6,
        cx - r * 0.5 + tilt * 0.1, cy - r,
        cx + r * 0.8, cy - r * 0.5,
        cx + r, cy + r * 0.7,
        cx + tilt * 0.2, cy + r,
      ],
      fill: i % 2 === 0 ? p.light : p.lighter,
    });
    detail.push({
      kind: "poly",
      points: [cx - r, cy + r * 0.6, cx + tilt * 0.2, cy + r, cx + r, cy + r * 0.7],
      fill: p.darker,
      alpha: 0.5,
    });
  }
  detail.push(...castShadow(at));
  return { ground, detail };
}

/** Кладка: ряды камней со смещением, углы срастаются с соседними стенами. */
function wallArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("wall");

  const ground: Shape[] = [fillCell(p.darker)];

  // Три ряда кладки, чётные ряды сдвинуты — как в настоящей стене.
  const rows = 3;
  const rowH = 1 / rows;
  for (let r = 0; r < rows; r += 1) {
    const shifted = (Math.floor(y * rows) + r) % 2 === 1;
    const offset = shifted ? -0.25 : 0;
    for (let c = -1; c < 3; c += 1) {
      const bx = c * 0.5 + offset;
      if (bx > 1 || bx + 0.5 < 0) continue;
      const tone = noise(x * 3 + c, y * 3 + r, 43);
      ground.push({
        kind: "rect",
        x: Math.max(0.02, bx + 0.02),
        y: r * rowH + 0.02,
        w: Math.min(0.5, 1 - Math.max(0.02, bx + 0.02)) - 0.03,
        h: rowH - 0.04,
        fill: tone > 0.66 ? p.light : tone > 0.33 ? p.base : p.dark,
      });
    }
  }

  return { ground, detail: wallEdges(at) };
}

/**
 * Кромки стены: открытая грань светлее сверху и темнее снизу. Именно они
 * поднимают стену над полом, поэтому дорисовываются и поверх картинки.
 */
function wallEdges(at: NeighborLookup): Shape[] {
  const p = palette("wall");
  const built = sidesIn(BUILT, at);
  const out: Shape[] = [];
  if (!built.n) out.push({ kind: "rect", x: 0, y: 0, w: 1, h: 0.07, fill: p.lighter, alpha: 0.55 });
  if (!built.s) out.push({ kind: "rect", x: 0, y: 0.9, w: 1, h: 0.1, fill: "#000000", alpha: 0.4 });
  if (!built.w) out.push({ kind: "rect", x: 0, y: 0, w: 0.06, h: 1, fill: p.lighter, alpha: 0.3 });
  if (!built.e) out.push({ kind: "rect", x: 0.94, y: 0, w: 0.06, h: 1, fill: "#000000", alpha: 0.3 });
  return out;
}

/** Ось прохода: вдоль чего стоит дверь, тянется мост, ведут ступени. */
function axisOf(at: NeighborLookup, group: ReadonlySet<Terrain>): "h" | "v" {
  const sides = sidesIn(group, at);
  if (sides.w || sides.e) return "h";
  if (sides.n || sides.s) return "v";
  return "h";
}

/** Дверь: доски, кованые полосы и ручка; поворачивается по стене. */
function doorArt(x: number, y: number, at: NeighborLookup, open: boolean): CellArt {
  const wood = "#8a5a2b";
  const dark = shade(wood, -0.35);
  const light = shade(wood, 0.2);
  const iron = "#43474d";
  const horizontal = axisOf(at, BUILT) === "h";

  const floorP = palette("floor");
  const ground: Shape[] = [fillCell(floorP.dark), ...speckles(x, y, floorP.darker, 4, 47, [0.01, 0.02], 0.3)];

  // Косяки по краям проёма — общие и для открытой, и для закрытой двери.
  const jamb = palette("wall");
  if (horizontal) {
    ground.push({ kind: "rect", x: 0, y: 0, w: 1, h: 0.12, fill: jamb.base });
    ground.push({ kind: "rect", x: 0, y: 0.88, w: 1, h: 0.12, fill: jamb.base });
  } else {
    ground.push({ kind: "rect", x: 0, y: 0, w: 0.12, h: 1, fill: jamb.base });
    ground.push({ kind: "rect", x: 0.88, y: 0, w: 0.12, h: 1, fill: jamb.base });
  }

  const detail: Shape[] = [];

  if (!open) {
    // Полотно на весь проём: пять досок и две кованые полосы поперёк.
    const leaf = horizontal
      ? { x: 0.06, y: 0.2, w: 0.88, h: 0.6 }
      : { x: 0.2, y: 0.06, w: 0.6, h: 0.88 };
    detail.push({ kind: "rect", ...leaf, fill: wood });
    for (let i = 1; i < 5; i += 1) {
      const t = i / 5;
      detail.push(
        horizontal
          ? {
              kind: "line",
              x1: leaf.x + leaf.w * t,
              y1: leaf.y,
              x2: leaf.x + leaf.w * t,
              y2: leaf.y + leaf.h,
              stroke: dark,
              width: 0.016,
              alpha: 0.8,
            }
          : {
              kind: "line",
              x1: leaf.x,
              y1: leaf.y + leaf.h * t,
              x2: leaf.x + leaf.w,
              y2: leaf.y + leaf.h * t,
              stroke: dark,
              width: 0.016,
              alpha: 0.8,
            },
      );
    }
    for (const t of [0.28, 0.72]) {
      detail.push(
        horizontal
          ? { kind: "rect", x: leaf.x, y: leaf.y + leaf.h * t - 0.03, w: leaf.w, h: 0.06, fill: iron }
          : { kind: "rect", x: leaf.x + leaf.w * t - 0.03, y: leaf.y, w: 0.06, h: leaf.h, fill: iron },
      );
    }
    detail.push({
      kind: "circle",
      cx: horizontal ? 0.82 : 0.5,
      cy: horizontal ? 0.5 : 0.82,
      r: 0.045,
      fill: light,
    });
    return { ground, detail };
  }

  // Открытая: полотно отведено к косяку, на полу — след дуги.
  const leaf = horizontal
    ? { kind: "rect" as const, x: 0.06, y: 0.16, w: 0.16, h: 0.68, fill: wood }
    : { kind: "rect" as const, x: 0.16, y: 0.06, w: 0.68, h: 0.16, fill: wood };
  detail.push(leaf);
  detail.push({
    kind: "line",
    x1: horizontal ? 0.22 : 0.5,
    y1: horizontal ? 0.5 : 0.22,
    x2: horizontal ? 0.9 : 0.72,
    y2: horizontal ? 0.24 : 0.9,
    stroke: floorP.darker,
    width: 0.02,
    alpha: 0.4,
  });
  return { ground, detail };
}

/** Окно: та же кладка, но с проёмом и стеклом. */
function windowArt(x: number, y: number, at: NeighborLookup): CellArt {
  const built = wallArt(x, y, at);
  const horizontal = axisOf(at, BUILT) === "h";
  const glass = "#bfe0ee";

  const opening = horizontal
    ? { x: 0.1, y: 0.28, w: 0.8, h: 0.44 }
    : { x: 0.28, y: 0.1, w: 0.44, h: 0.8 };

  const detail: Shape[] = [
    ...built.detail,
    { kind: "rect", ...opening, fill: "#2b3238" },
    {
      kind: "rect",
      x: opening.x + 0.03,
      y: opening.y + 0.03,
      w: opening.w - 0.06,
      h: opening.h - 0.06,
      fill: glass,
      alpha: 0.85,
    },
    {
      kind: "line",
      x1: opening.x + 0.05,
      y1: opening.y + opening.h - 0.06,
      x2: opening.x + opening.w * 0.55,
      y2: opening.y + 0.06,
      stroke: "#ffffff",
      width: 0.03,
      alpha: 0.5,
    },
    horizontal
      ? { kind: "rect", x: 0.48, y: opening.y, w: 0.04, h: opening.h, fill: "#4a4038" }
      : { kind: "rect", x: opening.x, y: 0.48, w: opening.w, h: 0.04, fill: "#4a4038" },
  ];

  return { ground: built.ground, detail };
}

/** Крона: несколько перекрывающихся шапок с тенью и просветами. */
function canopy(
  x: number,
  y: number,
  cx: number,
  cy: number,
  r: number,
  salt: number,
  colors: { dark: string; base: string; light: string },
): Shape[] {
  const out: Shape[] = [];
  // Тень ложится вниз и вправо — свет один на всю карту.
  out.push({
    kind: "ellipse",
    cx: cx + r * 0.28,
    cy: cy + r * 0.34,
    rx: r * 0.95,
    ry: r * 0.8,
    fill: "#000000",
    alpha: 0.22,
  });
  for (let i = 0; i < 3; i += 1) {
    const s = salt + i * 19;
    out.push({
      kind: "circle",
      cx: cx + between(x, y, s, -r * 0.35, r * 0.35),
      cy: cy + between(x, y, s + 3, -r * 0.35, r * 0.35),
      r: r * between(x, y, s + 5, 0.6, 0.92),
      fill: i === 0 ? colors.dark : i === 1 ? colors.base : colors.light,
    });
  }
  // Блик с той стороны, откуда светит.
  out.push({
    kind: "ellipse",
    cx: cx - r * 0.3,
    cy: cy - r * 0.34,
    rx: r * 0.34,
    ry: r * 0.26,
    fill: colors.light,
    alpha: 0.7,
  });
  return out;
}

/** Лес: полог из нескольких крон, свешивается за край клетки. */
function forestArt(x: number, y: number, at: NeighborLookup): CellArt {
  const grass = grassArt(x, y, at, "grass");
  const p = palette("forest");
  const colors = { dark: p.darker, base: p.dark, light: p.base };

  const ground: Shape[] = [
    ...grass.ground,
    ...mottle(x, y, [p.darker, p.dark], 4, 79, [0.24, 0.46], 0.22),
  ];

  const detail: Shape[] = [...grass.detail];
  const crowns = 2 + Math.floor(noise(x, y, 53) * 2);
  for (let i = 0; i < crowns; i += 1) {
    const s = 800 + i * 29;
    detail.push(
      ...canopy(
        x,
        y,
        between(x, y, s, 0.2, 0.8),
        between(x, y, s + 3, 0.2, 0.8),
        between(x, y, s + 5, 0.26, 0.4),
        s + 7,
        colors,
      ),
    );
  }
  return { ground, detail };
}

/** Кусты: низкая поросль без стволов, клетка остаётся читаемой. */
function bushArt(x: number, y: number, at: NeighborLookup): CellArt {
  const grass = grassArt(x, y, at, "grass");
  const p = palette("bush");
  const colors = { dark: p.dark, base: p.base, light: p.light };

  const detail: Shape[] = [...grass.detail];
  for (let i = 0; i < 3; i += 1) {
    const s = 900 + i * 31;
    detail.push(
      ...canopy(
        x,
        y,
        between(x, y, s, 0.22, 0.78),
        between(x, y, s + 3, 0.3, 0.8),
        between(x, y, s + 5, 0.15, 0.24),
        s + 7,
        colors,
      ),
    );
  }
  return { ground: grass.ground, detail };
}

/** Дерево: ствол с корневым утолщением и большая крона поверх. */
function treeArt(x: number, y: number, at: NeighborLookup): CellArt {
  const grass = grassArt(x, y, at, "grass");
  const p = palette("tree");
  const trunk = "#6b4a2c";
  const colors = { dark: p.darker, base: p.dark, light: p.base };

  const detail: Shape[] = [...grass.detail];
  detail.push({
    kind: "ellipse",
    cx: 0.62,
    cy: 0.68,
    rx: 0.34,
    ry: 0.22,
    fill: "#000000",
    alpha: 0.25,
  });
  detail.push({ kind: "poly", points: [0.44, 0.86, 0.56, 0.86, 0.54, 0.42, 0.46, 0.42], fill: trunk });
  detail.push({
    kind: "poly",
    points: [0.38, 0.88, 0.62, 0.88, 0.56, 0.78, 0.44, 0.78],
    fill: shade(trunk, -0.25),
  });
  detail.push(...canopy(x, y, 0.5, 0.42, 0.44, 950, colors));
  return { ground: grass.ground, detail };
}

/** Дорога: полосы к соседним путям, колея и щебень. */
function roadArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("road");
  const grass = palette("grass");
  const sides = sidesIn(PATHY, at);

  const ground: Shape[] = [
    fillCell(grass.base),
    ...mottle(x, y, [grass.dark], 2, 57, [0.2, 0.4], 0.4),
  ];

  const half = 0.32;
  // Пятно посередине плюс рукав в каждую сторону, где путь продолжается.
  ground.push({ kind: "ellipse", cx: 0.5, cy: 0.5, rx: half + 0.06, ry: half + 0.06, fill: p.base });
  const arm = (side: keyof Sides) => {
    if (!sides[side]) return;
    const band =
      side === "n"
        ? { x: 0.5 - half, y: -0.02, w: half * 2, h: 0.56 }
        : side === "s"
          ? { x: 0.5 - half, y: 0.46, w: half * 2, h: 0.56 }
          : side === "w"
            ? { x: -0.02, y: 0.5 - half, w: 0.56, h: half * 2 }
            : { x: 0.46, y: 0.5 - half, w: 0.56, h: half * 2 };
    ground.push({ kind: "rect", ...band, fill: p.base });
  };
  (["n", "e", "s", "w"] as (keyof Sides)[]).forEach(arm);

  const detail: Shape[] = [
    ...speckles(x, y, p.dark, 6, 59, [0.012, 0.026], 0.5),
    ...speckles(x, y, p.light, 4, 61, [0.01, 0.02], 0.5),
  ];

  // Колея вдоль основного направления.
  const vertical = sides.n || sides.s;
  for (const t of [0.38, 0.62]) {
    detail.push(
      vertical
        ? { kind: "line", x1: t, y1: 0, x2: t, y2: 1, stroke: p.dark, width: 0.03, alpha: 0.35 }
        : { kind: "line", x1: 0, y1: t, x2: 1, y2: t, stroke: p.dark, width: 0.03, alpha: 0.35 },
    );
  }
  return { ground, detail };
}

/** Мост: настил поперёк хода и перила по бокам. */
function bridgeArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("bridge");
  const water = palette("water");
  const vertical = axisOf(at, PATHY) === "v";

  const ground: Shape[] = [fillCell(water.dark)];
  const deck = vertical
    ? { x: 0.08, y: -0.01, w: 0.84, h: 1.02 }
    : { x: -0.01, y: 0.08, w: 1.02, h: 0.84 };
  ground.push({ kind: "rect", ...deck, fill: p.base });

  const detail: Shape[] = [];
  const planks = 6;
  for (let i = 1; i < planks; i += 1) {
    const t = i / planks;
    detail.push(
      vertical
        ? { kind: "line", x1: deck.x, y1: t, x2: deck.x + deck.w, y2: t, stroke: p.dark, width: 0.02, alpha: 0.7 }
        : { kind: "line", x1: t, y1: deck.y, x2: t, y2: deck.y + deck.h, stroke: p.dark, width: 0.02, alpha: 0.7 },
    );
  }
  // Перила вдоль хода.
  const rail = shade(p.base, -0.3);
  if (vertical) {
    detail.push({ kind: "rect", x: 0.06, y: 0, w: 0.05, h: 1, fill: rail });
    detail.push({ kind: "rect", x: 0.89, y: 0, w: 0.05, h: 1, fill: rail });
  } else {
    detail.push({ kind: "rect", x: 0, y: 0.06, w: 1, h: 0.05, fill: rail });
    detail.push({ kind: "rect", x: 0, y: 0.89, w: 1, h: 0.05, fill: rail });
  }
  return { ground, detail };
}

/**
 * Дощатый пол: длинные доски со стыками вразбежку.
 *
 * Доски кладут вдоль длинной стороны комнаты, но комнату клетка не знает,
 * поэтому направление берётся от соседей — так же, как у моста и дороги. Шов
 * между досками сдвигается от клетки к клетке: сплошная решётка стыков выдаёт
 * рисованную сетку, а настоящий пол так не выглядит.
 */
function plankArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("plank");
  const vertical = axisOf(at, PATHY) === "v";
  const ground: Shape[] = [fillCell(p.base)];

  const planks = 4;
  const detail: Shape[] = [];
  for (let i = 0; i < planks; i += 1) {
    const t = i / planks;
    const tone = between(x * 7 + i, y * 13, 4411, -0.07, 0.07);
    ground.push(
      vertical
        ? { kind: "rect", x: t, y: 0, w: 1 / planks, h: 1, fill: shade(p.base, tone) }
        : { kind: "rect", x: 0, y: t, w: 1, h: 1 / planks, fill: shade(p.base, tone) },
    );
    if (i > 0) {
      detail.push(
        vertical
          ? { kind: "line", x1: t, y1: 0, x2: t, y2: 1, stroke: p.darker, width: 0.016, alpha: 0.55 }
          : { kind: "line", x1: 0, y1: t, x2: 1, y2: t, stroke: p.darker, width: 0.016, alpha: 0.55 },
      );
    }
  }

  // Поперечный стык: у каждой клетки на своей высоте, иначе доски выглядят
  // нарезанными по линейке.
  const seam = between(x, y, 907, 0.25, 0.75);
  detail.push(
    vertical
      ? { kind: "line", x1: 0, y1: seam, x2: 1, y2: seam, stroke: p.darker, width: 0.02, alpha: 0.4 }
      : { kind: "line", x1: seam, y1: 0, x2: seam, y2: 1, stroke: p.darker, width: 0.02, alpha: 0.4 },
  );

  // Сучки: две-три точки на клетку, чтобы дерево не было пластиковым.
  detail.push(...speckles(x, y, p.darker, 3, 3312, [0.012, 0.022], 0.45));
  detail.push(...castShadow(at));
  return { ground, detail };
}

/** Лестница: ступени поперёк подъёма, тень под каждой. */
function stairsArt(x: number, y: number, at: NeighborLookup): CellArt {
  const p = palette("stairs");
  // Направление марша задают соседние ступени: два марша в столбик — это
  // подъём вверх, и ступени поперёк него, а не вдоль. Если соседних ступеней
  // нет, ориентируемся по проходам, как раньше.
  const STAIRS: ReadonlySet<Terrain> = new Set<Terrain>(["stairs"]);
  const near = sidesIn(STAIRS, at);
  const vertical =
    near.n || near.s ? true : near.e || near.w ? false : axisOf(at, PATHY) === "v";
  const ground: Shape[] = [fillCell(p.dark)];

  const steps = 5;
  const detail: Shape[] = [];
  // Ступени сами по себе выглядели решёткой. Перепад от тёмного к светлому
  // вдоль марша показывает, что лестница поднимается, а не стоит забором.
  for (let i = 0; i < steps; i += 1) {
    const t = i / steps;
    const size = 1 / steps;
    ground.push(
      vertical
        ? { kind: "rect", x: 0.06, y: t + 0.012, w: 0.88, h: size - 0.024, fill: i % 2 ? p.base : p.light }
        : { kind: "rect", x: t + 0.012, y: 0.06, w: size - 0.024, h: 0.88, fill: i % 2 ? p.base : p.light },
    );
    detail.push(
      vertical
        ? { kind: "rect", x: 0.06, y: t + size - 0.035, w: 0.88, h: 0.035, fill: "#000000", alpha: 0.32 }
        : { kind: "rect", x: t + size - 0.035, y: 0.06, w: 0.035, h: 0.88, fill: "#000000", alpha: 0.32 },
    );
    detail.push(
      vertical
        ? { kind: "rect", x: 0.06, y: t + 0.012, w: 0.88, h: 0.022, fill: "#ffffff", alpha: 0.35 }
        : { kind: "rect", x: t + 0.012, y: 0.06, w: 0.022, h: 0.88, fill: "#ffffff", alpha: 0.35 },
    );
    const rise = 0.26 * (1 - i / (steps - 1));
    detail.push(
      vertical
        ? { kind: "rect", x: 0.06, y: t, w: 0.88, h: size, fill: "#000000", alpha: rise }
        : { kind: "rect", x: t, y: 0.06, w: size, h: 0.88, fill: "#000000", alpha: rise },
    );
  }
  if (vertical) {
    detail.push({ kind: "rect", x: 0, y: 0, w: 0.06, h: 1, fill: "#000000", alpha: 0.3 });
    detail.push({ kind: "rect", x: 0.94, y: 0, w: 0.06, h: 1, fill: "#000000", alpha: 0.3 });
  } else {
    detail.push({ kind: "rect", x: 0, y: 0, w: 1, h: 0.06, fill: "#000000", alpha: 0.3 });
    detail.push({ kind: "rect", x: 0, y: 0.94, w: 1, h: 0.06, fill: "#000000", alpha: 0.3 });
  }
  return { ground, detail };
}

/**
 * Винтовая лестница в одну клетку: ступени расходятся от опорного столба.
 *
 * Прямой марш в башню не влезает — она сама шириной в несколько клеток, — а
 * винтовая занимает ровно одну и потому рисуется отдельно.
 */
function spiralArt(): CellArt {
  const p = palette("spiral");
  const ground: Shape[] = [
    fillCell(p.dark),
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.46, fill: p.base },
  ];

  const detail: Shape[] = [];
  const steps = 8;
  for (let i = 0; i < steps; i += 1) {
    const from = (i / steps) * Math.PI * 2;
    const to = ((i + 1) / steps) * Math.PI * 2;
    // Ступень — клин от столба к стене; чередование тонов показывает подъём.
    detail.push({
      kind: "poly",
      points: [
        0.5, 0.5,
        0.5 + Math.cos(from) * 0.44, 0.5 + Math.sin(from) * 0.44,
        0.5 + Math.cos((from + to) / 2) * 0.46, 0.5 + Math.sin((from + to) / 2) * 0.46,
        0.5 + Math.cos(to) * 0.44, 0.5 + Math.sin(to) * 0.44,
      ],
      fill: i % 2 === 0 ? p.light : p.base,
    });
    detail.push({
      kind: "line",
      x1: 0.5,
      y1: 0.5,
      x2: 0.5 + Math.cos(from) * 0.44,
      y2: 0.5 + Math.sin(from) * 0.44,
      stroke: p.darker,
      width: 0.016,
      alpha: 0.8,
    });
    // Тень с одной стороны ступени: по ней видно, куда лестница поднимается.
    detail.push({
      kind: "line",
      x1: 0.5 + Math.cos(from) * 0.2,
      y1: 0.5 + Math.sin(from) * 0.2,
      x2: 0.5 + Math.cos(from) * 0.44,
      y2: 0.5 + Math.sin(from) * 0.44,
      stroke: "#000000",
      width: 0.03,
      alpha: 0.18,
    });
  }

  // Опорный столб посередине.
  detail.push({ kind: "circle", cx: 0.5, cy: 0.5, r: 0.11, fill: p.darker });
  detail.push({ kind: "circle", cx: 0.5, cy: 0.5, r: 0.08, fill: p.light });
  return { ground, detail };
}

/** Лава: остывшая корка и раскалённые трещины между кусками. */
function lavaArt(x: number, y: number): CellArt {
  const p = palette("lava");
  const crust = "#3d1f16";
  // Снизу — раскалённое, сверху — корка. Видно должно быть в основном корку,
  // иначе клетка светится как фонарь и перетягивает на себя всю карту.
  const ground: Shape[] = [fillCell(p.base)];
  ground.push(...mottle(x, y, [p.accent, "#ff8a3c"], 3, 63, [0.12, 0.26], 0.6));

  const detail: Shape[] = [];
  const plates = 5 + Math.floor(noise(x, y, 65) * 3);
  for (let i = 0; i < plates; i += 1) {
    const s = 1000 + i * 37;
    const cx = between(x, y, s, 0.12, 0.88);
    const cy = between(x, y, s + 3, 0.12, 0.88);
    const r = between(x, y, s + 5, 0.14, 0.26);
    detail.push({
      kind: "poly",
      points: [
        cx - r, cy,
        cx - r * 0.4, cy - r,
        cx + r * 0.6, cy - r * 0.7,
        cx + r, cy + r * 0.3,
        cx + r * 0.2, cy + r,
      ],
      fill: i % 2 === 0 ? crust : shade(crust, 0.14),
      alpha: 0.95,
    });
  }
  return { ground, detail };
}

/** Яма: тёмный провал с подсвеченным ближним краем. */
function pitArt(x: number, y: number, at: NeighborLookup): CellArt {
  const around = palette(at(0, 0) === "pit" ? "floor" : "floor");
  const ground: Shape[] = [
    fillCell(around.dark),
    { kind: "ellipse", cx: 0.5, cy: 0.5, rx: 0.46, ry: 0.46, fill: "#3a322b" },
    { kind: "ellipse", cx: 0.5, cy: 0.5, rx: 0.4, ry: 0.4, fill: "#241f1b" },
    { kind: "ellipse", cx: 0.5, cy: 0.51, rx: 0.33, ry: 0.33, fill: "#0d0b09" },
  ];
  // Освещённый край собирается из бусин по дуге: сплошная черта выглядела
  // вырезанным клином, будто из ямы кто-то откусил.
  const detail: Shape[] = [];
  for (let i = 0; i < 9; i += 1) {
    const angle = Math.PI * (0.58 + (i / 8) * 0.84);
    detail.push({
      kind: "circle",
      cx: 0.5 + Math.cos(angle) * 0.475,
      cy: 0.5 + Math.sin(angle) * 0.475,
      r: 0.035,
      fill: around.light,
      alpha: 0.4,
    });
  }
  detail.push(...speckles(x, y, around.darker, 3, 67, [0.012, 0.024], 0.5));
  return { ground, detail };
}

/* ------------------------------------------------------------------ */
/* Выбор рисунка                                                       */
/* ------------------------------------------------------------------ */

/**
 * Рисунок клетки. `at(dx, dy)` возвращает тип соседа или null за краем —
 * благодаря ему стены складываются в кладку, а у воды появляется берег.
 */
export function tileArt(
  type: Terrain,
  x: number,
  y: number,
  at: NeighborLookup,
): CellArt {
  switch (type) {
    // Пустота не рисуется ничем: сквозь неё видно то, что нарисовано ниже —
    // подложку этажа под ногами.
    case "void":
      return { ground: [], detail: [] };
    case "grass":
      return grassArt(x, y, at, "grass");
    case "plank":
      return plankArt(x, y, at);
    case "floor":
      return floorArt(x, y, at);
    case "sand":
      return sandArt(x, y, at);
    case "snow":
      return snowArt(x, y, at);
    case "ice":
      return iceArt(x, y, at);
    case "water":
    case "deep":
      return waterArt(x, y, at, type);
    case "swamp":
      return swampArt(x, y, at);
    case "rubble":
      return rubbleArt(x, y, at);
    case "wall":
      return wallArt(x, y, at);
    case "door":
      return doorArt(x, y, at, false);
    case "doorOpen":
      return doorArt(x, y, at, true);
    case "window":
      return windowArt(x, y, at);
    case "forest":
      return forestArt(x, y, at);
    case "bush":
      return bushArt(x, y, at);
    case "tree":
      return treeArt(x, y, at);
    case "road":
      return roadArt(x, y, at);
    case "bridge":
      return bridgeArt(x, y, at);
    case "stairs":
      return stairsArt(x, y, at);
    case "spiral":
      return spiralArt();
    case "lava":
      return lavaArt(x, y);
    case "pit":
      return pitArt(x, y, at);
  }
}

/**
 * Что дорисовывается поверх нарисованной картинки.
 *
 * Картинка знает только саму себя: она не в курсе, что слева кончилась вода,
 * а сверху стоит стена. Стыки, тени и кромки остаются за кодом — без них
 * карта из картинок выглядит ковриком из квадратов.
 */
export function overlayArt(
  type: Terrain,
  x: number,
  y: number,
  at: NeighborLookup,
): Shape[] {
  if (WET.has(type)) return foamEdges(x, y, at);
  if (type === "wall") return wallEdges(at);
  return castShadow(at);
}

/* ------------------------------------------------------------------ */
/* Стены по границам клеток                                            */
/* ------------------------------------------------------------------ */

/**
 * Толщина стены в долях клетки. Клетка — пять футов, стена дома — ладонь
 * камня; в масштабе это тонкая полоса. Но совсем тонкую за столом не видно,
 * поэтому берём заметную, но не съедающую место.
 */
export const WALL_THICKNESS = 0.16;

/**
 * Стена, дверь или окно на границе клеток.
 *
 * Координаты — от клетки, которой принадлежит ребро: «h» рисуется вдоль её
 * верхнего края, «v» — вдоль левого. Полоса чуть выходит за концы, чтобы
 * углы срастались сами и не приходилось разбирать все восемь случаев стыков.
 */
export function edgeWallArt(kind: WallKind, side: WallSide): Shape[] {
  const t = WALL_THICKNESS;
  const half = t / 2;
  const horizontal = side === "h";
  const p = palette("wall");

  /** Полоса вдоль ребра: от доли a до доли b по длине, толщиной d от центра. */
  const band = (from: number, to: number, offset: number, depth: number, fill: string, alpha?: number): Shape =>
    horizontal
      ? { kind: "rect", x: from, y: offset - depth / 2, w: to - from, h: depth, fill, alpha }
      : { kind: "rect", x: offset - depth / 2, y: from, w: depth, h: to - from, fill, alpha };

  if (kind === "wall") {
    const out: Shape[] = [
      // Тень на пол с той стороны, куда падает свет.
      band(-half, 1 + half, half * 0.9, t * 1.2, "#000000", 0.22),
      band(-half, 1 + half, 0, t, p.darker),
      band(-half, 1 + half, -half * 0.35, t * 0.35, p.base),
    ];
    // Швы кладки поперёк полосы: без них стена читается лентой скотча.
    for (let i = 1; i < 4; i += 1) {
      const at = i / 4;
      out.push(
        horizontal
          ? { kind: "line", x1: at, y1: -half, x2: at, y2: half, stroke: p.dark, width: 0.012, alpha: 0.8 }
          : { kind: "line", x1: -half, y1: at, x2: half, y2: at, stroke: p.dark, width: 0.012, alpha: 0.8 },
      );
    }
    return out;
  }

  if (kind === "window") {
    return [
      band(-half, 1 + half, half * 0.9, t * 1.1, "#000000", 0.18),
      band(-half, 0.2, 0, t, p.darker),
      band(0.8, 1 + half, 0, t, p.darker),
      band(0.18, 0.82, 0, t * 1.25, "#2b3238"),
      band(0.21, 0.79, 0, t * 0.85, "#cfeaf6"),
      band(0.47, 0.53, 0, t * 1.25, "#3a3128"),
    ];
  }

  const wood = "#8a5a2b";
  const iron = "#43474d";

  if (kind === "door") {
    return [
      band(-half, 1 + half, half * 0.9, t * 1.1, "#000000", 0.2),
      band(-half, 0.08, 0, t, p.darker),
      band(0.92, 1 + half, 0, t, p.darker),
      band(0.08, 0.92, 0, t * 1.35, shade(wood, -0.35)),
      band(0.11, 0.89, 0, t * 1.05, shade(wood, 0.12)),
      band(0.28, 0.32, 0, t * 1.35, iron),
      band(0.68, 0.72, 0, t * 1.35, iron),
      // Ручка со стороны, противоположной петлям.
      horizontal
        ? { kind: "circle", cx: 0.84, cy: 0, r: 0.028, fill: shade(wood, 0.3) }
        : { kind: "circle", cx: 0, cy: 0.84, r: 0.028, fill: shade(wood, 0.3) },
    ];
  }

  // Открытая дверь: проём свободен, полотно отведено вдоль стены внутрь.
  return [
    band(-half, 0.08, 0, t, p.darker),
    band(0.92, 1 + half, 0, t, p.darker),
    horizontal
      ? { kind: "rect", x: 0.08, y: -0.02, w: 0.12, h: 0.6, fill: wood }
      : { kind: "rect", x: -0.02, y: 0.08, w: 0.6, h: 0.12, fill: wood },
    horizontal
      ? { kind: "rect", x: 0.08, y: 0.12, w: 0.12, h: 0.06, fill: iron }
      : { kind: "rect", x: 0.12, y: 0.08, w: 0.06, h: 0.12, fill: iron },
  ];
}

/** Рисунок для образца кисти: клетка без соседей, сама по себе. */
export function swatchArt(type: Terrain): CellArt {
  return tileArt(type, 3, 5, () => type);
}
