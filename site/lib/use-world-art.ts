"use client";

/**
 * Подписка на свой выбор лиц в справочнике.
 *
 * Карточек на экране много, и каждая читает выбор сама; useSyncExternalStore
 * держит их в согласии: сменил лицо на странице записи — карточка в списке
 * обновилась, не перезагружая страницу.
 */

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseChoices, WORLD_ART_KEY, worldArtAddress } from "@/lib/world-art-store";
import { worldArtKey } from "@/lib/world-art";
import { hasTokenArt, tokenArtUrl } from "@/lib/token-art";
import { sceneArtKey, sceneArtUrl } from "@/lib/scene-art";

function getSnapshot(): string {
  if (typeof window === "undefined") return "{}";
  try {
    return window.localStorage.getItem(WORLD_ART_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getServerSnapshot(): string {
  return "{}";
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export interface WorldArtView {
  /** Ключ набора для записи: свой выбор, иначе подбор по умолчанию. */
  key: (category: string, slug: string) => string | null;
  /** Адрес картинки или пустая строка, если лица нет. */
  url: (category: string, slug: string) => string;
  /** Выбрано ли лицо руками. */
  chosen: (category: string, slug: string) => boolean;
}

export function useWorldArt(): WorldArtView {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const choices = useMemo(() => parseChoices(raw), [raw]);

  const key = useCallback(
    (category: string, slug: string) => {
      const own = choices[worldArtAddress(category, slug)];
      // Свой выбор мог остаться от сборки, где такое лицо было: если картинки
      // нет, молча возвращаемся к подбору, а не показываем пустоту.
      if (own && hasTokenArt(own)) return own;
      return worldArtKey(category, slug);
    },
    [choices],
  );

  const url = useCallback(
    (category: string, slug: string) => {
      // У мест картинка — вид из своего набора, и выбирать её нечем: галерея
      // лиц для «Портового города» бессмысленна, поэтому свой выбор здесь не
      // спрашивается вовсе.
      const scene = sceneArtKey(category, slug);
      if (scene) return sceneArtUrl(scene);
      const found = key(category, slug);
      return found ? tokenArtUrl(found) : "";
    },
    [key],
  );

  const chosen = useCallback(
    (category: string, slug: string) => {
      const own = choices[worldArtAddress(category, slug)];
      return !!own && hasTokenArt(own);
    },
    [choices],
  );

  return { key, url, chosen };
}
