/**
 * Журнал боёв игрока для экрана `/combat`.
 *
 * Раньше боевой экран держал состояние только в памяти: закрыл вкладку или
 * свернул программу — очередь, хиты и журнал терялись. Здесь бои игрока
 * хранятся так же, как журнал боёв мастера: списком, с привязкой к персонажу
 * и пометкой «идёт / завершён», с возможностью вернуться к прошлому бою.
 */

import type { CombatLogEntry, CombatState } from "./combat-session";
import { touch } from "@/lib/sync-client";

export type PlayerCombatStatus = "active" | "finished";

export interface SavedCombat {
  id: string;
  /** Персонаж, за которого шёл бой. */
  characterId: string;
  title: string;
  state: CombatState;
  status: PlayerCombatStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerCombatsState {
  combats: SavedCombat[];
  /** Бой, открытый на экране сейчас. */
  currentId: string | null;
}

export const PLAYER_COMBAT_KEY = "rnr-combat";

/** Сколько боёв держим в журнале: старые завершённые вытесняются. */
export const MAX_SAVED_COMBATS = 10;

export function emptyPlayerCombats(): PlayerCombatsState {
  return { combats: [], currentId: null };
}

function nowIso(): string {
  return new Date().toISOString();
}

export function newCombatId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `combat-${Math.floor(Math.random() * 1e12).toString(36)}`;
}

/**
 * Держит журнал в пределах лимита: сначала вытесняются самые старые завершённые
 * бои, и только если их не осталось — самый старый идущий.
 */
export function trimCombats(combats: SavedCombat[]): SavedCombat[] {
  if (combats.length <= MAX_SAVED_COMBATS) return combats;
  const extra = combats.length - MAX_SAVED_COMBATS;
  const dropped = new Set<string>();

  const byAge = [...combats].sort((a, b) =>
    a.updatedAt.localeCompare(b.updatedAt),
  );
  for (const c of byAge) {
    if (dropped.size >= extra) break;
    if (c.status === "finished") dropped.add(c.id);
  }
  for (const c of byAge) {
    if (dropped.size >= extra) break;
    dropped.add(c.id);
  }
  return combats.filter((c) => !dropped.has(c.id));
}

/* ------------------------------------------------------------------ */
/* Операции                                                            */
/* ------------------------------------------------------------------ */

export function startCombat(
  state: PlayerCombatsState,
  input: { characterId: string; combat: CombatState; title?: string },
  options: { id?: string; now?: string } = {},
): PlayerCombatsState {
  const stamp = options.now ?? nowIso();
  const combat: SavedCombat = {
    id: options.id ?? newCombatId(),
    characterId: input.characterId,
    title: (input.title ?? "Бой").trim() || "Бой",
    state: input.combat,
    status: "active",
    createdAt: stamp,
    updatedAt: stamp,
  };
  return {
    combats: trimCombats([combat, ...state.combats]),
    currentId: combat.id,
  };
}

/** Сохраняет ход боя. Состояние без изменений журнал не трогает. */
export function updateCombat(
  state: PlayerCombatsState,
  id: string,
  combat: CombatState,
  now?: string,
): PlayerCombatsState {
  const existing = state.combats.find((c) => c.id === id);
  if (!existing || existing.state === combat) return state;
  return {
    ...state,
    combats: state.combats.map((c) =>
      c.id === id ? { ...c, state: combat, updatedAt: now ?? nowIso() } : c,
    ),
  };
}

export function renameCombat(
  state: PlayerCombatsState,
  id: string,
  title: string,
  now?: string,
): PlayerCombatsState {
  const trimmed = title.trim();
  if (!trimmed) return state;
  return {
    ...state,
    combats: state.combats.map((c) =>
      c.id === id ? { ...c, title: trimmed, updatedAt: now ?? nowIso() } : c,
    ),
  };
}

export function setCurrentCombat(
  state: PlayerCombatsState,
  id: string | null,
): PlayerCombatsState {
  if (id !== null && !state.combats.some((c) => c.id === id)) return state;
  return { ...state, currentId: id };
}

export function finishCombat(
  state: PlayerCombatsState,
  id: string,
  now?: string,
): PlayerCombatsState {
  const combats = state.combats.map((c) =>
    c.id === id
      ? { ...c, status: "finished" as const, updatedAt: now ?? nowIso() }
      : c,
  );
  // Завершённый бой перестаёт быть открытым.
  return {
    combats,
    currentId: state.currentId === id ? null : state.currentId,
  };
}

/** Возвращает завершённый бой в работу. */
export function resumeCombat(
  state: PlayerCombatsState,
  id: string,
  now?: string,
): PlayerCombatsState {
  if (!state.combats.some((c) => c.id === id)) return state;
  return {
    combats: state.combats.map((c) =>
      c.id === id
        ? { ...c, status: "active" as const, updatedAt: now ?? nowIso() }
        : c,
    ),
    currentId: id,
  };
}

export function removeCombat(
  state: PlayerCombatsState,
  id: string,
): PlayerCombatsState {
  return {
    combats: state.combats.filter((c) => c.id !== id),
    currentId: state.currentId === id ? null : state.currentId,
  };
}

export function getCurrentCombat(
  state: PlayerCombatsState,
): SavedCombat | null {
  if (!state.currentId) return null;
  return state.combats.find((c) => c.id === state.currentId) ?? null;
}

/** Идущие бои впереди завершённых, внутри — по времени последнего изменения. */
export function sortedCombats(state: PlayerCombatsState): SavedCombat[] {
  return [...state.combats].sort((a, b) => {
    if (a.status !== b.status) return a.status === "active" ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function combatsForCharacter(
  state: PlayerCombatsState,
  characterId: string,
): SavedCombat[] {
  return sortedCombats(state).filter((c) => c.characterId === characterId);
}

/** Идущий бой этого персонажа, к которому нужно вернуться при открытии экрана. */
export function activeCombatFor(
  state: PlayerCombatsState,
  characterId: string,
): SavedCombat | null {
  const current = getCurrentCombat(state);
  if (
    current &&
    current.characterId === characterId &&
    current.status === "active"
  ) {
    return current;
  }
  return (
    combatsForCharacter(state, characterId).find(
      (c) => c.status === "active",
    ) ?? null
  );
}

/** Короткая сводка для списка: раунд, хиты персонажа и число участников. */
export function combatSummary(combat: SavedCombat): {
  round: number;
  hp: number;
  hpMax: number;
  total: number;
} {
  const order = combat.state.order ?? [];
  const self = order.find((c) => c.isSelf) ?? order[0];
  return {
    round: combat.state.round ?? 1,
    hp: self?.hp ?? 0,
    hpMax: self?.hpMax ?? 0,
    total: order.length,
  };
}

/** Сколько записей держим в журнале боя — столько же, сколько боевой экран. */
export const MAX_COMBAT_LOG = 50;

/**
 * Запись броска с листа персонажа в журнал идущего боя.
 *
 * Броски с листа и удары с боевого экрана попадают в одну ленту: игрок видит
 * весь ход подряд, а не двумя разными списками. Если боя нет — состояние не
 * меняется, бросок остаётся только в панели бросков.
 *
 * Штраф за серию атак ведёт бой, поэтому удар с листа поднимает strikeCount
 * там же, где его считает боевой экран.
 */
export function logToActiveCombat(
  state: PlayerCombatsState,
  characterId: string,
  entry: CombatLogEntry,
  options: { strike?: boolean; now?: string } = {},
): PlayerCombatsState {
  const active = activeCombatFor(state, characterId);
  if (!active) return state;

  const combatState = active.state;
  const nextState: CombatState = {
    ...combatState,
    log: [entry, ...(combatState.log ?? [])].slice(0, MAX_COMBAT_LOG),
    strikeCount: options.strike
      ? (combatState.strikeCount ?? 0) + 1
      : (combatState.strikeCount ?? 0),
    revision: (combatState.revision ?? 0) + 1,
  };

  return {
    ...state,
    combats: state.combats.map((c) =>
      c.id === active.id
        ? { ...c, state: nextState, updatedAt: options.now ?? nowIso() }
        : c,
    ),
  };
}

/** Сколько ударов уже сделано в идущем бою — для штрафа за серию атак. */
export function strikeCountFor(
  state: PlayerCombatsState,
  characterId: string,
): number {
  return activeCombatFor(state, characterId)?.state.strikeCount ?? 0;
}

/* ------------------------------------------------------------------ */
/* Хранение                                                            */
/* ------------------------------------------------------------------ */

function isCombatLike(value: unknown): value is CombatState {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<CombatState>;
  return Array.isArray(s.order) && typeof s.round === "number";
}

export function normalizePlayerCombats(raw: unknown): PlayerCombatsState {
  const base = emptyPlayerCombats();
  if (!raw || typeof raw !== "object") return base;

  const input = raw as Partial<PlayerCombatsState>;
  if (!Array.isArray(input.combats)) return base;

  const combats: SavedCombat[] = input.combats
    .filter(
      (c): c is SavedCombat =>
        !!c && typeof c === "object" && !!c.id && isCombatLike(c.state),
    )
    .map((c) => ({
      id: String(c.id),
      characterId: typeof c.characterId === "string" ? c.characterId : "",
      title: typeof c.title === "string" && c.title ? c.title : "Бой",
      state: c.state,
      status: c.status === "finished" ? "finished" : "active",
      createdAt: typeof c.createdAt === "string" ? c.createdAt : nowIso(),
      updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : nowIso(),
    }));

  const currentId =
    typeof input.currentId === "string" &&
    combats.some((c) => c.id === input.currentId)
      ? input.currentId
      : null;

  return { combats, currentId };
}

/* ------------------------------------------------------------------ */
/* Подписка для useSyncExternalStore                                   */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();

// Кэш снимка: React требует ту же ссылку, пока данные не изменились.
let snapshotRaw: string | null = null;
let snapshotValue: PlayerCombatsState = emptyPlayerCombats();

const SERVER_SNAPSHOT: PlayerCombatsState = emptyPlayerCombats();

export function getPlayerCombatsSnapshot(): PlayerCombatsState {
  try {
    const raw = window.localStorage.getItem(PLAYER_COMBAT_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw
      ? normalizePlayerCombats(JSON.parse(raw))
      : emptyPlayerCombats();
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getPlayerCombatsServerSnapshot(): PlayerCombatsState {
  return SERVER_SNAPSHOT;
}

export function subscribePlayerCombats(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PLAYER_COMBAT_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function savePlayerCombats(state: PlayerCombatsState): void {
  // Отметка для синхронизации: состояние менялось на этом устройстве.
  touch("rnr-combat");
  try {
    window.localStorage.setItem(PLAYER_COMBAT_KEY, JSON.stringify(state));
  } catch {
    //
  }
  for (const listener of listeners) listener();
}

export function loadPlayerCombats(): PlayerCombatsState {
  try {
    const raw = window.localStorage.getItem(PLAYER_COMBAT_KEY);
    return raw ? normalizePlayerCombats(JSON.parse(raw)) : emptyPlayerCombats();
  } catch {
    return emptyPlayerCombats();
  }
}
