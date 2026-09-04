/**
 * Состояния активного персонажа во время игры.
 *
 * Это состояние партии, а не лист: «Напуган 2» держится пару раундов и не
 * должен править сохранённого персонажа. Поэтому оно живёт рядом с журналом
 * боёв — в localStorage по ключу персонажа — и переживает перезапуск.
 */

import { touch } from "@/lib/sync-client";

import {
  normalizeConditions,
  type ActiveCondition,
} from "@/lib/character-conditions";

export const CONDITIONS_KEY = "rnr-conditions";

/** id персонажа → его состояния. */
export type ConditionsState = Record<string, ActiveCondition[]>;

export function emptyConditions(): ConditionsState {
  return {};
}

export function normalizeConditionsState(raw: unknown): ConditionsState {
  if (!raw || typeof raw !== "object") return {};
  const out: ConditionsState = {};
  for (const [characterId, list] of Object.entries(
    raw as Record<string, unknown>
  )) {
    const conditions = normalizeConditions(list);
    if (conditions.length > 0) out[characterId] = conditions;
  }
  return out;
}

export function conditionsOf(
  state: ConditionsState,
  characterId: string | null
): ActiveCondition[] {
  if (!characterId) return [];
  return state[characterId] ?? [];
}

export function setConditions(
  state: ConditionsState,
  characterId: string,
  conditions: ActiveCondition[]
): ConditionsState {
  const next = { ...state };
  if (conditions.length === 0) delete next[characterId];
  else next[characterId] = conditions;
  return next;
}

/* --- Подписка для useSyncExternalStore --- */

const listeners = new Set<() => void>();

let snapshotRaw: string | null = null;
let snapshotValue: ConditionsState = emptyConditions();

const SERVER_SNAPSHOT: ConditionsState = emptyConditions();

export function getConditionsSnapshot(): ConditionsState {
  try {
    const raw = window.localStorage.getItem(CONDITIONS_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw
      ? normalizeConditionsState(JSON.parse(raw))
      : emptyConditions();
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getConditionsServerSnapshot(): ConditionsState {
  return SERVER_SNAPSHOT;
}

export function subscribeConditions(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CONDITIONS_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveConditions(state: ConditionsState): void {
  // Отметка для синхронизации: состояние менялось на этом устройстве.
  touch("rnr-conditions");
  try {
    window.localStorage.setItem(CONDITIONS_KEY, JSON.stringify(state));
  } catch {
    //
  }
  for (const listener of listeners) listener();
}

/**
 * Разовая чистка хранилища.
 *
 * «Умирает» и «Ранен» когда-то лежали и здесь, и на листе. Читаются они уже
 * отфильтрованными, но сырая запись остаётся в памяти устройства и уезжает в
 * синхронизацию — а старая версия приложения на другом устройстве прочитала
 * бы её как настоящее значение. Поэтому при первом же открытии панели
 * состояний запись переписывается очищенной.
 *
 * Возвращает `true`, если что-то поменялось.
 */
export function migrateConditions(): boolean {
  try {
    const raw = window.localStorage.getItem(CONDITIONS_KEY);
    if (!raw) return false;
    const cleaned = normalizeConditionsState(JSON.parse(raw));
    if (JSON.stringify(cleaned) === raw) return false;
    saveConditions(cleaned);
    return true;
  } catch {
    return false;
  }
}

export function loadConditions(): ConditionsState {
  try {
    const raw = window.localStorage.getItem(CONDITIONS_KEY);
    return raw ? normalizeConditionsState(JSON.parse(raw)) : emptyConditions();
  } catch {
    return emptyConditions();
  }
}
