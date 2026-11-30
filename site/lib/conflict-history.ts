import { clearBlobCache } from "./blob-client";
import { isSyncKey, type SyncDocument } from "./sync-core";
import { loadLink, type ServerLink } from "./server-link";
import type { ConflictChoice, FieldConflict } from "./sync-merge";

export const CONFLICT_HISTORY_KEY = "rnr-conflict-history-v1";
export const CONFLICT_HISTORY_EVENT = "rnr-conflict-history-changed";
export const MAX_CONFLICT_RECORDS = 20;
export const MAX_CONFLICT_BYTES = 2 * 1024 * 1024;
export interface ConflictRecord {
  id: string;
  scope: string;
  key: string;
  kind: "conflict" | "merge" | "checkpoint";
  status: "pending" | "resolved";
  createdAt: string;
  resolvedAt?: string;
  choice?: ConflictChoice;
  base: string | null;
  /** null is an absent local document in a restoration checkpoint. */
  local: string | null;
  localFingerprint: string;
  remote: SyncDocument;
  fields: FieldConflict[];
}
type NewRecord = Omit<ConflictRecord, "id" | "createdAt">;

/** JWT identity is only a local namespace; the server still verifies every request. */
export function conflictScope(link: ServerLink | null): string | null {
  if (!link) return null;
  let account = "";
  try {
    const encoded = link.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(Array.from(atob(encoded + "=".repeat((4 - encoded.length % 4) % 4)),
      (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join(""));
    const payload = JSON.parse(json) as { userId?: unknown };
    if (typeof payload.userId === "string" && payload.userId) account = `id:${payload.userId}`;
  } catch { /* Legacy links may predate JWT identities. */ }
  if (!account && link.email.trim()) account = `email:${link.email.trim().toLowerCase()}`;
  if (!account) return null;
  try {
    const url = new URL(link.url);
    return JSON.stringify([`${url.origin}${url.pathname.replace(/\/+$/, "")}`, account,
      ...(link.accountCreatedAt ? [link.accountCreatedAt] : [])]);
  } catch { return null; }
}
export function currentConflictScope(): string | null { return conflictScope(loadLink()); }
function assertScope(scope: string): void {
  if (!scope || scope !== currentConflictScope()) throw new Error("Аккаунт изменился; откройте историю для текущего входа");
}
function allRecords(): ConflictRecord[] {
  const raw = window.localStorage.getItem(CONFLICT_HISTORY_KEY);
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as { version?: unknown; records?: ConflictRecord[] };
    if (value.version !== 1 || !Array.isArray(value.records)) throw new Error();
    for (const record of value.records) {
      if (!record || typeof record.id !== "string" || typeof record.scope !== "string" || !isSyncKey(record.key) ||
          (typeof record.local !== "string" && !(record.local === null && record.kind === "checkpoint" && record.status === "resolved")) || typeof record.localFingerprint !== "string" ||
          (record.base !== null && typeof record.base !== "string") || !Array.isArray(record.fields) ||
          !["pending", "resolved"].includes(record.status) || !["conflict", "merge", "checkpoint"].includes(record.kind) ||
          typeof record.createdAt !== "string" || !record.fields.every((field) => field && typeof field.path === "string" &&
            typeof field.label === "string" && typeof field.local === "string" && typeof field.remote === "string" &&
            ["value", "delete-edit", "no-base"].includes(field.kind)) || !record.remote || record.remote.key !== record.key ||
          typeof record.remote.value !== "string" || !Number.isSafeInteger(record.remote.version) || record.remote.version < 1) throw new Error();
    }
    return value.records;
  } catch {
    throw new Error("История конфликтов повреждена. Существующая запись сохранена без изменений");
  }
}
function notify(): void {
  window.dispatchEvent(new CustomEvent(CONFLICT_HISTORY_EVENT));
}
function persist(records: ConflictRecord[], protectedIds: readonly string[] = []): void {
  const next = [...records];
  let serialized: string;
  for (;;) {
    serialized = JSON.stringify({ version: 1, records: next });
    if (next.length <= MAX_CONFLICT_RECORDS && new TextEncoder().encode(serialized).length <= MAX_CONFLICT_BYTES) break;
    const old = next.findIndex((entry) => entry.status === "resolved" && !protectedIds.includes(entry.id));
    if (old < 0) throw new Error("История конфликтов заполнена. Разрешите ожидающие конфликты; данные не заменены");
    next.splice(old, 1);
  }
  try {
    window.localStorage.setItem(CONFLICT_HISTORY_KEY, serialized);
  } catch {
    clearBlobCache();
    for (;;) {
      try {
        window.localStorage.setItem(CONFLICT_HISTORY_KEY, serialized);
        break;
      } catch {
        const old = next.findIndex((entry) => entry.status === "resolved" && !protectedIds.includes(entry.id));
        if (old < 0) throw new Error("Не хватает места для сохранения обеих версий. Данные не заменены; освободите место");
        next.splice(old, 1);
        serialized = JSON.stringify({ version: 1, records: next });
      }
    }
  }
  notify();
}
export function readConflictHistory(): ConflictRecord[] {
  const scope = currentConflictScope();
  if (!scope) return [];
  return allRecords().filter((entry) => entry.scope === scope).reverse();
}
export function findConflict(id: string): ConflictRecord {
  const record = readConflictHistory().find((entry) => entry.id === id);
  if (!record) throw new Error("Конфликт не найден в истории текущего аккаунта");
  return record;
}
export function appendConflict(input: NewRecord, protectedIds: readonly string[] = []): ConflictRecord {
  assertScope(input.scope);
  const records = allRecords();
  const same = input.kind !== "checkpoint" && records.find((entry) => entry.scope === input.scope &&
    entry.key === input.key && entry.kind === input.kind && entry.status === input.status &&
    entry.localFingerprint === input.localFingerprint && entry.local === input.local && entry.remote.value === input.remote.value && entry.base === input.base);
  if (same) {
    if (same.remote.version !== input.remote.version) {
      same.remote = input.remote;
      persist(records, [same.id, ...protectedIds]);
    }
    return same;
  }
  const record: ConflictRecord = {
    ...input,
    id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: new Date().toISOString(),
  };
  persist([...records, record], [record.id, ...protectedIds]);
  return record;
}
export function markConflictResolved(id: string, choice: ConflictChoice, resolvedVersion?: number): void {
  const record = findConflict(id);
  assertScope(record.scope);
  const records = allRecords().map((entry) => entry.scope === record.scope &&
    (entry.id === id || (entry.key === record.key && entry.status === "pending" && resolvedVersion !== undefined && entry.remote.version <= resolvedVersion))
    ? { ...entry, status: "resolved" as const, choice, resolvedAt: new Date().toISOString() } : entry);
  persist(records, [id]);
}
