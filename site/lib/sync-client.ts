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
  type ServerLink,
} from "@/lib/server-link";
import { recordOutcomes } from "@/lib/sync-status";
import {
  decide,
  parseMarker,
  serializeMarker,
  markerKey,
  tooLarge,
  policyFor,
  SYNC_KEYS,
  SYNC_LABELS,
  type SyncDocument,
  type SyncMarker,
  type LocalState,
} from "@/lib/sync-core";

export interface SyncOutcome {
  key: string;
  action: "none" | "push" | "pull" | "conflict";
  /** Чьё значение осталось главным при расхождении. */
  winner?: "local" | "remote" | "merged";
  conflictId?: string;
  error?: string;
  networkError?: boolean;
  /** Отказ по причине входа: токен просрочен, нужно войти заново. */
  authExpired?: boolean;
}

import {
  httpTransport,
  packImages,
  unpackImages,
  type BlobTransport,
  clearBlobCache,
} from "@/lib/blob-client";

import {
  appendConflict, conflictScope, findConflict, markConflictResolved, readConflictHistory,
  type ConflictRecord,
} from "./conflict-history";
import { mergeSyncDocument, type ConflictChoice } from "./sync-merge";

function read(key: string): string | null {
  return window.localStorage.getItem(key);
}

function write(key: string, value: string): void {
  // A failed write must never be acknowledged as a successful pull.
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Cached images are disposable; the authoritative document is not.
    clearBlobCache();
    window.localStorage.setItem(key, value);
  }
}

function changed(key: string): void {
  window.dispatchEvent(new StorageEvent("storage", { key }));
}

async function fingerprint(value: string): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return "sha256:" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Old WebViews without SubtleCrypto still need a bounded comparison key.
  // This is only change detection, never authentication or content addressing.
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let i = 0; i < value.length; i++) {
    first = Math.imul(first ^ value.charCodeAt(i), 0x01000193);
    second = Math.imul(second ^ value.charCodeAt(i), 0x85ebca6b);
  }
  return `legacy:${value.length}:${first >>> 0}:${second >>> 0}`;
}

function scopedMarker(context: SyncContext, key: string): SyncMarker {
  const marker = parseMarker(read(markerKey(key)));
  const scope = conflictScope(context.link);
  return scope && marker.scope === scope ? marker : { version: 0, value: null };
}

async function localState(context: SyncContext, key: string): Promise<LocalState & { hash?: string }> {
  const marker = scopedMarker(context, key);
  const value = read(key);
  const hash = key === "rnr-maps" && value !== null ? await fingerprint(value) : undefined;
  return {
    value,
    hash,
    knownVersion: marker.version,
    syncedValue: hash && marker.localHash === hash ? value : marker.localValue ?? marker.value,
    updatedAt: read(`${markerKey(key)}:at`) ?? new Date().toISOString(),
  };
}

/** Событие о появлении местных правок: по нему заводится обмен без кнопки. */
export const DIRTY_EVENT = "rnr-sync-dirty";

/** Отметка времени местного изменения — ставится при каждой записи состояния. */
export function touch(key: string): void {
  try {
    write(`${markerKey(key)}:at`, new Date().toISOString());
    window.dispatchEvent(new CustomEvent(DIRTY_EVENT, { detail: key }));
  } catch {
    // Non-browser callers and unavailable storage cannot notify subscribers.
  }
}

interface SyncContext {
  link: ServerLink | null;
}

function assertSession(context: SyncContext): void {
  const current = loadLink();
  if (current?.url !== context.link?.url || current?.token !== context.link?.token) {
    throw new Error("Аккаунт изменился во время обмена; повторите синхронизацию");
  }
}

async function request(context: SyncContext, path: string, init: RequestInit = {}): Promise<{
  ok: boolean; status: number; data: unknown;
}> {
  assertSession(context);
  const link = context.link;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(apiUrl(path, link), {
      ...init,
      headers: { ...init.headers, ...authHeaders(link) },
      signal: controller.signal,
    });
    assertSession(context);
    if (res.status === 401) throw new AuthExpiredError();
    if (!res.ok && res.status !== 409) throw new Error(`Сервер ответил ${res.status}`);
    // Keep the timeout active while the response body is being downloaded.
    const data: unknown = await res.json();
    assertSession(context);
    if (res.ok) {
      adoptRefreshedToken(res, link);
      context.link = loadLink();
    }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchRemote(context: SyncContext, keys: readonly string[]): Promise<SyncDocument[]> {
  const res = await request(context, `/api/state?keys=${encodeURIComponent(keys.join(","))}`);
  if (!res.ok) throw new Error(`Сервер ответил ${res.status}`);
  const data = res.data as { documents?: SyncDocument[] };
  assertSession(context);
  return data.documents ?? [];
}

async function push(context: SyncContext, key: string, value: string, baseVersion: number): Promise<{
  ok: boolean; version?: number; remote?: SyncDocument;
}> {
  if (tooLarge(value)) throw new Error("Состояние слишком велико для обмена");
  const res = await request(context, "/api/state", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value, baseVersion }),
  });
  if (res.status === 409) {
    const data = res.data as { document?: SyncDocument };
    assertSession(context);
    if (!data.document) throw new Error("Сервер не вернул конфликтующую версию");
    return { ok: false, remote: data.document };
  }
  if (!res.ok) throw new Error(`Сервер ответил ${res.status}`);
  const data = res.data as { version: number };
  assertSession(context);
  if (!Number.isSafeInteger(data.version) || data.version < 1) {
    throw new Error("Сервер не подтвердил версию документа");
  }
  return { ok: true, version: data.version };
}

const MAPS_KEY = "rnr-maps";

function blobTransportFor(context: SyncContext): BlobTransport {
  const link = context.link;
  return httpTransport(link ? link.url : "", authHeaders(link));
}

async function prepareOutgoing(context: SyncContext, key: string, value: string): Promise<string> {
  if (key !== MAPS_KEY) return policyFor(key).prepare(value);
  // Pack this exact snapshot, not a newer value read halfway through an exchange.
  return policyFor(key).prepare(await packImages(value, blobTransportFor(context)));
}

function remember(context: SyncContext, key: string, value: string, version: number, localHash?: string): void {
  write(markerKey(key), serializeMarker({
    version, value, scope: conflictScope(context.link) ?? undefined,
    // Wire data uses blob refs; the local document uses data URLs. Compare
    // against the local snapshot so unchanged images are not uploaded forever.
    ...(key === MAPS_KEY && localHash ? { localHash } : {}),
  }));
}

async function syncKey(context: SyncContext, key: string, initialRemote: SyncDocument | null): Promise<SyncOutcome> {
  let remote = initialRemote;
  for (let attempt = 0; attempt < 3; attempt++) {
    assertSession(context);
    const local = await localState(context, key);
    assertSession(context);
    if (read(key) !== local.value) continue;
    const action = decide(local, remote);
    const policy = policyFor(key);
    const base = scopedMarker(context, key).value;

    if (action.type === "none") {
      if (key === MAPS_KEY && remote && local.value !== null) {
        // A download that previously failed leaves blob refs in the document.
        // Retry even when the server version has not changed.
        const unpacked = await unpackImages(local.value, blobTransportFor(context));
        const hash = await fingerprint(unpacked);
        assertSession(context);
        if (read(key) !== local.value) continue;
        if (unpacked !== local.value) {
          write(key, unpacked);
          remember(context, key, remote.value, remote.version, hash);
          changed(key);
          return { key, action: "pull" };
        }
      }
      // Equal contents can still have a newer version. Acknowledge it now,
      // otherwise the next edit incorrectly conflicts with unchanged data.
      if (remote && local.value !== null && remote.version > local.knownVersion) {
        remember(context, key, remote.value, remote.version, local.hash);
      }
      return { key, action: "none" };
    }

    if (remote && action.type === "pull") {
      const incoming = key === MAPS_KEY
        ? await unpackImages(remote.value, blobTransportFor(context))
        : remote.value;
      const merged = policy.merge(incoming, local.value, base);
      const hash = key === MAPS_KEY ? await fingerprint(merged) : undefined;
      assertSession(context);
      if (read(key) !== local.value) continue;
      write(key, merged);
      remember(context, key, remote.value, remote.version, hash);
      write(`${markerKey(key)}:at`, remote.updatedAt);
      changed(key);
      return { key, action: "pull" };
    }

    if (local.value === null) {
      throw new Error("Местное состояние удалено; обмен требует восстановления документа");
    }
    let snapshot = local.value;
    let outgoing: string;
    let snapshotHash = local.hash;
    if (action.type === "conflict" && remote) {
      const scope = conflictScope(context.link);
      if (!scope) throw new Error("Для сохранения конфликта нужен вход в аккаунт");
      const localFingerprint = local.hash ?? await fingerprint(snapshot);
      assertSession(context);
      if (read(key) !== snapshot) continue;
      const pending = readConflictHistory().find((entry) => entry.key === key && entry.status === "pending" &&
        entry.localFingerprint === localFingerprint && entry.remote.version === remote!.version && entry.remote.value === remote!.value);
      if (pending) return pendingOutcome(pending);

      const localWire = await prepareOutgoing(context, key, snapshot);
      assertSession(context);
      if (read(key) !== snapshot) continue;
      const result = mergeSyncDocument(key, base, localWire, remote.value);
      // Preserve both sides before changing the local or server document.
      const record = appendConflict({
        scope, key, kind: result.conflicts.length ? "conflict" : "merge",
        status: result.conflicts.length ? "pending" : "resolved",
        base, local: localWire, localFingerprint, remote, fields: result.conflicts,
      });
      if (result.conflicts.length) return pendingOutcome(record);
      outgoing = result.value;
      if (tooLarge(outgoing)) throw new Error("Состояние слишком велико для обмена");
      snapshot = key === MAPS_KEY ? await unpackImages(outgoing, blobTransportFor(context)) : outgoing;
      snapshotHash = key === MAPS_KEY ? await fingerprint(snapshot) : undefined;
      assertSession(context);
      if (read(key) !== local.value) continue;
      write(key, snapshot);
      changed(key);
    } else {
      outgoing = await prepareOutgoing(context, key, snapshot);
    }
    assertSession(context);
    if (read(key) !== snapshot) continue;
    const result = await push(context, key, outgoing,
      action.type === "conflict" && remote ? remote.version : local.knownVersion);
    if (!result.ok) {
      remote = result.remote ?? remote;
      continue;
    }
    remember(context, key, outgoing, result.version!, snapshotHash);
    return action.type === "conflict"
      ? { key, action: "conflict", winner: "merged" }
      : { key, action: "push" };
  }
  throw new Error("Данные изменились во время обмена; синхронизация повторится");
}

function pendingOutcome(record: ConflictRecord): SyncOutcome {
  return {
    key: record.key, action: "conflict", conflictId: record.id, networkError: false,
    error: "Есть несовместимые правки: выберите версию в истории конфликтов. Обе версии сохранены",
  };
}

let running: Promise<SyncOutcome[]> | null = null;
let runningKeys: readonly string[] = [];
let recovering: Promise<void> | null = null;

/** Resolve disputed fields, or explicitly restore a complete historical version. */
export async function recoverConflict(
  id: string,
  choice: ConflictChoice,
  mode: "resolve" | "restore" = "resolve",
): Promise<{ message: string }> {
  const expectedScope = conflictScope(loadLink());
  while (recovering || running) {
    if (recovering) await recovering;
    else if (running) await running;
  }
  if (!expectedScope || expectedScope !== conflictScope(loadLink())) {
    throw new Error("Аккаунт изменился; откройте историю для текущего входа");
  }
  const operation = recoverNow(id, choice, mode);
  recovering = operation.then(() => undefined, () => undefined).finally(() => { recovering = null; });
  return operation;
}

function missingMapImages(value: string): boolean {
  const data = JSON.parse(value) as { maps?: { background?: { url?: string }; tokens?: { avatar?: string }[] }[] };
  return Boolean(data.maps?.some((map) => map.background?.url?.startsWith("blob:") ||
    map.tokens?.some((token) => token.avatar?.startsWith("blob:"))));
}

async function recoverNow(id: string, choice: ConflictChoice, mode: "resolve" | "restore"): Promise<{ message: string }> {
  const context: SyncContext = { link: loadLink() };
  const record = findConflict(id);
  if (record.scope !== conflictScope(context.link)) throw new Error("Конфликт принадлежит другому аккаунту");
  const initial = read(record.key);
  const currentHash = await fingerprint(initial ?? "null");
  assertSession(context);
  if (mode === "resolve" && currentHash !== record.localFingerprint) {
    throw new Error("Местные данные уже изменились. Повторите обмен и выберите решение для нового конфликта");
  }
  if (record.local === null && (mode === "resolve" || choice === "local")) {
    throw new Error("В этой сохранённой версии местный документ отсутствовал. Удаление через восстановление не поддерживается; выберите серверную версию");
  }
  const remote = (await fetchRemote(context, [record.key])).find((doc) => doc.key === record.key);
  if (!remote) throw new Error("Серверная версия больше недоступна; данные на устройстве не заменены");
  if (mode === "resolve" && (remote.version !== record.remote.version || remote.value !== record.remote.value)) {
    throw new Error("На сервере появилась новая версия. Повторите обмен перед выбором решения");
  }
  const selected = mode === "resolve"
    ? mergeSyncDocument(record.key, record.base, record.local!, record.remote.value, choice).value
    : choice === "local" ? record.local! : record.remote.value;
  const unpacked = record.key === MAPS_KEY ? await unpackImages(selected, blobTransportFor(context)) : selected;
  if (record.key === MAPS_KEY && missingMapImages(unpacked)) {
    throw new Error("Не все изображения доступны. Восстановление отменено, текущая карта сохранена");
  }
  const selectedHash = record.key === MAPS_KEY ? await fingerprint(unpacked) : undefined;
  const currentWire = initial === null ? null : await prepareOutgoing(context, record.key, initial);
  assertSession(context);
  if (read(record.key) !== initial) throw new Error("Данные изменились во время выбора; подтвердите восстановление ещё раз");
  // Resolving an unchanged conflict already has both current snapshots saved.
  // Do not require a 21st slot when all 20 slots contain unresolved conflicts.
  const alreadyPreserved = currentWire === record.local && remote.value === record.remote.value && remote.version === record.remote.version;
  if (!alreadyPreserved) {
    appendConflict({
      scope: record.scope, key: record.key, kind: "checkpoint", status: "resolved",
      base: scopedMarker(context, record.key).value,
      local: currentWire, localFingerprint: currentHash, remote, fields: [],
    }, [record.id]);
  }
  // The server compares the version atomically. A concurrent remote edit is
  // never overwritten by a decision based on an older dialog.
  const result = await push(context, record.key, selected, remote.version);
  if (!result.ok) throw new Error("Сервер изменился во время выбора. Текущие данные сохранены; повторите обмен");
  assertSession(context);
  const editedWhileSending = read(record.key) !== initial;
  try {
    if (!editedWhileSending) {
      write(record.key, unpacked);
      write(`${markerKey(record.key)}:at`, new Date().toISOString());
      changed(record.key);
    }
    remember(context, record.key, selected, result.version!, selectedHash);
    markConflictResolved(id, choice, remote.version);
  } catch {
    throw new Error("Решение принято сервером, но завершить запись на устройстве не удалось. Сохранённые версии остаются в истории; освободите место и повторите обмен");
  }
  return { message: editedWhileSending
    ? "Решение отправлено. Более новые местные правки сохранены для следующего обмена"
    : "Выбранная версия восстановлена и отправлена на сервер. Предыдущая сохранена в истории" };
}

export function syncOnce(keys: readonly string[] = SYNC_KEYS): Promise<SyncOutcome[]> {
  if (recovering) return recovering.then(() => syncOnce(keys));
  if (running) {
    if (keys.every((key) => runningKeys.includes(key))) return running;
    // A second request for different documents must not silently skip them.
    return running.then(() => syncOnce(keys));
  }
  runningKeys = [...keys];
  running = syncNow(keys)
    .then((outcomes) => { recordOutcomes(outcomes); return outcomes; })
    .finally(() => { running = null; runningKeys = []; });
  return running;
}

async function syncNow(keys: readonly string[]): Promise<SyncOutcome[]> {
  const context: SyncContext = { link: loadLink() };
  const failure = (key: string, error: unknown): SyncOutcome => ({
    key, action: "none",
    error: error instanceof Error ? error.message : "Ошибка обмена",
    networkError: error instanceof TypeError || (error instanceof Error && error.name === "AbortError"),
    authExpired: error instanceof AuthExpiredError || undefined,
  });
  let remotes: SyncDocument[];
  try {
    remotes = await fetchRemote(context, keys);
  } catch (error) {
    return keys.map((key) => failure(key, error));
  }
  const byKey = new Map(remotes.map((doc) => [doc.key, doc]));
  const outcomes: SyncOutcome[] = [];
  for (const key of keys) {
    try {
      outcomes.push(await syncKey(context, key, byKey.get(key) ?? null));
    } catch (error) {
      outcomes.push(failure(key, error));
    }
  }
  return outcomes;
}

/** Человеческая сводка прохода — для сообщения на экране. */
export function describeOutcomes(outcomes: SyncOutcome[]): string {
  const pulled = outcomes.filter((o) => o.action === "pull").length;
  const pushed = outcomes.filter((o) => o.action === "push").length;
  const conflicts = outcomes.filter((o) => o.action === "conflict" && !o.conflictId);
  const pending = outcomes.filter((o) => o.conflictId);
  const failed = outcomes.filter((o) => o.error);

  if (outcomes.some((o) => o.authExpired)) {
    return "Сессия истекла: войдите заново, данные на устройстве целы";
  }
  if (failed.length === outcomes.length && outcomes.length > 0 && outcomes.every((o) => o.networkError !== false)) {
    return "Нет связи с сервером: данные на устройстве, обмен повторится сам";
  }

  const parts: string[] = [];
  if (pulled) parts.push(`получено с сервера: ${pulled}`);
  if (pushed) parts.push(`отправлено: ${pushed}`);
  if (conflicts.length) {
    const names = conflicts
      .map((c) => SYNC_LABELS[c.key] ?? c.key)
      .join(", ");
    parts.push(`независимые изменения объединены: ${names}`);
  }
  if (pending.length) parts.push(`нужен выбор версии: ${pending.map((o) => SYNC_LABELS[o.key] ?? o.key).join(", ")}. Откройте историю конфликтов`);
  if (failed.some((o) => !o.conflictId)) parts.push(`не удалось синхронизировать: ${failed.map((o) => SYNC_LABELS[o.key] ?? o.key).join(", ")}`);
  if (parts.length === 0) return "Всё уже совпадает";
  return parts.join("; ");
}
