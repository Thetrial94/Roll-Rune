/**
 * Область заклинания, поставленная мастером на поле.
 *
 * Ставится она на боевом экране, а на стол игрокам уезжает с экрана карт —
 * поэтому держать её в состоянии одного экрана нельзя. Живёт рядом с
 * состояниями и журналом боёв: в памяти устройства, переживает перезапуск и
 * уезжает в обмен, как и всё остальное состояние стола.
 */

import { touch } from "@/lib/sync-client";
import type { AreaShape } from "@/lib/spell-area";

export const BATTLE_AREA_KEY = "rnr-area";

export interface StoredArea {
  shape: AreaShape;
  feet: number;
  origin: { x: number; y: number };
  towards: { x: number; y: number };
}

const SHAPES: AreaShape[] = [
  "burst",
  "emanation",
  "cone",
  "line",
  "cylinder",
  "wall",
];

function point(raw: unknown): { x: number; y: number } | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as { x?: unknown; y?: unknown };
  if (typeof p.x !== "number" || typeof p.y !== "number") return null;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  return { x: p.x, y: p.y };
}

export function normalizeArea(raw: unknown): StoredArea | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Partial<StoredArea>;
  if (!a.shape || !SHAPES.includes(a.shape)) return null;
  if (typeof a.feet !== "number" || !(a.feet > 0)) return null;
  const origin = point(a.origin);
  const towards = point(a.towards);
  if (!origin || !towards) return null;
  return { shape: a.shape, feet: a.feet, origin, towards };
}

/* --- Подписка для useSyncExternalStore --- */

const listeners = new Set<() => void>();
let snapshotRaw: string | null = null;
let snapshotValue: StoredArea | null = null;

export function getAreaSnapshot(): StoredArea | null {
  try {
    const raw = window.localStorage.getItem(BATTLE_AREA_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw ? normalizeArea(JSON.parse(raw)) : null;
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getAreaServerSnapshot(): StoredArea | null {
  return null;
}

export function subscribeArea(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === BATTLE_AREA_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveArea(area: StoredArea | null): void {
  touch(BATTLE_AREA_KEY);
  try {
    if (area) {
      window.localStorage.setItem(BATTLE_AREA_KEY, JSON.stringify(area));
    } else {
      window.localStorage.removeItem(BATTLE_AREA_KEY);
    }
  } catch {
    //
  }
  for (const listener of listeners) listener();
}
