/**
 * Наборы снаряжения: «походный» и «боевой» в одно нажатие.
 *
 * Состояния предметов уже есть — надет, в руках, в сумке, — но переключать их
 * перед каждым боем приходилось по одному. Здесь текущая раскладка целиком
 * запоминается в набор, а потом возвращается одной кнопкой.
 *
 * Набор хранит только состояния предметов: что убрано в сумку, что надето, что
 * в руках. Ни количество, ни сами предметы он не трогает, поэтому применение
 * набора ничего не теряет.
 */

import { itemStateOf } from "@/lib/inventory-bulk";
import type { InventoryItem } from "@/lib/models";
import type { ItemState } from "@/lib/bulk";
import { touch } from "@/lib/sync-client";

export type GearSetKey = "travel" | "battle";

export const GEAR_SET_KEYS: GearSetKey[] = ["travel", "battle"];

export const GEAR_SET_LABEL: Record<GearSetKey, string> = {
  travel: "Походный",
  battle: "Боевой",
};

export const GEAR_SET_HINT: Record<GearSetKey, string> = {
  travel: "Оружие убрано, руки свободны",
  battle: "Оружие в руках, готовы к бою",
};

export interface GearSet {
  /** id предмета → его состояние в этом наборе. */
  states: Record<string, ItemState>;
  savedAt: string;
}

export type GearSetsState = Partial<Record<GearSetKey, GearSet>>;

export const GEAR_SETS_KEY = "rnr-gear";

export function emptyGearSets(): GearSetsState {
  return {};
}

/** Снимок текущей раскладки: что во что убрано прямо сейчас. */
export function captureSet(items: InventoryItem[], now: string): GearSet {
  const states: Record<string, ItemState> = {};
  for (const item of items) states[item.id] = itemStateOf(item);
  return { states, savedAt: now };
}

export interface GearChange {
  item: InventoryItem;
  state: ItemState;
}

/**
 * Что придётся поменять, чтобы вернуть набор. Предметы, купленные после
 * сохранения, в наборе не значатся — их не трогаем.
 */
export function planChanges(
  items: InventoryItem[],
  set: GearSet | undefined,
): GearChange[] {
  if (!set) return [];
  const out: GearChange[] = [];
  for (const item of items) {
    const wanted = set.states[item.id];
    if (!wanted) continue;
    if (itemStateOf(item) === wanted) continue;
    out.push({ item, state: wanted });
  }
  return out;
}

/** Сколько предметов набора уже нет в инвентаре — их пропустим. */
export function missingCount(
  items: InventoryItem[],
  set: GearSet | undefined,
): number {
  if (!set) return 0;
  const have = new Set(items.map((i) => i.id));
  return Object.keys(set.states).filter((id) => !have.has(id)).length;
}

/** Короткая сводка набора для кнопки: «в руках 2, надето 5». */
export function describeSet(set: GearSet | undefined): string {
  if (!set) return "не сохранён";
  const values = Object.values(set.states);
  const held = values.filter((s) => s === "HELD").length;
  const worn = values.filter((s) => s === "WORN").length;
  return `в руках ${held}, надето ${worn}`;
}

export function saveSet(
  state: GearSetsState,
  key: GearSetKey,
  set: GearSet,
): GearSetsState {
  return { ...state, [key]: set };
}

export function normalizeGearSets(raw: unknown): GearSetsState {
  if (!raw || typeof raw !== "object") return {};
  const out: GearSetsState = {};
  for (const key of GEAR_SET_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (!value || typeof value !== "object") continue;
    const set = value as Partial<GearSet>;
    if (!set.states || typeof set.states !== "object") continue;
    const states: Record<string, ItemState> = {};
    for (const [id, s] of Object.entries(set.states)) {
      if (s === "WORN" || s === "HELD" || s === "STOWED") states[id] = s;
    }
    if (Object.keys(states).length === 0) continue;
    out[key] = {
      states,
      savedAt: typeof set.savedAt === "string" ? set.savedAt : "",
    };
  }
  return out;
}

/* --- Подписка для useSyncExternalStore --- */

const listeners = new Set<() => void>();

let snapshotRaw: string | null = null;
let snapshotValue: GearSetsState = emptyGearSets();

const SERVER_SNAPSHOT: GearSetsState = emptyGearSets();

export function getGearSetsSnapshot(): GearSetsState {
  try {
    const raw = window.localStorage.getItem(GEAR_SETS_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw ? normalizeGearSets(JSON.parse(raw)) : emptyGearSets();
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getGearSetsServerSnapshot(): GearSetsState {
  return SERVER_SNAPSHOT;
}

export function subscribeGearSets(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === GEAR_SETS_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveGearSets(state: GearSetsState): void {
  // Отметка для синхронизации: состояние менялось на этом устройстве.
  touch("rnr-gear");
  try {
    window.localStorage.setItem(GEAR_SETS_KEY, JSON.stringify(state));
  } catch {
    //
  }
  for (const listener of listeners) listener();
}

export function loadGearSets(): GearSetsState {
  try {
    const raw = window.localStorage.getItem(GEAR_SETS_KEY);
    return raw ? normalizeGearSets(JSON.parse(raw)) : emptyGearSets();
  } catch {
    return emptyGearSets();
  }
}
