"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { paintShape, paintSwatch, paintTerrain, type CellWindow } from "@/lib/map-paint";
import { propArt, type PropKind } from "@/lib/map-props";
import {
  subscribeTiles,
  tileSource,
  tilesServerVersion,
  tilesVersion,
} from "@/lib/tile-images";
import { activeLevel, terrainAt, type BattleMap, type Terrain } from "@/lib/map-store";

/**
 * Подложка карты: местность, нарисованная на холсте.
 *
 * Раньше каждая клетка была прямоугольником внутри SVG. На карте шестьдесят
 * на шестьдесят это три с половиной тысячи узлов, и это при том, что клетка
 * была одноцветной. Рисунок с травой и кладкой добавил бы к каждой клетке ещё
 * десяток фигур — браузер такого не прощает.
 *
 * Поэтому местность уехала на canvas, а в SVG остались сетка, фишки и туман:
 * их немного, и с ними удобно обращаться мышью. Рисует холст тот же код, что
 * и выгрузку в PNG, так что раздатка игрокам совпадает с экраном.
 */

/**
 * Больше этого числа точек по стороне не рисуем. Холст 6000×6000 — это сотня
 * мегабайт памяти; на большом приближении лучше слегка размыть картинку, чем
 * уронить вкладку.
 */
const MAX_SIDE = 3200;

interface Props {
  map: BattleMap;
  /** Сторона клетки в точках при масштабе 1. */
  cell: number;
  zoom: number;
  className?: string;
}

/** Клетки, которые изменились между двумя состояниями карты. */
function changedCells(previous: BattleMap | null, next: BattleMap): CellWindow | null {
  const before = activeLevel(previous ?? next);
  const after = activeLevel(next);
  if (
    !previous ||
    previous.id !== next.id ||
    previous.cols !== next.cols ||
    previous.rows !== next.rows ||
    // Смена этажа меняет всё разом.
    previous.level !== next.level ||
    before.baseTerrain !== after.baseTerrain ||
    // Стены и предметы живут не по клеткам, поэтому разбирать их изменения
    // по отдельности не стоит: их немного, полная перерисовка дешевле.
    before.walls !== after.walls ||
    before.props !== after.props
  ) {
    return null; // перерисовать всё
  }

  const keys = new Set([...Object.keys(before.terrain), ...Object.keys(after.terrain)]);
  let fromX = Infinity;
  let fromY = Infinity;
  let toX = -Infinity;
  let toY = -Infinity;

  for (const key of keys) {
    if (before.terrain[key] === after.terrain[key]) continue;
    const [xs, ys] = key.split(",");
    const x = Number(xs);
    const y = Number(ys);
    fromX = Math.min(fromX, x);
    fromY = Math.min(fromY, y);
    toX = Math.max(toX, x);
    toY = Math.max(toY, y);
  }

  if (fromX === Infinity) return { fromX: 0, fromY: 0, toX: 0, toY: 0 }; // ничего не менялось

  // Соседи влияют на рисунок клетки, а кроны свешиваются наружу — берём запас.
  return { fromX: fromX - 2, fromY: fromY - 2, toX: toX + 3, toY: toY + 3 };
}

export function MapTerrainCanvas({ map, cell, zoom, className }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawn = useRef<{ map: BattleMap; scale: number; tiles: number } | null>(null);

  // Пока нарисованные тайлы грузятся, карта уже видна — она нарисована кодом.
  // Каждая пришедшая картинка поднимает версию, и поле перерисовывается.
  const loaded = useSyncExternalStore(subscribeTiles, tilesVersion, tilesServerVersion);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const boardWidth = map.cols * cell;
    const boardHeight = map.rows * cell;
    const limit = Math.min(1, MAX_SIDE / Math.max(boardWidth, boardHeight));
    const scale = Math.min(zoom, Math.max(0.5, limit * 2));

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sameScale = drawn.current?.scale === scale;
    const sameTiles = drawn.current?.tiles === loaded;
    // На верхних этажах внизу просвечивает подложка предыдущего этажа, и
    // подрисовать её кусочком нельзя: перерисовываем целиком.
    const ghost = map.level > 0;
    const area =
      sameScale && sameTiles && !ghost
        ? changedCells(drawn.current?.map ?? null, map)
        : null;

    if (!sameScale || canvas.width !== Math.round(boardWidth * scale)) {
      canvas.width = Math.round(boardWidth * scale);
      canvas.height = Math.round(boardHeight * scale);
    }

    if (area && area.toX <= area.fromX) {
      drawn.current = { map, scale, tiles: loaded };
      return; // изменений нет
    }

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (area) {
      ctx.clearRect(
        area.fromX * cell,
        area.fromY * cell,
        (area.toX - area.fromX) * cell,
        (area.toY - area.fromY) * cell,
      );
    } else {
      ctx.clearRect(0, 0, boardWidth, boardHeight);
    }
    if (ghost) {
      // Этаж под ногами: бледно, только чтобы попадать лестницами и стенами
      // в те же места. Полноценно рисовать его незачем — он не игровой.
      ctx.globalAlpha = 0.28;
      paintTerrain(ctx, { ...map, level: map.level - 1 }, cell, undefined, tileSource());
      ctx.globalAlpha = 1;
      // Приглушаем подложку ещё и белёсой вуалью, иначе нижний этаж спорит
      // с верхним за внимание.
      ctx.fillStyle = "rgba(245, 240, 230, 0.45)";
      ctx.fillRect(0, 0, boardWidth, boardHeight);
    }

    paintTerrain(ctx, map, cell, area ?? undefined, tileSource());
    drawn.current = { map, scale, tiles: loaded };
  }, [map, cell, zoom, loaded]);

  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: map.cols * cell * zoom, height: map.rows * cell * zoom }}
      aria-label={`Местность карты «${map.name}», основа — ${terrainAt(map, 0, 0)}`}
    />
  );
}

/**
 * Образец кисти: клетка местности, нарисованная тем же кодом, что и карта.
 * Раньше в панели кистей был просто квадрат цвета, и «лес» от «травы»
 * отличался одним оттенком — выбирать приходилось по подписи.
 */
export function TerrainSwatch({
  type,
  size = 28,
  className,
}: {
  type: Terrain;
  size?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ratio = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
    canvas.width = Math.round(size * ratio);
    canvas.height = Math.round(size * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);
    paintSwatch(ctx, type, size);
  }, [type, size]);

  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}

/** Образец предмета для панели: тот же рисунок, что и на карте. */
export function PropSwatch({
  kind,
  size = 28,
  className,
}: {
  kind: PropKind;
  size?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ratio = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
    canvas.width = Math.round(size * ratio);
    canvas.height = Math.round(size * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);
    paintSwatch(ctx, "floor", size);
    for (const shape of propArt(kind, 1, 1)) paintShape(ctx, shape, 0, 0, size);
  }, [kind, size]);

  return <canvas ref={ref} className={className} style={{ width: size, height: size }} aria-hidden />;
}
