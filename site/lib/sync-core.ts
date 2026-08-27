/**
 * Синхронизация состояний между устройствами.
 *
 * Приложение остаётся офлайн-первым: данные живут в хранилище устройства и
 * работают без сети. Сервер — узел обмена. Каждое состояние (журнал мастера,
 * бои, карты, наборы снаряжения и прочее) синхронизируется целиком, как один
 * документ: они небольшие, а разбирать их по записям значило бы городить
 * отдельную схему на каждый экран.
 *
 * У документа на сервере есть версия. Клиент помнит, какую версию он видел в
 * последний раз, и по этому знанию решает, что делать: забрать чужое,
 * отправить своё или ничего не трогать. Если и там, и там менялось — это
 * расхождение, и мы его не прячем: побеждает свежее по времени, а проигравшее
 * складывается рядом, чтобы ничего не пропало.
 *
 * Здесь только решения — чистые функции без сети и хранилища, поэтому их можно
 * проверить тестами.
 */

export interface SyncDocument {
  key: string;
  /** Значение как строка: то же, что лежит в localStorage. */
  value: string;
  version: number;
  updatedAt: string;
}

export interface LocalState {
  /** Текущее значение на устройстве, или null, если состояния ещё нет. */
  value: string | null;
  /** Версия, с которой это значение было получено или отправлено. */
  knownVersion: number;
  /** Значение на момент последней синхронизации — по нему видно, менялось ли. */
  syncedValue: string | null;
  /** Когда местное значение менялось в последний раз. */
  updatedAt: string;
}

export type SyncAction =
  | { type: "none" }
  | { type: "push" }
  | { type: "pull" }
  | { type: "conflict"; winner: "local" | "remote" };

/** Местное значение изменилось после последней синхронизации. */
export function locallyChanged(local: LocalState): boolean {
  return local.value !== local.syncedValue;
}

/**
 * Что делать с документом. Сервер мог уйти вперёд, устройство могло
 * поменяться — здесь решается, чем это кончится.
 */
export function decide(
  local: LocalState,
  remote: SyncDocument | null,
): SyncAction {
  const changed = locallyChanged(local);

  // Сервер про этот документ ещё не знает.
  if (!remote) {
    return local.value !== null ? { type: "push" } : { type: "none" };
  }

  const remoteAhead = remote.version > local.knownVersion;

  if (!remoteAhead) {
    return changed ? { type: "push" } : { type: "none" };
  }

  if (!changed) {
    // Свои правки не потеряются: их просто нет.
    return local.value === remote.value ? { type: "none" } : { type: "pull" };
  }

  // Менялось с обеих сторон. Побеждает то, что новее по времени изменения.
  const localTime = Date.parse(local.updatedAt) || 0;
  const remoteTime = Date.parse(remote.updatedAt) || 0;
  return {
    type: "conflict",
    winner: localTime >= remoteTime ? "local" : "remote",
  };
}

/** Ключ, под которым хранится проигравшее в расхождении значение. */
export function conflictKey(key: string): string {
  return `rnr-conflict:${key}`;
}

/** Ключ, под которым помнится последняя синхронизированная версия. */
export function markerKey(key: string): string {
  return `rnr-sync:${key}`;
}

export interface SyncMarker {
  version: number;
  value: string | null;
}

export function parseMarker(raw: string | null): SyncMarker {
  if (!raw) return { version: 0, value: null };
  try {
    const data = JSON.parse(raw) as Partial<SyncMarker>;
    return {
      version: typeof data.version === "number" ? data.version : 0,
      value: typeof data.value === "string" ? data.value : null,
    };
  } catch {
    return { version: 0, value: null };
  }
}

export function serializeMarker(marker: SyncMarker): string {
  return JSON.stringify(marker);
}

/** Состояния, которые ходят на сервер. Ключи те же, что в localStorage. */
export const SYNC_KEYS = [
  "rnr-gm",
  "rnr-battles",
  "rnr-combat",
  "rnr-conditions",
  "rnr-gear",
] as const;

export type SyncKey = (typeof SYNC_KEYS)[number];

export const SYNC_LABELS: Record<string, string> = {
  "rnr-gm": "кампании мастера",
  "rnr-battles": "журнал боёв",
  "rnr-combat": "бои игрока",
  "rnr-conditions": "состояния",
  "rnr-gear": "наборы снаряжения",
};

/** Ключ известен и его можно синхронизировать. */
export function isSyncKey(key: string): key is SyncKey {
  return (SYNC_KEYS as readonly string[]).includes(key);
}

/**
 * Предел размера документа: крупные состояния (карты с картинками) пока не
 * синхронизируются — они уедут отдельно, когда картинки переедут в объектное
 * хранилище.
 */
export const MAX_DOCUMENT_BYTES = 256 * 1024;

export function tooLarge(value: string): boolean {
  return new TextEncoder().encode(value).length > MAX_DOCUMENT_BYTES;
}
