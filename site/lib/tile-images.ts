"use client";

/**
 * Загрузка нарисованных тайлов в браузере.
 *
 * Картинок три десятка, вместе они весят полмегабайта и лежат в public. Грузим
 * их разом при первом показе карты и держим в памяти: перерисовка поля идёт
 * при каждом мазке кистью, и дёргать сеть на каждой клетке нельзя.
 *
 * Пока картинки не пришли, карта рисуется фигурами из lib/map-art — то есть
 * выглядит целой с первого кадра, а не пустой. Когда пришли, подписчики
 * узнают об этом и перерисовывают поле.
 */

import { allTilePaths, type TileManifest } from "@/lib/map-tiles";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function assetUrl(path: string): string {
  return `${BASE}/${path}`;
}

let manifest: TileManifest | null = null;
let started = false;
const images = new Map<string, HTMLImageElement>();
const listeners = new Set<() => void>();
/** Меняется, когда добавились картинки: по нему React понимает, что пора перерисовать. */
let version = 0;

function notify(): void {
  version += 1;
  for (const listener of listeners) listener();
}

function loadImage(path: string): void {
  const image = new Image();
  image.decoding = "async";
  image.onload = () => {
    images.set(path, image);
    notify();
  };
  // Не пришла одна картинка — не беда: эта клетка нарисуется кодом.
  image.onerror = () => {};
  image.src = assetUrl(path);
}

async function start(): Promise<void> {
  if (started) return;
  started = true;
  try {
    const response = await fetch(assetUrl("tiles/tiles.json"), { cache: "force-cache" });
    if (!response.ok) return;
    manifest = (await response.json()) as TileManifest;
    notify();
    for (const path of allTilePaths(manifest)) loadImage(path);
  } catch {
    // Набора тайлов нет — приложение продолжает рисовать клетки кодом.
  }
}

export function subscribeTiles(listener: () => void): () => void {
  listeners.add(listener);
  void start();
  return () => listeners.delete(listener);
}

/** Версия набора: растёт по мере загрузки картинок. */
export function tilesVersion(): number {
  return version;
}

export function tilesServerVersion(): number {
  return 0;
}

export function tileManifest(): TileManifest | null {
  return manifest;
}

export function tileImage(path: string): CanvasImageSource | null {
  return images.get(path) ?? null;
}

/** Готовый источник для lib/map-paint. */
export function tileSource(): { manifest: TileManifest | null; image: (path: string) => CanvasImageSource | null } {
  return { manifest, image: tileImage };
}
