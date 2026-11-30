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
 * расхождение. Клиент сохраняет обе версии, объединяет независимые поля по
 * общей версии и просит выбрать сторону для несовместимых правок.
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

  // Legacy preference retained for callers of this pure helper. sync-client
  // does not use timestamps to overwrite competing edits: see sync-merge.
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
  /** Account and canonical server namespace; legacy unscoped bases are untrusted. */
  scope?: string;
  /** Local representation after image references have been expanded. */
  localValue?: string;
  /** Compact local snapshot fingerprint; images must not be duplicated here. */
  localHash?: string;
}

export function parseMarker(raw: string | null): SyncMarker {
  if (!raw) return { version: 0, value: null };
  try {
    const data = JSON.parse(raw) as Partial<SyncMarker>;
    return {
      version: typeof data.version === "number" ? data.version : 0,
      value: typeof data.value === "string" ? data.value : null,
      ...(typeof data.scope === "string" ? { scope: data.scope } : {}),
      ...(typeof data.localValue === "string" ? { localValue: data.localValue } : {}),
      ...(typeof data.localHash === "string" ? { localHash: data.localHash } : {}),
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
  "rnr-maps",
  "rnr-battles",
  "rnr-combat",
  "rnr-conditions",
  "rnr-area",
  "rnr-gear",
  "rnr-world-art",
  // Записи базы. Ключ не свой, а имя местной таблицы: обмену нечего
  // перекладывать — он берёт её как есть. На сервере за этими ключами стоят
  // настоящие записи, см. lib/db-projection.ts.
  "pfc-db:characters",
  "pfc-db:inventory",
  "pfc-db:notes",
  "pfc-db:character_history",
  "pfc-db:equipment",
] as const;

export type SyncKey = (typeof SYNC_KEYS)[number];

export const SYNC_LABELS: Record<string, string> = {
  "rnr-gm": "кампании мастера",
  "rnr-maps": "карты",
  "rnr-battles": "журнал боёв",
  "rnr-combat": "бои игрока",
  "rnr-conditions": "состояния",
  "rnr-area": "область заклинания",
  "rnr-gear": "наборы снаряжения",
  "rnr-world-art": "лица в справочнике",
  "pfc-db:characters": "персонажи",
  "pfc-db:inventory": "инвентарь",
  "pfc-db:notes": "заметки",
  "pfc-db:character_history": "история персонажа",
  "pfc-db:equipment": "экипировка",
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

/* ------------------------------------------------------------------ */
/* Особые правила для отдельных состояний                              */
/* ------------------------------------------------------------------ */

/**
 * Своя картинка карты и аватарки фишек лежат прямо в состоянии как data:URL.
 * Одна аватарка — до шестидесяти килобайт, подложка ещё больше; несколько карт
 * с картинками не пролезут в документ ни при каком разумном пределе, а хранить
 * их на сервере пока негде.
 *
 * Поэтому на сервер уезжает карта без картинок: сама местность, стены,
 * предметы, этажи и фишки. Картинки остаются на том устройстве, где их
 * добавили, и при обратном обмене восстанавливаются оттуда же.
 */
function stripImages(value: string): string {
  try {
    const data = JSON.parse(value) as {
      maps?: {
        background?: { url?: string } | null;
        tokens?: { avatar?: string | null }[];
      }[];
    };
    if (!Array.isArray(data.maps)) return value;
    for (const map of data.maps) {
      if (map.background?.url?.startsWith("data:")) map.background = null;
      for (const token of map.tokens ?? []) {
        if (token.avatar?.startsWith("data:")) token.avatar = null;
      }
    }
    return JSON.stringify(data);
  } catch {
    return value;
  }
}

/**
 * Возврат картинок из местной копии: пришедшая с сервера карта их не несёт,
 * а на этом устройстве они, возможно, есть. Сопоставляем по именам карт
 * и фишек — они не меняются.
 */
function restoreImages(remote: string, local: string | null, base: string | null = null): string {
  if (!local) return remote;
  try {
    type Token = { id?: string; avatar?: string | null };
    type Map = { id?: string; background?: unknown; tokens?: Token[] };
    const next = JSON.parse(remote) as { maps?: Map[] };
    const previous = JSON.parse(local) as { maps?: Map[] };
    const baseline = base ? JSON.parse(base) as { maps?: Map[] } : {};
    if (!Array.isArray(next.maps) || !Array.isArray(previous.maps)) return remote;

    const byId = new Map(previous.maps.map((m) => [m.id, m]));
    const baseById = new Map((baseline.maps ?? []).map((m) => [m.id, m]));
    for (const map of next.maps) {
      const old = byId.get(map.id);
      const was = baseById.get(map.id);
      if (!old) continue;
      // Only restore legacy local-only images. If the shared baseline had
      // an image and the remote no longer does, it was deliberately deleted.
      if (!map.background && old.background && !was?.background) map.background = old.background;
      const avatars = new Map(
        (old.tokens ?? []).map((t) => [t.id, t.avatar] as const),
      );
      const baseAvatars = new Map((was?.tokens ?? []).map((t) => [t.id, t.avatar]));
      for (const token of map.tokens ?? []) {
        if (!token.avatar && avatars.get(token.id) && !baseAvatars.get(token.id)) {
          token.avatar = avatars.get(token.id) ?? null;
        }
      }
    }
    return JSON.stringify(next);
  } catch {
    return remote;
  }
}


/* ------------------------------------------------------------------ */
/* Слияние по записям                                                  */
/* ------------------------------------------------------------------ */

/**
 * У записей базы (персонажи, заметки, инвентарь) состояние — не единый кусок,
 * а набор независимых вещей. Терять их целиком при расхождении незачем: если
 * на телефоне правили одного персонажа, а на компьютере другого, верный ответ
 * — оба, а не «победил свежий».
 *
 * Поэтому здесь настоящее слияние на три стороны: своё, чужое и общее прошлое
 * (последнее синхронизированное значение). Прошлое и отличает удаление от
 * добавления: запись пропала у одной стороны — если она была в прошлом, её
 * стёрли и надо стереть у всех; если не была — её только что завели на другой
 * стороне, и надо взять.
 */
export function mergeRows(
  remote: string,
  local: string | null,
  base: string | null,
): string {
  const parse = (value: string | null): Record<string, Row> => {
    if (!value) return {};
    try {
      const data = JSON.parse(value) as unknown;
      if (!data || typeof data !== "object" || Array.isArray(data)) return {};
      const out: Record<string, Row> = {};
      for (const [id, row] of Object.entries(data as Record<string, unknown>)) {
        if (row && typeof row === "object" && !Array.isArray(row)) {
          out[id] = row as Row;
        }
      }
      return out;
    } catch {
      return {};
    }
  };

  const theirs = parse(remote);
  const ours = parse(local);
  const was = parse(base);

  const result: Record<string, Row> = {};
  for (const id of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
    const our = ours[id];
    const their = theirs[id];
    const existed = id in was;

    if (our && !their) {
      // Пропала у них: стёрли — если была в прошлом; иначе мы её только завели.
      if (!existed) result[id] = our;
      continue;
    }
    if (their && !our) {
      if (!existed) result[id] = their;
      continue;
    }
    if (!our || !their) continue;

    // Timestamps only decide competing edits. An unchanged side must not win
    // against the changed side merely because its clock was ahead.
    const before = was[id];
    if (before) {
      const beforeJson = JSON.stringify(before);
      if (JSON.stringify(our) === beforeJson) {
        result[id] = their;
        continue;
      }
      if (JSON.stringify(their) === beforeJson) {
        result[id] = our;
        continue;
      }
    }

    const ourTime = Date.parse(String(our.updatedAt ?? "")) || 0;
    const theirTime = Date.parse(String(their.updatedAt ?? "")) || 0;
    result[id] = ourTime > theirTime ? our : their;
  }
  return JSON.stringify(result);
}

type Row = Record<string, unknown> & { updatedAt?: unknown };

/** Что делать со значением перед отправкой и после получения. */
export interface KeyPolicy {
  /** Значение для отправки на сервер. */
  prepare(value: string): string;
  /** Значение для записи в местное хранилище при получении. */
  merge(remote: string, local: string | null, base?: string | null): string;
  /**
   * Состояние — набор независимых записей, и при расхождении его надо сливать,
   * а не выбирать сторону. Обмен по этому признаку меняет поведение: сливает
   * и отправляет слитое, вместо того чтобы объявлять победителя.
   */
  mergesItems?: boolean;
}

const DEFAULT_POLICY: KeyPolicy = {
  prepare: (value) => value,
  merge: (remote) => remote,
};

const POLICIES: Record<string, KeyPolicy> = {
  "rnr-maps": { prepare: stripImages, merge: restoreImages },
};

/** Записи базы: сливаются по вещам, а не выбирают победителя целиком. */
const ROWS_POLICY: KeyPolicy = {
  prepare: (value) => value,
  merge: (remote, local, base) => mergeRows(remote, local, base ?? null),
  mergesItems: true,
};

export function policyFor(key: string): KeyPolicy {
  if (key.startsWith("pfc-db:")) return ROWS_POLICY;
  return POLICIES[key] ?? DEFAULT_POLICY;
}
