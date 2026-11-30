import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  appendConflict, CONFLICT_HISTORY_KEY, conflictScope, findConflict,
  markConflictResolved, MAX_CONFLICT_BYTES, MAX_CONFLICT_RECORDS, readConflictHistory,
} from "./conflict-history";
import { LINK_KEY } from "./server-link";

const values = new Map<string, string>();
const jwt = (userId: string, expiry = 1) => `header.${btoa(JSON.stringify({ userId, expiry }))}.signature`;
const link = { url: "https://sync.test/base/", email: "same@example.test", token: jwt("a") };
const storage = {
  get length() { return values.size; },
  key: (index: number) => [...values.keys()][index] ?? null,
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
  removeItem: (key: string) => { values.delete(key); },
};
function input(local = "local", status: "pending" | "resolved" = "pending") {
  return {
    scope: conflictScope(link)!, key: "rnr-gm", kind: "conflict" as const, status,
    base: "base", local, localFingerprint: local,
    remote: { key: "rnr-gm", value: "remote", version: 2, updatedAt: "2026-01-01" }, fields: [],
  };
}
beforeEach(() => {
  values.clear();
  values.set(LINK_KEY, JSON.stringify(link));
  vi.stubGlobal("window", { localStorage: storage, dispatchEvent: vi.fn() });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("CustomEvent", class { constructor(public type: string) {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("bounded account-specific conflict history", () => {
  it("keeps identity across refreshed tokens, but separates users, servers and base paths", () => {
    const record = appendConflict(input());
    expect(conflictScope({ ...link, url: "https://SYNC.test:443/base", token: jwt("a", 2) })).toBe(record.scope);
    for (const other of [
      { ...link, token: jwt("b") }, { ...link, url: "https://other.test/base" }, { ...link, url: "https://sync.test/other" },
    ]) {
      values.set(LINK_KEY, JSON.stringify(other));
      expect(readConflictHistory()).toEqual([]);
      expect(() => findConflict(record.id)).toThrow("текущего аккаунта");
      expect(() => appendConflict(input())).toThrow("Аккаунт изменился");
    }
    values.delete(LINK_KEY);
    expect(readConflictHistory()).toEqual([]);
    values.set(LINK_KEY, JSON.stringify(link));
    expect(findConflict(record.id).local).toBe("local");
  });
  it("deduplicates unchanged conflicts and advances their remote version", () => {
    const first = appendConflict(input());
    expect(appendConflict(input()).id).toBe(first.id);
    const changed = input(); changed.remote.version = 3;
    expect(appendConflict(changed).id).toBe(first.id);
    expect(readConflictHistory()).toHaveLength(1);
    expect(findConflict(first.id).remote.version).toBe(3);
  });
  it("does not expose the deleted account's history after the same ID/email is registered again", () => {
    const first = { ...link, accountCreatedAt: "2026-01-01T00:00:00.000Z" };
    values.set(LINK_KEY, JSON.stringify(first));
    const record = appendConflict({ ...input(), scope: conflictScope(first)! });
    const recreated = { ...first, accountCreatedAt: "2026-12-01T00:00:00.000Z" };
    values.set(LINK_KEY, JSON.stringify(recreated));
    expect(readConflictHistory()).toEqual([]);
    expect(() => findConflict(record.id)).toThrow("текущего аккаунта");
    expect(conflictScope({ ...first, token: jwt("a", 500) })).toBe(record.scope);
    expect(conflictScope(link)).not.toBe(conflictScope(first));
  });
  it("evicts the oldest resolved records without dropping pending versions", () => {
    const pending = appendConflict(input("pending"));
    const oldestResolved = appendConflict(input("old", "resolved"));
    for (let i = 0; i < MAX_CONFLICT_RECORDS - 2; i++) appendConflict(input(`resolved-${i}`, "resolved"));
    appendConflict(input("new"));
    expect(readConflictHistory()).toHaveLength(MAX_CONFLICT_RECORDS);
    expect(findConflict(pending.id).status).toBe("pending");
    expect(() => findConflict(oldestResolved.id)).toThrow();
  });
  it("refuses an overflowing pending history and preserves the previous bytes", () => {
    for (let i = 0; i < MAX_CONFLICT_RECORDS; i++) appendConflict(input(`pending-${i}`));
    const before = values.get(CONFLICT_HISTORY_KEY);
    expect(() => appendConflict(input("another"))).toThrow("заполнена");
    expect(values.get(CONFLICT_HISTORY_KEY)).toBe(before);
    const first = readConflictHistory()[0];
    markConflictResolved(first.id, "local");
    expect(findConflict(first.id).status).toBe("resolved");
  });
  it("enforces the byte bound without evicting an unresolved snapshot", () => {
    const small = appendConflict(input());
    const before = values.get(CONFLICT_HISTORY_KEY);
    expect(() => appendConflict(input("x".repeat(MAX_CONFLICT_BYTES)))).toThrow("заполнена");
    expect(values.get(CONFLICT_HISTORY_KEY)).toBe(before);
    expect(findConflict(small.id).local).toBe("local");
  });
  it("clears disposable image cache before retrying quota, never user documents", () => {
    values.set("rnr-blob:test", "image cache");
    values.set("rnr-gm", "authoritative");
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      if (key === CONFLICT_HISTORY_KEY && values.has("rnr-blob:test")) throw new Error("quota");
      values.set(key, value);
    });
    appendConflict(input());
    expect(values.has("rnr-blob:test")).toBe(false);
    expect(values.get("rnr-gm")).toBe("authoritative");
  });
  it("reports quota without replacing saved history when freeing cache is insufficient", () => {
    appendConflict(input());
    const before = values.get(CONFLICT_HISTORY_KEY);
    vi.spyOn(storage, "setItem").mockImplementation(() => { throw new Error("quota"); });
    expect(() => appendConflict(input("new"))).toThrow("Не хватает места");
    expect(values.get(CONFLICT_HISTORY_KEY)).toBe(before);
  });
  it("does not silently overwrite corrupted history", () => {
    values.set(CONFLICT_HISTORY_KEY, "{broken");
    expect(() => appendConflict(input())).toThrow("повреждена");
    expect(values.get(CONFLICT_HISTORY_KEY)).toBe("{broken");
  });
});
