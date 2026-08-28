/**
 * Перенос рисунка клеток на холст.
 *
 * Фигуры описаны в lib/map-art.ts в долях клетки. Здесь они превращаются
 * в вызовы canvas — и на экране, и в выгрузке PNG используется этот же код.
 * Раздатка игрокам поэтому совпадает с картой мастера пиксель в пиксель:
 * разъехаться им попросту негде.
 *
 * Контекст описан своим узким интерфейсом, а не типом браузера. Так рисование
 * проверяется тестами без настоящего холста: подставляется запоминающая
 * заглушка, и видно, что и в каком порядке нарисовалось.
 */

import { edgeWallArt, overlayArt, tileArt, type Shape } from "@/lib/map-art";
import { propArt } from "@/lib/map-props";
import {
  scatterFor,
  seedFrom,
  sliceFor,
  tileFor,
  tileTurns,
  type TileManifest,
} from "@/lib/map-tiles";
import {
  activeLevel,
  terrainAt,
  type BattleMap,
  type Terrain,
  type WallKind,
  type WallSide,
} from "@/lib/map-store";

/**
 * То немногое от canvas, что нужно для рисования фигур.
 *
 * Цвета описаны шире, чем нужно нам (браузер допускает ещё градиенты и
 * узоры), — только ради того, чтобы настоящий контекст браузера подходил
 * сюда без приведения типов.
 */
export interface DrawContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  globalAlpha: number;
  lineCap: CanvasLineCap;
  fillRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rotation: number,
    start: number,
    end: number,
  ): void;
  fill(): void;
  stroke(): void;
  /** Нужно нарисованным тайлам: сама картинка и её поворот. */
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  drawImage(image: CanvasImageSource, ...args: number[]): void;
}

/**
 * Откуда брать нарисованные тайлы. Картинки грузит вызывающая сторона: на
 * экране это браузер, в выгрузке PNG — заранее подготовленный набор. Если
 * картинки нет, рисование молча возвращается к фигурам из lib/map-art.
 */
export interface TileSource {
  manifest: TileManifest | null;
  image(path: string): CanvasImageSource | null;
}

/** Одна фигура на холсте. Координаты фигуры — доли клетки. */
export function paintShape(
  ctx: DrawContext,
  shape: Shape,
  ox: number,
  oy: number,
  cell: number,
): void {
  const px = (v: number, origin: number) => origin + v * cell;
  const previousAlpha = ctx.globalAlpha;
  if (shape.alpha !== undefined) ctx.globalAlpha = previousAlpha * shape.alpha;

  switch (shape.kind) {
    case "rect":
      ctx.fillStyle = shape.fill;
      ctx.fillRect(px(shape.x, ox), px(shape.y, oy), shape.w * cell, shape.h * cell);
      break;

    case "circle":
      ctx.fillStyle = shape.fill;
      ctx.beginPath();
      ctx.ellipse(px(shape.cx, ox), px(shape.cy, oy), shape.r * cell, shape.r * cell, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "ellipse":
      ctx.fillStyle = shape.fill;
      ctx.beginPath();
      ctx.ellipse(px(shape.cx, ox), px(shape.cy, oy), shape.rx * cell, shape.ry * cell, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "poly": {
      ctx.fillStyle = shape.fill;
      ctx.beginPath();
      for (let i = 0; i < shape.points.length; i += 2) {
        const x = px(shape.points[i], ox);
        const y = px(shape.points[i + 1], oy);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case "line":
      ctx.strokeStyle = shape.stroke;
      ctx.lineWidth = Math.max(0.5, shape.width * cell);
      ctx.lineCap = shape.round ? "round" : "butt";
      ctx.beginPath();
      ctx.moveTo(px(shape.x1, ox), px(shape.y1, oy));
      ctx.lineTo(px(shape.x2, ox), px(shape.y2, oy));
      ctx.stroke();
      break;
  }

  ctx.globalAlpha = previousAlpha;
}

/** Прямоугольник карты в клетках: рисуем только то, что видно на экране. */
export interface CellWindow {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

function windowOf(map: BattleMap, area?: CellWindow): CellWindow {
  return {
    fromX: Math.max(0, area?.fromX ?? 0),
    fromY: Math.max(0, area?.fromY ?? 0),
    toX: Math.min(map.cols, area?.toX ?? map.cols),
    toY: Math.min(map.rows, area?.toY ?? map.rows),
  };
}

/**
 * Местность целиком: сначала поверхности всех клеток, потом подробности.
 *
 * Два прохода, а не один, именно из-за свешивающихся крон и теней: если
 * рисовать клетку целиком за раз, следующая клетка затрёт крону соседа
 * своей травой, и полог обрубится по линейке.
 */
export function paintTerrain(
  ctx: DrawContext,
  map: BattleMap,
  cell: number,
  area?: CellWindow,
  tiles?: TileSource,
): void {
  const box = windowOf(map, area);
  // Карта выбирает себе набор картинок один раз: соседняя поляна на другой
  // карте будет из другой травы, а внутри одной карты трава одна.
  const seed = seedFrom(map.id);
  // Соседей берём и за пределами окна отрисовки: иначе на границе экрана
  // стены и берега рисовались бы иначе, чем в середине.
  const at = (x: number, y: number) => (dx: number, dy: number): Terrain | null => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= map.cols || ny >= map.rows) return null;
    return terrainAt(map, nx, ny);
  };

  const details: { shapes: Shape[]; ox: number; oy: number }[] = [];
  const plants: { x: number; y: number }[] = [];

  for (let y = box.fromY; y < box.toY; y += 1) {
    for (let x = box.fromX; x < box.toX; x += 1) {
      const type = terrainAt(map, x, y);
      const ox = x * cell;
      const oy = y * cell;

      const drawn = tiles ? paintTile(ctx, tiles, type, x, y, cell, seed) : false;

      if (drawn) {
        // Поверхность взяла картинка; коду остаются стыки, тени и кромки.
        const shapes = overlayArt(type, x, y, at(x, y));
        if (shapes.length) details.push({ shapes, ox, oy });
      } else {
        const art = tileArt(type, x, y, at(x, y));
        for (const shape of art.ground) paintShape(ctx, shape, ox, oy, cell);
        if (art.detail.length) details.push({ shapes: art.detail, ox, oy });
      }

      if (tiles && scatterFor(tiles.manifest, type, x, y).length) {
        plants.push({ x, y });
      }
    }
  }

  for (const { shapes, ox, oy } of details) {
    for (const shape of shapes) paintShape(ctx, shape, ox, oy, cell);
  }

  // Растения после подробностей: их кроны свешиваются на соседние клетки.
  if (tiles) {
    for (const { x, y } of plants) {
      paintScatter(ctx, tiles, terrainAt(map, x, y), x, y, cell);
    }
  }

  // Стены на границах клеток — поверх местности, но под предметами: бочка
  // у стены должна стоять перед ней, а не за.
  const level = activeLevel(map);

  for (const [key, kind] of Object.entries(level.walls)) {
    const [xs, ys, side] = key.split(",");
    const x = Number(xs);
    const y = Number(ys);
    if (x < box.fromX - 1 || x > box.toX || y < box.fromY - 1 || y > box.toY) continue;
    for (const shape of edgeWallArt(kind as WallKind, side as WallSide)) {
      paintShape(ctx, shape, x * cell, y * cell, cell);
    }
  }

  // Предметы самыми последними: они стоят на всём остальном.
  for (const prop of level.props) {
    if (prop.x < box.fromX || prop.x >= box.toX) continue;
    if (prop.y < box.fromY || prop.y >= box.toY) continue;
    for (const shape of propArt(prop.kind, prop.x, prop.y)) {
      paintShape(ctx, shape, prop.x * cell, prop.y * cell, cell);
    }
  }
}

/** Поверхность клетки нарисованной картинкой. Вернёт false, если её нет. */
function paintTile(
  ctx: DrawContext,
  tiles: TileSource,
  type: Terrain,
  x: number,
  y: number,
  cell: number,
  seed: number,
): boolean {
  const path = tileFor(tiles.manifest, type, x, y, seed);
  if (!path) return false;
  const image = tiles.image(path);
  if (!image) return false;

  const width = imageWidth(image);
  const height = imageHeight(image);
  if (!width || !height) return false;

  const slice = sliceFor(type, x, y);
  const turns = tileTurns(type, x, y);

  if (turns === 0) {
    ctx.drawImage(
      image,
      slice.sx * width,
      slice.sy * height,
      slice.sw * width,
      slice.sh * height,
      x * cell,
      y * cell,
      cell,
      cell,
    );
    return true;
  }

  // Половина клетки в обе стороны, чтобы поворот шёл вокруг её середины.
  ctx.save();
  ctx.translate(x * cell + cell / 2, y * cell + cell / 2);
  ctx.rotate((turns * Math.PI) / 2);
  ctx.drawImage(
    image,
    slice.sx * width,
    slice.sy * height,
    slice.sw * width,
    slice.sh * height,
    -cell / 2,
    -cell / 2,
    cell,
    cell,
  );
  ctx.restore();
  return true;
}

/** Деревья и кусты поверх земли, со своим поворотом и размером. */
function paintScatter(
  ctx: DrawContext,
  tiles: TileSource,
  type: Terrain,
  x: number,
  y: number,
  cell: number,
): void {
  for (const plant of scatterFor(tiles.manifest, type, x, y)) {
    const image = tiles.image(plant.path);
    if (!image) continue;
    const size = plant.size * cell;

    // Тень одна на все растения и с одной стороны: у картинок своя тень
    // вырезана как раз ради этого, иначе роща светилась бы вразнобой.
    paintShape(
      ctx,
      {
        kind: "ellipse",
        cx: plant.cx + plant.size * 0.16,
        cy: plant.cy + plant.size * 0.2,
        rx: plant.size * 0.42,
        ry: plant.size * 0.34,
        fill: "#000000",
        alpha: 0.22,
      },
      x * cell,
      y * cell,
      cell,
    );

    ctx.save();
    ctx.translate(x * cell + plant.cx * cell, y * cell + plant.cy * cell);
    ctx.rotate(plant.angle);
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

function imageWidth(image: CanvasImageSource): number {
  const value = (image as { width?: number | { baseVal: number } }).width;
  return typeof value === "number" ? value : (value?.baseVal ?? 0);
}

function imageHeight(image: CanvasImageSource): number {
  const value = (image as { height?: number | { baseVal: number } }).height;
  return typeof value === "number" ? value : (value?.baseVal ?? 0);
}

/** Образец кисти: одна клетка сама по себе, для панели выбора местности. */
export function paintSwatch(ctx: DrawContext, type: Terrain, size: number): void {
  const art = tileArt(type, 2, 3, () => type);
  for (const shape of art.ground) paintShape(ctx, shape, 0, 0, size);
  for (const shape of art.detail) paintShape(ctx, shape, 0, 0, size);
}
