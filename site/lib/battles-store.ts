/**
 * Журнал боёв: несколько сохранённых столкновений, между которыми можно
 * переключаться и к которым можно вернуться позже.
 *
 * Раньше бой жил в единственном экземпляре под ключом `rnr-tracker` и любой
 * новый запуск затирал предыдущий. Здесь бои хранятся списком, с привязкой к
 * кампании и пометкой «идёт / завершён»; старый ключ читается один раз при
 * первом запуске и переносится в журнал.
 */

import type { TrackerState } from "./tracker";
import { touch } from "@/lib/sync-client";

export type BattleStatus = "active" | "finished";

export interface SavedBattle {
  id: string;
  /** Кампания, из которой запущен бой (null — запуск без активной кампании). */
  campaignId: string | null;
  title: string;
  state: TrackerState;
  /** Награда партии за бой, посчитанная при сборке столкновения. */
  xpAward: number;
  status: BattleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BattlesState {
  battles: SavedBattle[];
  /** Бой, открытый в трекере сейчас. */
  currentId: string | null;
}

export const BATTLES_KEY = "rnr-battles";
export const LEGACY_TRACKER_KEY = "rnr-tracker";

export function emptyBattlesState(): BattlesState {
  return { battles: [], currentId: null };
}

function nowIso(): string {
  return new Date().toISOString();
}

export function newBattleId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `battle-${Math.floor(Math.random() * 1e12).toString(36)}`;
}

/* ------------------------------------------------------------------ */
/* Операции                                                            */
/* ------------------------------------------------------------------ */

export function startBattle(
  state: BattlesState,
  input: {
    tracker: TrackerState;
    campaignId?: string | null;
    title?: string;
    xpAward?: number;
  },
  options: { id?: string; now?: string } = {}
): BattlesState {
  const stamp = options.now ?? nowIso();
  const battle: SavedBattle = {
    id: options.id ?? newBattleId(),
    campaignId: input.campaignId ?? null,
    title: (input.title ?? input.tracker.title ?? "Бой").trim() || "Бой",
    state: input.tracker,
    xpAward: Math.max(0, Math.round(input.xpAward ?? 0)),
    status: "active",
    createdAt: stamp,
    updatedAt: stamp,
  };
  return { battles: [battle, ...state.battles], currentId: battle.id };
}

/** Сохраняет ход боя: состояние трекера и время последнего изменения. */
export function updateBattleState(
  state: BattlesState,
  id: string,
  tracker: TrackerState,
  now?: string
): BattlesState {
  return {
    ...state,
    battles: state.battles.map((b) =>
      b.id === id
        ? {
            ...b,
            state: tracker,
            title: (tracker.title ?? b.title).trim() || b.title,
            updatedAt: now ?? nowIso(),
          }
        : b
    ),
  };
}

export function renameBattle(
  state: BattlesState,
  id: string,
  title: string,
  now?: string
): BattlesState {
  const trimmed = title.trim();
  if (!trimmed) return state;
  return {
    ...state,
    battles: state.battles.map((b) =>
      b.id === id
        ? {
            ...b,
            title: trimmed,
            state: { ...b.state, title: trimmed },
            updatedAt: now ?? nowIso(),
          }
        : b
    ),
  };
}

export function setCurrentBattle(
  state: BattlesState,
  id: string | null
): BattlesState {
  if (id !== null && !state.battles.some((b) => b.id === id)) return state;
  return { ...state, currentId: id };
}

export function setBattleStatus(
  state: BattlesState,
  id: string,
  status: BattleStatus,
  now?: string
): BattlesState {
  return {
    ...state,
    battles: state.battles.map((b) =>
      b.id === id ? { ...b, status, updatedAt: now ?? nowIso() } : b
    ),
  };
}

export function finishBattle(
  state: BattlesState,
  id: string,
  now?: string
): BattlesState {
  const next = setBattleStatus(state, id, "finished", now);
  // Завершённый бой перестаёт быть открытым, чтобы трекер не держал его.
  return next.currentId === id ? { ...next, currentId: null } : next;
}

export function removeBattle(state: BattlesState, id: string): BattlesState {
  const battles = state.battles.filter((b) => b.id !== id);
  return {
    battles,
    currentId: state.currentId === id ? null : state.currentId,
  };
}

export function getCurrentBattle(state: BattlesState): SavedBattle | null {
  if (!state.currentId) return null;
  return state.battles.find((b) => b.id === state.currentId) ?? null;
}

/** Идущие бои впереди завершённых, внутри — по времени последнего хода. */
export function sortedBattles(state: BattlesState): SavedBattle[] {
  return [...state.battles].sort((a, b) => {
    if (a.status !== b.status) return a.status === "active" ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function battlesForCampaign(
  state: BattlesState,
  campaignId: string | null
): SavedBattle[] {
  return sortedBattles(state).filter((b) => b.campaignId === campaignId);
}

/** Короткая сводка для списка: раунд и число живых участников. */
export function battleSummary(battle: SavedBattle): {
  round: number;
  alive: number;
  total: number;
} {
  const order = battle.state.order ?? [];
  return {
    round: battle.state.round ?? 1,
    alive: order.filter((c) => !c.dead).length,
    total: order.length,
  };
}

/* ------------------------------------------------------------------ */
/* Хранение                                                            */
/* ------------------------------------------------------------------ */

function isTrackerLike(value: unknown): value is TrackerState {
  if (!value || typeof value !== "object") return false;
  const t = value as Partial<TrackerState>;
  return Array.isArray(t.order) && typeof t.id === "string";
}

export function normalizeBattlesState(raw: unknown): BattlesState {
  const base = emptyBattlesState();
  if (!raw || typeof raw !== "object") return base;

  const input = raw as Partial<BattlesState>;
  if (!Array.isArray(input.battles)) return base;

  const battles: SavedBattle[] = input.battles
    .filter(
      (b): b is SavedBattle =>
        !!b && typeof b === "object" && !!b.id && isTrackerLike(b.state)
    )
    .map((b) => ({
      id: String(b.id),
      campaignId: typeof b.campaignId === "string" ? b.campaignId : null,
      title: typeof b.title === "string" && b.title ? b.title : "Бой",
      state: b.state,
      xpAward: Math.max(0, Math.round(Number(b.xpAward ?? 0)) || 0),
      status: b.status === "finished" ? "finished" : "active",
      createdAt: typeof b.createdAt === "string" ? b.createdAt : nowIso(),
      updatedAt: typeof b.updatedAt === "string" ? b.updatedAt : nowIso(),
    }));

  const currentId =
    typeof input.currentId === "string" &&
    battles.some((b) => b.id === input.currentId)
      ? input.currentId
      : null;

  return { battles, currentId };
}

/**
 * Переносит бой из старого одиночного хранилища в журнал. Вызывается один раз,
 * когда журнал пуст, а старый ключ ещё содержит бой.
 */
export function migrateLegacyTracker(
  state: BattlesState,
  legacy: unknown,
  options: { id?: string; now?: string } = {}
): BattlesState {
  if (state.battles.length > 0) return state;
  if (!isTrackerLike(legacy)) return state;
  if (legacy.order.length === 0) return state;

  return startBattle(
    state,
    { tracker: legacy, title: legacy.title },
    { id: options.id ?? "legacy-battle", now: options.now }
  );
}

/* ------------------------------------------------------------------ */
/* Подписка для useSyncExternalStore                                   */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();

// Кэш снимка: React требует, чтобы при неизменных данных возвращалась та же
// ссылка, иначе компонент будет перерисовываться бесконечно.
let snapshotRaw: string | null = null;
let snapshotValue: BattlesState = emptyBattlesState();

/** Стабильный снимок для сервера и пререндера статик-экспорта. */
const SERVER_SNAPSHOT: BattlesState = emptyBattlesState();

export function getBattlesSnapshot(): BattlesState {
  try {
    const raw = window.localStorage.getItem(BATTLES_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw
      ? normalizeBattlesState(JSON.parse(raw))
      : emptyBattlesState();
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getBattlesServerSnapshot(): BattlesState {
  return SERVER_SNAPSHOT;
}

/** Подписка на журнал: собственные записи и изменения из другого окна. */
export function subscribeBattles(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === BATTLES_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveBattles(state: BattlesState): void {
  // Отметка для синхронизации: состояние менялось на этом устройстве.
  touch("rnr-battles");
  try {
    window.localStorage.setItem(BATTLES_KEY, JSON.stringify(state));
  } catch {
    //
  }
  for (const listener of listeners) listener();
}

export function loadBattles(): BattlesState {
  try {
    const raw = window.localStorage.getItem(BATTLES_KEY);
    const parsed = raw ? normalizeBattlesState(JSON.parse(raw)) : emptyBattlesState();
    if (parsed.battles.length > 0) return parsed;

    // Первый запуск после обновления: подхватываем бой из старого ключа.
    const legacyRaw = window.localStorage.getItem(LEGACY_TRACKER_KEY);
    if (!legacyRaw) return parsed;
    const migrated = migrateLegacyTracker(parsed, JSON.parse(legacyRaw));
    if (migrated !== parsed) saveBattles(migrated);
    return migrated;
  } catch {
    return emptyBattlesState();
  }
}
