"use client";

/**
 * Свой выбор лиц для справочника мира.
 *
 * По умолчанию раса, класс и существо получают лицо из соответствия, которое
 * я подобрал в lib/world-art.ts. Это вкусовщина: гоблин-жрец в карточке
 * «Гоблины» ничем не лучше гоблина-плута. Поэтому выбор можно переназначить
 * прямо в приложении, и своё назначение всегда главнее моего.
 *
 * Хранится списком «адрес записи → ключ набора». Ключ — десяток байт, поэтому
 * выбор ездит между устройствами вместе с остальным (rnr-world-art в
 * SYNC_KEYS). Картинки при этом не двигаются: они и так лежат в каждой сборке.
 */

export const WORLD_ART_KEY = "rnr-world-art";

/** Адрес записи справочника: «races/humans», «bestiary/lich». */
export function worldArtAddress(category: string, slug: string): string {
  return `${category}/${slug}`;
}

export type WorldArtChoices = Record<string, string>;

export function parseChoices(raw: string | null): WorldArtChoices {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    const out: WorldArtChoices = {};
    for (const [address, key] of Object.entries(data as Record<string, unknown>)) {
      if (typeof key === "string" && key) out[address] = key;
    }
    return out;
  } catch {
    return {};
  }
}

export function readChoices(): WorldArtChoices {
  if (typeof window === "undefined") return {};
  try {
    return parseChoices(window.localStorage.getItem(WORLD_ART_KEY));
  } catch {
    return {};
  }
}

function writeChoices(next: WorldArtChoices): void {
  try {
    window.localStorage.setItem(WORLD_ART_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("storage"));
  } catch {
    /* приватный режим: выбор просто не запомнится */
  }
}

/** Назначить лицо записи. null возвращает запись к моему подбору. */
export function setWorldArt(
  category: string,
  slug: string,
  key: string | null,
): void {
  const address = worldArtAddress(category, slug);
  const next = { ...readChoices() };
  if (key) next[address] = key;
  else delete next[address];
  writeChoices(next);
}
