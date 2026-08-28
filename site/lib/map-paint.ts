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

import { tileArt, type Shape } from "@/lib/map-art";
import { terrainAt, type BattleMap, type Terrain } from "@/lib/map-store";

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
): void {
  const box = windowOf(map, area);
  // Соседей берём и за пределами окна отрисовки: иначе на границе экрана
  // стены и берега рисовались бы иначе, чем в середине.
  const at = (x: number, y: number) => (dx: number, dy: number): Terrain | null => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= map.cols || ny >= map.rows) return null;
    return terrainAt(map, nx, ny);
  };

  const details: { shapes: Shape[]; ox: number; oy: number }[] = [];

  for (let y = box.fromY; y < box.toY; y += 1) {
    for (let x = box.fromX; x < box.toX; x += 1) {
      const art = tileArt(terrainAt(map, x, y), x, y, at(x, y));
      const ox = x * cell;
      const oy = y * cell;
      for (const shape of art.ground) paintShape(ctx, shape, ox, oy, cell);
      if (art.detail.length) details.push({ shapes: art.detail, ox, oy });
    }
  }

  for (const { shapes, ox, oy } of details) {
    for (const shape of shapes) paintShape(ctx, shape, ox, oy, cell);
  }
}

/** Образец кисти: одна клетка сама по себе, для панели выбора местности. */
export function paintSwatch(ctx: DrawContext, type: Terrain, size: number): void {
  const art = tileArt(type, 2, 3, () => type);
  for (const shape of art.ground) paintShape(ctx, shape, 0, 0, size);
  for (const shape of art.detail) paintShape(ctx, shape, 0, 0, size);
}
