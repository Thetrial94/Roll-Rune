/**
 * Браузерная часть экспорта карты: canvas, загрузка картинок и сохранение.
 *
 * Всё, что можно посчитать без браузера, лежит в `lib/map-export.ts` и покрыто
 * тестами. Здесь остаётся только то, что без окна не работает.
 */

import {
  drawMap,
  exportSize,
  exportFileName,
  imageUrls,
  type ExportOptions,
} from "@/lib/map-export";
import type { BattleMap } from "@/lib/map-store";
import { assetUrl, tileManifest } from "@/lib/tile-images";

/** Картинки карты лежат в data:URL, поэтому грузятся мгновенно и офлайн. */
async function loadImages(
  urls: string[],
): Promise<Map<string, CanvasImageSource>> {
  const bank = new Map<string, CanvasImageSource>();
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const image = new Image();
          image.onload = () => {
            bank.set(url, image);
            resolve();
          };
          // Битую картинку просто пропускаем: карта нарисуется без неё.
          image.onerror = () => resolve();
          // Тайлы лежат в public и адресуются путём, остальное — data:URL.
          image.src = url.startsWith("tiles/") ? assetUrl(url) : url;
        }),
    ),
  );
  return bank;
}

export async function renderMapToDataUrl(
  map: BattleMap,
  options: ExportOptions,
): Promise<string> {
  const size = exportSize(map, options);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas недоступен");

  const tiles = tileManifest();
  const images = await loadImages(imageUrls(map, options.mode, tiles));
  drawMap(ctx, map, options, images, tiles);

  return canvas.toDataURL("image/png");
}

/** Сохраняет картинку файлом. Возвращает имя файла — его показываем в тосте. */
export async function downloadMapPng(
  map: BattleMap,
  options: ExportOptions,
): Promise<string> {
  const dataUrl = await renderMapToDataUrl(map, options);
  const name = exportFileName(map, options.mode);

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();

  return name;
}
