/**
 * Открыта ли боковая полоса навигации.
 *
 * Раньше она стояла всегда и занимала от 92 до 232 точек. На обычных экранах
 * это правильно — так виден весь набор разделов. А на боевом экране главное
 * не навигация, а карта, и полоса отъедала у неё треть ширины.
 *
 * Поэтому предпочтений два: одно для боя, другое для всего остального. Так
 * закрытая в бою полоса не исчезает на листе персонажа, а открытая на листе не
 * лезет обратно в бой. По умолчанию в бою закрыта, везде — открыта.
 */

export const RAIL_KEY = "rnr-rail";

export interface RailPrefs {
  /** Обычные экраны. */
  normal: boolean;
  /** Боевые экраны. */
  battle: boolean;
}

export const DEFAULT_RAIL: RailPrefs = { normal: true, battle: false };

/** Экраны, где главное — карта, а не навигация. */
const BATTLE_ROUTES = ["/combat", "/encounter/run", "/table"];

export function isBattleRoute(pathname: string): boolean {
  return BATTLE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

export function normalizeRail(raw: unknown): RailPrefs {
  if (!raw || typeof raw !== "object") return DEFAULT_RAIL;
  const value = raw as Partial<RailPrefs>;
  return {
    normal:
      typeof value.normal === "boolean" ? value.normal : DEFAULT_RAIL.normal,
    battle:
      typeof value.battle === "boolean" ? value.battle : DEFAULT_RAIL.battle,
  };
}

export function railOpen(prefs: RailPrefs, battle: boolean): boolean {
  return battle ? prefs.battle : prefs.normal;
}

export function withRailOpen(
  prefs: RailPrefs,
  battle: boolean,
  open: boolean
): RailPrefs {
  return battle ? { ...prefs, battle: open } : { ...prefs, normal: open };
}

/* --- Подписка для useSyncExternalStore --- */

const listeners = new Set<() => void>();
let snapshotRaw: string | null = null;
let snapshotValue: RailPrefs = DEFAULT_RAIL;
const SERVER_SNAPSHOT: RailPrefs = DEFAULT_RAIL;

export function getRailSnapshot(): RailPrefs {
  try {
    const raw = window.localStorage.getItem(RAIL_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw ? normalizeRail(JSON.parse(raw)) : DEFAULT_RAIL;
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getRailServerSnapshot(): RailPrefs {
  return SERVER_SNAPSHOT;
}

export function subscribeRail(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === RAIL_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveRail(prefs: RailPrefs): void {
  try {
    window.localStorage.setItem(RAIL_KEY, JSON.stringify(prefs));
  } catch {
    //
  }
  for (const listener of listeners) listener();
}
