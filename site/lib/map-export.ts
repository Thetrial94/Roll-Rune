/**
 * Карта картинкой: раздатка игрокам и снимок для себя.
 *
 * Карта уже рисуется на экране, но показать её игрокам можно было только
 * своим монитором. Здесь та же карта рисуется на canvas и уходит в PNG.
 *
 * Режима два. «Мастеру» — всё как в редакторе: туман полупрозрачный, под ним
 * видно и местность, и фишки. «Игрокам» — туман глухой, а фишки, полностью
 * накрытые им, в картинку не попадают вовсе: иначе раздатка выдала бы засаду.
 *
 * Рисование отделено от браузера: сюда передаётся контекст и уже загруженные
 * картинки, поэтому геометрию и порядок слоёв можно проверить тестами.
 */

import { tokenImageUrl } from "@/lib/token-art";
import { paintTerrain } from "@/lib/map-paint";
import { allTilePaths, type TileManifest } from "@/lib/map-tiles";
import {
  activeLevel,
  tokensOnLevel,
  tokenCells,
  tokenGlyph,
  isHidden,
  type BattleMap,
  type MapToken,
  type TokenKind,
} from "@/lib/map-store";

export type ExportMode = "gm" | "players";

export const EXPORT_MODE_LABEL: Record<ExportMode, string> = {
  gm: "Снимок для себя",
  players: "Раздатка игрокам",
};

/** Размер клетки в пикселях — как на экране редактора. */
export const EXPORT_CELL = 48;

/** Полоса с названием карты и масштабом внизу картинки. */
export const CAPTION_HEIGHT = 30;

/**
 * Цвета фишек по виду. На экране они берутся из темы через CSS-переменные, а
 * в картинке переменных нет — нужны настоящие цвета.
 */
export const EXPORT_KIND_FILL: Record<TokenKind, string> = {
  player: "#7a5230",
  ally: "#4d7a4f",
  foe: "#a33a2c",
  hazard: "#b45309",
  marker: "#6b6259",
};

export interface ExportOptions {
  mode: ExportMode;
  /** Множитель разрешения: 2 — картинка вдвое чётче. */
  scale?: number;
  /** Подпись с названием карты и масштабом клетки. */
  caption?: boolean;
}

export interface ExportSize {
  /** Пиксели итоговой картинки с учётом множителя. */
  width: number;
  height: number;
  /** Пиксели поля без множителя — в них и рисуем. */
  boardWidth: number;
  boardHeight: number;
  captionHeight: number;
  scale: number;
}

export function exportSize(map: BattleMap, options: ExportOptions): ExportSize {
  const scale = Math.min(4, Math.max(1, Math.round(options.scale ?? 2)));
  const captionHeight = options.caption === false ? 0 : CAPTION_HEIGHT;
  const boardWidth = map.cols * EXPORT_CELL;
  const boardHeight = map.rows * EXPORT_CELL;
  return {
    width: boardWidth * scale,
    height: (boardHeight + captionHeight) * scale,
    boardWidth,
    boardHeight,
    captionHeight,
    scale,
  };
}

/** Все клетки фишки: большая занимает 2×2, огромная 3×3. */
export function tokenFootprint(token: MapToken): { x: number; y: number }[] {
  const cells = tokenCells(token);
  const out: { x: number; y: number }[] = [];
  for (let dy = 0; dy < cells; dy += 1) {
    for (let dx = 0; dx < cells; dx += 1) {
      out.push({ x: token.x + dx, y: token.y + dy });
    }
  }
  return out;
}

/** Фишка целиком под туманом — игрокам её показывать нельзя. */
export function isTokenHidden(map: BattleMap, token: MapToken): boolean {
  if (!activeLevel(map).fog) return false;
  return tokenFootprint(token).every((c) => isHidden(map, c.x, c.y));
}

/** Кого рисуем: в раздатке скрытые туманом фишки выпадают. */
export function tokensForExport(
  map: BattleMap,
  mode: ExportMode,
): MapToken[] {
  // На карту попадают только фишки открытого этажа: второй этаж башни живёт
  // своей выгрузкой.
  const here = tokensOnLevel(map);
  if (mode === "gm") return here;
  return here.filter((t) => !isTokenHidden(map, t));
}

/** Прозрачность тумана: мастеру сквозь него видно, игрокам — нет. */
export function fogAlpha(mode: ExportMode): number {
  return mode === "players" ? 1 : 0.72;
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
  и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/**
 * Имя файла латиницей. Кириллица в имени загрузки теряется по дороге —
 * оболочка сохраняет такой файл под именем «download», — поэтому название
 * карты переводится в латиницу.
 */
export function exportFileName(map: BattleMap, mode: ExportMode): string {
  const base = (map.name || "карта")
    .toLowerCase()
    .split("")
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = mode === "players" ? "players" : "gm";
  return `${base || "map"}-${suffix}.png`;
}

export function captionText(map: BattleMap, mode: ExportMode): string {
  return `${map.name} · 1 клетка — ${map.cellFeet} фт · ${EXPORT_MODE_LABEL[mode].toLowerCase()}`;
}

/** Первая буква имени — то же, что и на экране. */
export function tokenInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

/**
 * Минимум от canvas, который нужен рисованию. Свой тип вместо
 * CanvasRenderingContext2D — чтобы в тестах подставлять запись вызовов.
 */
export interface DrawTarget {
  save(): void;
  restore(): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(
    x: number,
    y: number,
    r: number,
    start: number,
    end: number,
  ): void;
  rect?(x: number, y: number, w: number, h: number): void;
  /** Нужен рисунку местности: пятна травы, кроны, волны. */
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
  clip(): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  scale(x: number, y: number): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  drawImage(image: CanvasImageSource, ...args: number[]): void;
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  font: string;
  textAlign: string;
  globalAlpha: number;
  lineCap: CanvasLineCap;
}

/** Загруженные картинки по их адресу: подложка и аватарки фишек. */
export type ImageBank = Map<string, CanvasImageSource>;

/** Все адреса картинок карты — их надо загрузить до рисования. */
export function imageUrls(
  map: BattleMap,
  mode: ExportMode,
  tiles: TileManifest | null = null,
): string[] {
  const urls: string[] = [];
  if (map.background?.url) urls.push(map.background.url);
  for (const token of tokensForExport(map, mode)) {
    const url = tokenImageUrl(token);
    if (url) urls.push(url);
  }
  // Нарисованные тайлы грузятся вместе с остальным: без них выгрузка
  // нарисовала бы местность кодом и разошлась бы с тем, что на экране.
  urls.push(...allTilePaths(tiles));
  return [...new Set(urls)];
}

/**
 * Рисует карту слоями: местность, подложка, сетка, фишки, туман, подпись.
 * Порядок тот же, что на экране, поэтому картинка совпадает с редактором.
 */
export function drawMap(
  ctx: DrawTarget,
  map: BattleMap,
  options: ExportOptions,
  images: ImageBank = new Map(),
  tiles: TileManifest | null = null,
): ExportSize {
  const size = exportSize(map, options);
  const cell = EXPORT_CELL;

  ctx.save();
  ctx.scale(size.scale, size.scale);

  // 1. Местность: тот же рисунок, что и на экране мастера. Раздатка и карта
  // в редакторе поэтому совпадают — рисует их один и тот же код.
  paintTerrain(ctx, map, cell, undefined, {
    manifest: tiles,
    image: (path) => images.get(path) ?? null,
  });

  // 2. Подложка под сеткой.
  const background = map.background;
  const backgroundImage = background ? images.get(background.url) : undefined;
  if (background && backgroundImage) {
    ctx.save();
    ctx.globalAlpha = background.opacity;
    ctx.drawImage(
      backgroundImage,
      background.offsetX * cell,
      background.offsetY * cell,
      size.boardWidth * background.scale,
      size.boardHeight * background.scale,
    );
    ctx.restore();
  }

  // 3. Сетка: каждая пятая линия толще.
  for (let x = 0; x <= map.cols; x += 1) {
    ctx.strokeStyle = x % 5 === 0 ? "rgba(20,18,16,0.45)" : "rgba(20,18,16,0.2)";
    ctx.lineWidth = x % 5 === 0 ? 1.6 : 0.8;
    ctx.beginPath();
    ctx.moveTo(x * cell, 0);
    ctx.lineTo(x * cell, size.boardHeight);
    ctx.stroke();
  }
  for (let y = 0; y <= map.rows; y += 1) {
    ctx.strokeStyle = y % 5 === 0 ? "rgba(20,18,16,0.45)" : "rgba(20,18,16,0.2)";
    ctx.lineWidth = y % 5 === 0 ? 1.6 : 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y * cell);
    ctx.lineTo(size.boardWidth, y * cell);
    ctx.stroke();
  }

  // 5. Фишки.
  for (const token of tokensForExport(map, options.mode)) {
    const cells = tokenCells(token);
    const box = cells * cell;
    const cx = token.x * cell + box / 2;
    const cy = token.y * cell + box / 2;
    const r = box / 2 - 3;
    const color = token.color || EXPORT_KIND_FILL[token.kind];
    const portrait = tokenImageUrl(token);
    const avatar = portrait ? images.get(portrait) : undefined;

    if (avatar) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = token.dead ? 0.35 : 1;
      ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.globalAlpha = token.dead ? 0.35 : 0.9;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const glyph = tokenGlyph(token.icon);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = glyph
        ? `${Math.min(26, 18 * cells)}px serif`
        : `700 ${Math.min(20, 13 * cells)}px sans-serif`;
      ctx.fillText(glyph ?? tokenInitial(token.name), cx, cy + 6);
    }

    // Полоска хитов — та же, что на экране.
    if (typeof token.hp === "number" && typeof token.hpMax === "number") {
      const share = Math.min(1, Math.max(0, token.hp / Math.max(1, token.hpMax)));
      ctx.fillStyle = token.hp > token.hpMax / 2 ? "#4d9a5c" : "#c0492c";
      ctx.fillRect(
        token.x * cell + 3,
        token.y * cell + box - 7,
        (box - 6) * share,
        4,
      );
    }
  }

  // 6. Туман поверх всего.
  if (activeLevel(map).fog) {
    ctx.save();
    ctx.globalAlpha = fogAlpha(options.mode);
    ctx.fillStyle = "#141210";
    for (let y = 0; y < map.rows; y += 1) {
      for (let x = 0; x < map.cols; x += 1) {
        if (isHidden(map, x, y)) ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    ctx.restore();
  }

  // 7. Подпись: что за карта и сколько футов в клетке.
  if (size.captionHeight > 0) {
    ctx.fillStyle = "#241d16";
    ctx.fillRect(0, size.boardHeight, size.boardWidth, size.captionHeight);
    ctx.fillStyle = "#e8dcc8";
    ctx.textAlign = "center";
    ctx.font = "600 14px sans-serif";
    ctx.fillText(
      captionText(map, options.mode),
      size.boardWidth / 2,
      size.boardHeight + size.captionHeight / 2 + 5,
    );
  }

  ctx.restore();
  return size;
}
