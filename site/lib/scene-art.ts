/**
 * Виды мест в справочнике.
 *
 * Портреты фишек (`lib/token-art.ts`) — квадраты 256 точек, из них приложение
 * вырезает круг: это лицо. Место лицом не бывает — карточка справочника ждёт
 * пейзаж, и рамка у неё 3:2. Поэтому набор отдельный: свой формат, свой размер
 * и свой скрипт подготовки.
 *
 * Ключ вида совпадает с адресом записи, так что сопоставлять руками нечего:
 * «port-city» в справочнике — `port-city.webp` в наборе.
 */

import { SCENE_ART_KEYS } from "@/lib/scene-art-list";

export { SCENE_ART_KEYS };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const KEYS = new Set(SCENE_ART_KEYS);

export function hasSceneArt(key: string | null | undefined): boolean {
  return !!key && KEYS.has(key);
}

/** Адрес файла вида. Пустая строка, если такого вида нет. */
export function sceneArtUrl(key: string | null | undefined): string {
  return hasSceneArt(key) ? `${BASE}/scenes/${key}.webp` : "";
}

/**
 * Разделы справочника, у которых картинка — вид, а не лицо.
 *
 * Пока такой один. Боги сюда не попадают намеренно: пантеон у нас архетипами
 * без имён, и рисовать божество значило бы придумывать его облик.
 */
export const SCENE_CATEGORIES = new Set(["locations"]);

/** Ключ вида для записи справочника. Null — вида нет, нужна заглушка. */
export function sceneArtKey(
  category: string,
  slug: string,
): string | null {
  if (!SCENE_CATEGORIES.has(category)) return null;
  return hasSceneArt(slug) ? slug : null;
}
