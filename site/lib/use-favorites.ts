"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const STORAGE_KEY = "world-favorites";

function parseFavorites(raw: string): string[] {
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

function getSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function writeFavorites(keys: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
    window.dispatchEvent(new Event("storage"));
  } catch {}
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const favorites = useMemo(() => parseFavorites(raw), [raw]);

  const toggleFavorite = useCallback((key: string) => {
    const current = parseFavorites(getSnapshot());
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    writeFavorites(next);
  }, []);

  const isFavorite = useCallback(
    (key: string) => favorites.includes(key),
    [favorites]
  );

  return { favorites, toggleFavorite, isFavorite };
}
