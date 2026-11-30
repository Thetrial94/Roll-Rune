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

async function localState(key: string): Promise<LocalState & { hash?: string }> {
  const marker = parseMarker(read(markerKey(key)));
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

function remember(key: string, value: string, version: number, localHash?: string): void {
  write(markerKey(key), serializeMarker({
    version, value,
    // Wire data uses blob refs; the local document uses data URLs. Compare
    // against the local snapshot so unchanged images are not uploaded forever.
    ...(key === MAPS_KEY && localHash ? { localHash } : {}),
  }));
}

async function syncKey(context: SyncContext, key: string, initialRemote: SyncDocument | null): Promise<SyncOutcome> {
  let remote = initialRemote;
  for (let attempt = 0; attempt < 3; attempt++) {
    assertSession(context);
    const local = await localState(key);
    assertSession(context);
    if (read(key) !== local.value) continue;
    const action = decide(local, remote);
    const policy = policyFor(key);
    const base = parseMarker(read(markerKey(key))).value;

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
          remember(key, remote.value, remote.version, hash);
          changed(key);
          return { key, action: "pull" };
        }
      }
      // Equal contents can still have a newer version. Acknowledge it now,
      // otherwise the next edit incorrectly conflicts with unchanged data.
      if (remote && local.value !== null && remote.version > local.knownVersion) {
        remember(key, remote.value, remote.version, local.hash);
      }
      return { key, action: "none" };
    }

    if (remote && (action.type === "pull" ||
        (action.type === "conflict" && !policy.mergesItems && action.winner === "remote"))) {
      const incoming = key === MAPS_KEY
        ? await unpackImages(remote.value, blobTransportFor(context))
        : remote.value;
      const merged = policy.merge(incoming, local.value, base);
      const hash = key === MAPS_KEY ? await fingerprint(merged) : undefined;
      assertSession(context);
      // Images may take seconds to download. Reconsider any edit made while
      // waiting instead of overwriting it with the old decision.
      if (read(key) !== local.value) continue;
      if (action.type === "conflict" && local.value !== null) {
        write(conflictKey(key), local.value);
      }
      write(key, merged);
      remember(key, remote.value, remote.version, hash);
      write(`${markerKey(key)}:at`, remote.updatedAt);
      changed(key);
      return action.type === "pull"
        ? { key, action: "pull" }
        : { key, action: "conflict", winner: "remote" };
    }

    if (local.value === null) {
      throw new Error("Местное состояние удалено; обмен требует восстановления документа");
    }
    let snapshot = local.value;
    if (action.type === "conflict" && remote && policy.mergesItems) {
      snapshot = policy.merge(remote.value, local.value, base);
      write(key, snapshot);
      changed(key);
    }
    const outgoing = await prepareOutgoing(context, key, snapshot);
    assertSession(context);
    if (read(key) !== snapshot) continue;
    if (action.type === "conflict" && remote) write(conflictKey(key), remote.value);
    const result = await push(context, key, outgoing,
      action.type === "conflict" && remote ? remote.version : local.knownVersion);
    if (!result.ok) {
      remote = result.remote ?? remote;
      continue;
    }
    remember(key, outgoing, result.version!, local.hash);
    return action.type === "conflict"
      ? { key, action: "conflict", winner: "local" }
      : { key, action: "push" };
  }
  throw new Error("Данные изменились во время обмена; синхронизация повторится");
}

let running: Promise<SyncOutcome[]> | null = null;
let runningKeys: readonly string[] = [];

export function syncOnce(keys: readonly string[] = SYNC_KEYS): Promise<SyncOutcome[]> {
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
  const conflicts = outcomes.filter((o) => o.action === "conflict");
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
    parts.push(`разошлось и решено по времени: ${names}`);
  }
  if (failed.length) parts.push(`не удалось синхронизировать: ${failed.map((o) => SYNC_LABELS[o.key] ?? o.key).join(", ")}`);
  if (parts.length === 0) return "Всё уже совпадает";
  return parts.join("; ");
}
