/**
 * Обмен состояниями с сервером на стороне устройства.
 *
 * Решения принимает `lib/sync-core.ts`, здесь — сеть и хранилище: забрать
 * документы, сравнить, записать, отправить своё. Всё устроено так, чтобы
 * отсутствие сети или сервера ничего не ломало: при любой ошибке приложение
 * продолжает работать с местным хранилищем.
 */

import {
  loadLink,
  apiUrl,
  authHeaders,
  adoptRefreshedToken,
  AuthExpiredError,
} from "@/lib/server-link";
import { recordOutcomes } from "@/lib/sync-status";
import {
  decide,
  parseMarker,
  serializeMarker,
  markerKey,
  conflictKey,
  tooLarge,
  policyFor,
  SYNC_KEYS,
  SYNC_LABELS,
  type SyncDocument,
  type LocalState,
} from "@/lib/sync-core";

export interface SyncOutcome {
  key: string;
  action: "none" | "push" | "pull" | "conflict";
  /** Чьё значение осталось главным при расхождении. */
  winner?: "local" | "remote";
  error?: string;
  /** Отказ по причине входа: токен просрочен, нужно войти заново. */
  authExpired?: boolean;
}

import {
  httpTransport,
  packImages,
  unpackImages,
  type BlobTransport,
} from "@/lib/blob-client";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    //
  }
}

function localState(key: string): LocalState {
  const marker = parseMarker(read(markerKey(key)));
  const stored = read(key);
  return {
    // Сравнивать с отправленным надо то, что и отправляли: у карт это копия
    // без картинок. Иначе каждая карта с подложкой выглядела бы изменённой
    // при каждом обмене, и мы гоняли бы её туда-обратно без нужды.
    value: stored === null ? null : policyFor(key).prepare(stored),
    knownVersion: marker.version,
    syncedValue: marker.value,
    updatedAt: read(`${markerKey(key)}:at`) ?? new Date().toISOString(),
  };
}

/** Событие о появлении местных правок: по нему заводится обмен без кнопки. */
export const DIRTY_EVENT = "rnr-sync-dirty";

/** Отметка времени местного изменения — ставится при каждой записи состояния. */
export function touch(key: string): void {
  write(`${markerKey(key)}:at`, new Date().toISOString());
  try {
    window.dispatchEvent(new CustomEvent(DIRTY_EVENT, { detail: key }));
  } catch {
    // Не браузер — обмену просто некому сообщить.
  }
}

async function fetchRemote(keys: readonly string[]): Promise<SyncDocument[]> {
  const link = loadLink();
  const res = await fetch(
    apiUrl(`/api/state?keys=${keys.join(",")}`, link),
    { headers: authHeaders(link) },
  );
  if (res.status === 401) throw new AuthExpiredError();
  if (!res.ok) throw new Error(`Сервер ответил ${res.status}`);
  adoptRefreshedToken(res);
  const data = (await res.json()) as { documents?: SyncDocument[] };
  return data.documents ?? [];
}

async function push(
  key: string,
  value: string,
  baseVersion: number,
): Promise<{ ok: boolean; version?: number; remote?: SyncDocument }> {
  const link = loadLink();
  const res = await fetch(apiUrl("/api/state", link), {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...authHeaders(link) },
    body: JSON.stringify({ key, value, baseVersion }),
  });
  if (res.status === 401) throw new AuthExpiredError();
  if (res.status === 409) {
    const data = (await res.json()) as { document?: SyncDocument };
    return { ok: false, remote: data.document };
  }
  if (!res.ok) throw new Error(`Сервер ответил ${res.status}`);
  adoptRefreshedToken(res);
  const data = (await res.json()) as { version: number };
  return { ok: true, version: data.version };
}


/** Ключ карт: только у них есть картинки, которые ездят отдельно. */
const MAPS_KEY = "rnr-maps";

function blobTransportFor(): BlobTransport {
  const link = loadLink();
  return httpTransport(link ? link.url : "", authHeaders(link));
}

/**
 * Что уходит на сервер. У карт картинки сперва уезжают отдельными записями, и
 * в состоянии остаются ссылки — так карта пролезает в документ обмена вместе с
 * подложкой, а не без неё.
 */
async function prepareOutgoing(key: string, value: string): Promise<string> {
  if (key !== MAPS_KEY) return policyFor(key).prepare(value);
  // Важно взять СЫРОЕ состояние из хранилища, а не то, что пришло сюда:
  // сравнением выше карты уже прошли через prepare, а он снимает картинки.
  // Упаковывать было бы нечего.
  const raw = read(key) ?? value;
  const packed = await packImages(raw, blobTransportFor());
  // Всё, что не уехало картинкой, снимается прежним правилом.
  return policyFor(key).prepare(packed);
}

/** Пришедшую карту разворачиваем обратно: ссылки становятся картинками. */
async function unpackIfMaps(key: string, doc: SyncDocument): Promise<void> {
  if (key !== MAPS_KEY) return;
  doc.value = await unpackImages(doc.value, blobTransportFor());
}

function adopt(key: string, doc: SyncDocument): void {
  // Пришедшее с сервера может быть неполным — у карт с него сняты картинки,
  // и их надо вернуть из местной копии. В отметке о синхронизации при этом
  // хранится ровно то, что лежит на сервере: иначе следующий проход решил бы,
  // что мы что-то поменяли, и погнал бы карты обратно на каждом обмене.
  // Прошлое — последнее синхронизированное значение: по нему слияние отличает
  // удаление от добавления.
  const base = parseMarker(read(markerKey(key))).value;
  write(key, policyFor(key).merge(doc.value, read(key), base));
  write(markerKey(key), serializeMarker({ version: doc.version, value: doc.value }));
  // Чужое значение приехало снаружи — местных правок с этого момента нет.
  write(`${markerKey(key)}:at`, doc.updatedAt);
  window.dispatchEvent(new StorageEvent("storage", { key }));
}

function remember(key: string, value: string, version: number): void {
  write(markerKey(key), serializeMarker({ version, value }));
}

/** Проигравшее в расхождении не выбрасываем: пусть лежит рядом. */
function keepLosing(key: string, value: string): void {
  write(conflictKey(key), value);
}

/**
 * Один проход синхронизации по всем известным состояниям. Возвращает, что
 * произошло с каждым, — интерфейс показывает это человеку.
 */
/**
 * Идущий обмен. Экран «Аккаунт и синхронизация» заводит обмен при открытии, а
 * фоновый сторож — по своим часам; сойдясь, они отправляли одно и то же по
 * второму разу, и версия документа росла на ровном месте. Теперь второй
 * вызов ждёт первого и получает его же итог.
 */
let running: Promise<SyncOutcome[]> | null = null;

export function syncOnce(
  keys: readonly string[] = SYNC_KEYS,
): Promise<SyncOutcome[]> {
  if (running) return running;
  running = syncNow(keys)
    .then((outcomes) => {
      recordOutcomes(outcomes);
      return outcomes;
    })
    .finally(() => {
      running = null;
    });
  return running;
}

async function syncNow(
  keys: readonly string[] = SYNC_KEYS,
): Promise<SyncOutcome[]> {
  const outcomes: SyncOutcome[] = [];
  let remotes: SyncDocument[] = [];
  try {
    remotes = await fetchRemote(keys);
  } catch (error) {
    return keys.map((key) => ({
      key,
      action: "none",
      error: error instanceof Error ? error.message : "нет связи",
      authExpired: error instanceof AuthExpiredError || undefined,
    }));
  }

  for (const key of keys) {
    const local = localState(key);
    const remote = remotes.find((d) => d.key === key) ?? null;
    const action = decide(local, remote);

    try {
      if (action.type === "none") {
        outcomes.push({ key, action: "none" });
        continue;
      }

      if (action.type === "pull" && remote) {
        await unpackIfMaps(key, remote);
        adopt(key, remote);
        outcomes.push({ key, action: "pull" });
        continue;
      }

      if (action.type === "push" && local.value !== null) {
        const outgoing = await prepareOutgoing(key, local.value);
        if (tooLarge(outgoing)) {
          outcomes.push({ key, action: "none", error: "состояние слишком велико" });
          continue;
        }
        const result = await push(key, outgoing, local.knownVersion);
        if (result.ok && result.version !== undefined) {
          remember(key, outgoing, result.version);
          outcomes.push({ key, action: "push" });
        } else if (result.remote) {
          // Пока отправляли, кто-то успел записать своё.
          keepLosing(key, local.value);
          await unpackIfMaps(key, result.remote);
          adopt(key, result.remote);
          outcomes.push({ key, action: "conflict", winner: "remote" });
        }
        continue;
      }

      if (action.type === "conflict" && remote && local.value !== null) {
        // Записи базы сливаются: правка одного персонажа на телефоне и
        // другого на компьютере — это не спор, это два разных дела.
        const policy = policyFor(key);
        if (policy.mergesItems) {
          const base = parseMarker(read(markerKey(key))).value;
          const merged = policy.merge(remote.value, local.value, base);
          write(key, merged);
          window.dispatchEvent(new StorageEvent("storage", { key }));
          const result = await push(key, merged, remote.version);
          if (result.ok && result.version !== undefined) {
            remember(key, merged, result.version);
            write(`${markerKey(key)}:at`, new Date().toISOString());
          }
          outcomes.push({ key, action: "conflict", winner: "local" });
          continue;
        }
        if (action.winner === "remote") {
          keepLosing(key, local.value);
          await unpackIfMaps(key, remote);
          adopt(key, remote);
          outcomes.push({ key, action: "conflict", winner: "remote" });
        } else {
          keepLosing(key, remote.value);
          const outgoing = await prepareOutgoing(key, local.value);
          const result = await push(key, outgoing, remote.version);
          if (result.ok && result.version !== undefined) {
            remember(key, outgoing, result.version);
          }
          outcomes.push({ key, action: "conflict", winner: "local" });
        }
      }
    } catch (error) {
      outcomes.push({
        key,
        action: "none",
        error: error instanceof Error ? error.message : "ошибка обмена",
        authExpired: error instanceof AuthExpiredError || undefined,
      });
    }
  }

  return outcomes;
}

/** Человеческая сводка прохода — для сообщения на экране. */
export function describeOutcomes(outcomes: SyncOutcome[]): string {
  const pulled = outcomes.filter((o) => o.action === "pull").length;
  const pushed = outcomes.filter((o) => o.action === "push").length;
  const conflicts = outcomes.filter((o) => o.action === "conflict");
  const failed = outcomes.filter((o) => o.error);

  if (outcomes.some((o) => o.authExpired)) {
    return "Сессия истекла: войдите заново, данные на устройстве целы";
  }
  if (failed.length === outcomes.length && outcomes.length > 0) {
    return "Нет связи с сервером: данные на устройстве, обмен повторится сам";
  }

  const parts: string[] = [];
  if (pulled) parts.push(`получено с сервера: ${pulled}`);
  if (pushed) parts.push(`отправлено: ${pushed}`);
  if (conflicts.length) {
    const names = conflicts
      .map((c) => SYNC_LABELS[c.key] ?? c.key)
      .join(", ");
    parts.push(`разошлось и решено по времени: ${names}`);
  }
  if (parts.length === 0) return "Всё уже совпадает";
  return parts.join("; ");
}
