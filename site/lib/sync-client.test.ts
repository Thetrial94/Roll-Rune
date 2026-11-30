import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { syncOnce, describeOutcomes, recoverConflict } from "./sync-client";
import { markerKey, parseMarker, serializeMarker, type SyncDocument } from "./sync-core";
import { LINK_KEY } from "./server-link";
import { appendConflict, CONFLICT_HISTORY_KEY, conflictScope, readConflictHistory, MAX_CONFLICT_RECORDS } from "./conflict-history";

const values = new Map<string, string>();
const link = { url: "https://sync.test", email: "a@example.test", token: "token-a" };
const json = (value: unknown, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers });
const doc = (key: string, value: string, version = 1): SyncDocument => ({ key, value, version, updatedAt: "2026-01-01T00:00:00Z" });
const maps = (url: string, label = "before") => JSON.stringify({ maps: [{ id: "m1", label, background: { url }, tokens: [] }] });
const image = "data:image/png;base64,AAAA";
const storage = {
  get length() { return values.size; },
  key: (index: number) => [...values.keys()][index] ?? null,
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
  removeItem: (key: string) => { values.delete(key); },
};

beforeEach(() => {
  values.clear();
  values.set(LINK_KEY, JSON.stringify(link));
  vi.stubGlobal("window", { localStorage: storage, dispatchEvent: vi.fn() });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("StorageEvent", class { constructor(public type: string, public options: unknown) {} });
  vi.stubGlobal("CustomEvent", class { constructor(public type: string, public options: unknown) {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("network and storage synchronization", () => {
  it("uploads map images once, then treats the same local map as synchronized", async () => {
    values.set("rnr-maps", maps(image));
    let remote: SyncDocument | undefined;
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/api/blobs")) return json({ ref: "blob:abcd" });
      if (init?.method === "PUT") {
        const body = JSON.parse(String(init.body));
        remote = doc(body.key, body.value);
        return json({ version: 1 });
      }
      return json({ documents: remote ? [remote] : [] });
    });
    vi.stubGlobal("fetch", fetch);
    expect(await syncOnce(["rnr-maps"])).toEqual([{ key: "rnr-maps", action: "push" }]);
    expect(await syncOnce(["rnr-maps"])).toEqual([{ key: "rnr-maps", action: "none" }]);
    expect(fetch.mock.calls.filter(([, init]) => init?.method === "PUT")).toHaveLength(1);
    expect(fetch.mock.calls.filter(([url]) => url.endsWith("/api/blobs"))).toHaveLength(1);
    expect(parseMarker(values.get(markerKey("rnr-maps"))!).value).toContain("blob:abcd");
    expect(values.get(markerKey("rnr-maps"))!.length).toBeLessThan(500);
    expect(values.get("rnr-maps")).toContain(image);
  });

  it("fits a large map within storage without duplicating its images in the marker", async () => {
    const large = maps(`data:image/png;base64,${"A".repeat(600_000)}`);
    values.set("rnr-maps", large);
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      const total = [...values].reduce((sum, [k, v]) => sum + (k === key ? 0 : v.length), value.length);
      if (total > large.length + 2000) throw new Error("QuotaExceededError");
      values.set(key, value);
    });
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/api/blobs")) return json({ ref: "blob:large" });
      if (init?.method === "PUT") return json({ version: 1 });
      return json({ documents: [] });
    }));
    const result = await syncOnce(["rnr-maps"]);
    expect(result[0].error).toBeUndefined();
    expect(parseMarker(values.get(markerKey("rnr-maps"))!).localHash).toMatch(/^sha256:/);
    expect(values.get(markerKey("rnr-maps"))!.length).toBeLessThan(500);
  });

  it("evicts old blob caches to make room for an incoming authoritative map", async () => {
    const largeImage = `data:image/png;base64,${"B".repeat(600_000)}`;
    values.set("rnr-blob:previous", "X".repeat(500_000));
    values.set("unrelated-user-data", "keep me");
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      const total = [...values].reduce((sum, [k, v]) => sum + (k === key ? 0 : v.length), value.length);
      if (total > 700_000) throw new Error("QuotaExceededError");
      values.set(key, value);
    });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("/api/blobs/")
      ? json({ dataUrl: largeImage }) : json({ documents: [doc("rnr-maps", maps("blob:large"))] })));
    const result = await syncOnce(["rnr-maps"]);
    expect(result[0].error).toBeUndefined();
    expect(values.get("rnr-maps")).toContain(largeImage);
    expect(values.has("rnr-blob:previous")).toBe(false);
    expect(values.get("unrelated-user-data")).toBe("keep me");
  });

  it("does not overwrite map edits made while a remote image downloads", async () => {
    const old = maps(image);
    values.set("rnr-maps", old);
    values.set(markerKey("rnr-maps"), serializeMarker({ scope: conflictScope(link)!, version: 1, value: maps("blob:old"), localValue: old }));
    const edit = maps(image, "new local edit");
    let sent = "";
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("/api/blobs/")) {
        values.set("rnr-maps", edit);
        values.set(`${markerKey("rnr-maps")}:at`, "2026-02-01T00:00:00Z");
        return json({ dataUrl: "data:image/png;base64,BBBB" });
      }
      if (url.endsWith("/api/blobs")) return json({ ref: "blob:local" });
      if (init?.method === "PUT") { sent = JSON.parse(String(init.body)).value; return json({ version: 3 }); }
      return json({ documents: [doc("rnr-maps", maps("blob:remote", "remote"), 2)] });
    }));
    const result = await syncOnce(["rnr-maps"]);
    expect(result[0].conflictId).toBeDefined();
    expect(values.get("rnr-maps")).toBe(edit);
    expect(sent).toBe("");
    expect(readConflictHistory()[0].local).toContain("new local edit");
  });

  it("retries unresolved image references even without a new server version", async () => {
    const raw = maps("blob:missing");
    values.set("rnr-maps", raw);
    values.set(markerKey("rnr-maps"), serializeMarker({ scope: conflictScope(link)!, version: 1, value: raw, localValue: raw }));
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("/api/blobs/")
      ? json({ dataUrl: image }) : json({ documents: [doc("rnr-maps", raw)] })));
    expect((await syncOnce(["rnr-maps"]))[0].action).toBe("pull");
    expect(values.get("rnr-maps")).toContain(image);
  });

  it("retains changes made during an upload for the next exchange", async () => {
    values.set("rnr-gm", "old edit");
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "PUT") { values.set("rnr-gm", "new edit"); return json({ version: 1 }); }
      return json({ documents: [] });
    }));
    await syncOnce(["rnr-gm"]);
    expect(values.get("rnr-gm")).toBe("new edit");
    expect(parseMarker(values.get(markerKey("rnr-gm"))!).value).toBe("old edit");
  });

  it("respects a remote deletion of a previously shared map image", async () => {
    const local = maps(image);
    const incoming = JSON.stringify({ maps: [{ id: "m1", label: "before", background: null, tokens: [] }] });
    values.set("rnr-maps", local);
    values.set(markerKey("rnr-maps"), serializeMarker({ scope: conflictScope(link)!, version: 1, value: maps("blob:old"), localValue: local }));
    vi.stubGlobal("fetch", vi.fn(async () => json({ documents: [doc("rnr-maps", incoming, 2)] })));
    expect((await syncOnce(["rnr-maps"]))[0].action).toBe("pull");
    expect(JSON.parse(values.get("rnr-maps")!).maps[0].background).toBeNull();
  });

  it("queues additional keys requested during an ongoing exchange", async () => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    const requests: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      requests.push(url);
      if (requests.length === 1) await pending;
      return json({ documents: [] });
    }));
    const first = syncOnce(["rnr-gm"]);
    const second = syncOnce(["rnr-maps"]);
    release();
    await first;
    const results = await second;
    expect(requests).toHaveLength(2);
    expect(results[0].key).toBe("rnr-maps");
  });

  it("does not apply a previous account response or its refreshed token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      values.set(LINK_KEY, JSON.stringify({ ...link, token: "token-b", email: "b@example.test" }));
      return json({ documents: [doc("rnr-gm", "private old account data")] }, 200, { "X-Refreshed-Token": "refreshed-a" });
    }));
    const result = await syncOnce(["rnr-gm"]);
    expect(result[0].error).toContain("Аккаунт изменился");
    expect(values.has("rnr-gm")).toBe(false);
    expect(JSON.parse(values.get(LINK_KEY)!).token).toBe("token-b");
  });

  it("reports a local storage failure and does not advance the marker", async () => {
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      if (key === "rnr-gm") throw new Error("QuotaExceededError");
      values.set(key, value);
    });
    vi.stubGlobal("fetch", vi.fn(async () => json({ documents: [doc("rnr-gm", "incoming")] })));
    const result = await syncOnce(["rnr-gm"]);
    expect(result[0].error).toContain("QuotaExceededError");
    expect(values.has(markerKey("rnr-gm"))).toBe(false);
  });

  it("does not report repeated server conflicts as a successful exchange", async () => {
    values.set("rnr-gm", "local");
    values.set(`${markerKey("rnr-gm")}:at`, "2099-01-01T00:00:00Z");
    let version = 1;
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => init?.method === "PUT"
      ? json({ document: doc("rnr-gm", "remote", ++version) }, 409)
      : json({ documents: [doc("rnr-gm", "remote", version)] })));
    const result = await syncOnce(["rnr-gm"]);
    expect(result[0].conflictId).toBeDefined();
    expect(values.get("rnr-gm")).toBe("local");
    expect(values.has(markerKey("rnr-gm"))).toBe(false);
  });

  it("checks the size of merged row documents before sending", async () => {
    const key = "pfc-db:notes";
    values.set(markerKey(key), serializeMarker({ scope: conflictScope(link)!, version: 1, value: "{}" }));
    values.set(key, JSON.stringify({ local: { text: "a".repeat(140_000) } }));
    const fetch = vi.fn(async () => json({ documents: [doc(key, JSON.stringify({ remote: { text: "b".repeat(140_000) } }), 2)] }));
    vi.stubGlobal("fetch", fetch);
    const result = await syncOnce([key]);
    expect(result[0].error).toContain("велико");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("acknowledges newer equal data before the next local change", async () => {
    values.set("rnr-gm", "same");
    values.set(markerKey("rnr-gm"), serializeMarker({ scope: conflictScope(link)!, version: 1, value: "same" }));
    vi.stubGlobal("fetch", vi.fn(async () => json({ documents: [doc("rnr-gm", "same", 7)] })));
    expect((await syncOnce(["rnr-gm"]))[0].action).toBe("none");
    expect(parseMarker(values.get(markerKey("rnr-gm"))!).version).toBe(7);
  });

  it("does not describe a partial failure as everything synchronized", () => {
    expect(describeOutcomes([{ key: "rnr-gm", action: "none" }, { key: "rnr-maps", action: "none", error: "quota" }])).toContain("не удалось");
  });
});

const gm = (name: string, summary = "before") => JSON.stringify({
  campaigns: [{ id: "a", name, summary, members: [], notes: [], encounters: [] }], activeCampaignId: "a",
});
function baseline(key: string, base: string, local: string) {
  values.set(key, local);
  values.set(markerKey(key), serializeMarker({ scope: conflictScope(link)!, version: 1, value: base }));
}
function fakeServer(initial: SyncDocument) {
  let remote = initial;
  const puts: { key: string; value: string; baseVersion: number }[] = [];
  const fetch = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      const body = JSON.parse(String(init.body));
      puts.push(body);
      if (body.baseVersion !== remote.version) return json({ document: remote }, 409);
      remote = doc(body.key, body.value, remote.version + 1);
      return json({ version: remote.version });
    }
    return json({ documents: [remote] });
  });
  vi.stubGlobal("fetch", fetch);
  return { fetch, puts, get remote() { return remote; }, set remote(next: SyncDocument) { remote = next; } };
}

describe("safe conflict resolution", () => {
  it("merges independent campaign fields and records both original versions", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("before", "remote summary"), 2));
    expect((await syncOnce(["rnr-gm"]))[0]).toMatchObject({ action: "conflict", winner: "merged" });
    expect(values.get("rnr-gm")).toBe(gm("local", "remote summary"));
    expect(server.remote.value).toBe(values.get("rnr-gm"));
    expect(readConflictHistory()[0]).toMatchObject({ kind: "merge", status: "resolved", local: gm("local") });
    expect((await syncOnce(["rnr-gm"]))[0].action).toBe("none");
  });
  it("preserves incompatible fields, deduplicates retries and requires an explicit choice", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote", "remote summary"), 2));
    const first = (await syncOnce(["rnr-gm"]))[0];
    expect(first.conflictId).toBeDefined();
    expect((await syncOnce(["rnr-gm"]))[0].conflictId).toBe(first.conflictId);
    expect(readConflictHistory()).toHaveLength(1);
    expect(server.puts).toHaveLength(0);
    expect(values.get("rnr-gm")).toBe(gm("local"));
    await recoverConflict(first.conflictId!, "local");
    expect(server.remote.value).toBe(gm("local", "remote summary"));
    expect(values.get("rnr-gm")).toBe(server.remote.value);
    expect(readConflictHistory()[0].status).toBe("resolved");
  });
  it("chooses server fields while retaining independent local edits", async () => {
    baseline("rnr-gm", gm("before"), gm("local", "local summary"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    await recoverConflict(outcome.conflictId!, "remote");
    expect(server.remote.value).toBe(gm("remote", "local summary"));
  });
  it("requires a whole-document choice without a shared base", async () => {
    values.set("rnr-gm", gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 4));
    const [outcome] = await syncOnce(["rnr-gm"]);
    expect(readConflictHistory()[0].fields[0].kind).toBe("no-base");
    expect(server.puts).toHaveLength(0);
    await recoverConflict(outcome.conflictId!, "remote");
    expect(values.get("rnr-gm")).toBe(gm("remote"));
  });
  it("does not trust legacy unscoped markers as a common base", async () => {
    values.set("rnr-gm", gm("local"));
    values.set(markerKey("rnr-gm"), serializeMarker({ version: 90, value: gm("local") }));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    expect(outcome.conflictId).toBeDefined();
    expect(readConflictHistory()[0]).toMatchObject({ base: null });
    expect(server.puts).toHaveLength(0);
  });
  it.each([
    { ...link, token: "token-b", email: "b@example.test" },
    { ...link, url: "https://another.test" },
    { ...link, url: "https://sync.test/another-base" },
  ])("never applies a different account/server marker to %j", async (other) => {
    baseline("rnr-gm", gm("account A"), gm("account A"));
    values.set(LINK_KEY, JSON.stringify(other));
    const server = fakeServer(doc("rnr-gm", gm("account B"), 1));
    const [outcome] = await syncOnce(["rnr-gm"]);
    expect(outcome.conflictId).toBeDefined();
    expect(readConflictHistory()[0].base).toBeNull();
    expect(values.get("rnr-gm")).toBe(gm("account A"));
    expect(server.puts).toHaveLength(0);
  });
  it("stops a stale selection if either side changed", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    values.set("rnr-gm", gm("new local"));
    await expect(recoverConflict(outcome.conflictId!, "remote")).rejects.toThrow("Местные данные уже изменились");
    values.set("rnr-gm", gm("local"));
    server.remote = doc("rnr-gm", gm("new remote"), 3);
    await expect(recoverConflict(outcome.conflictId!, "local")).rejects.toThrow("новая версия");
    expect(server.puts).toHaveLength(0);
    expect(values.get("rnr-gm")).toBe(gm("local"));
  });
  it("does not reuse a deleted account's baseline after the same email and ID are registered again", async () => {
    const previous = { ...link, accountCreatedAt: "2026-01-01T00:00:00.000Z" };
    values.set("rnr-gm", gm("old account"));
    values.set(markerKey("rnr-gm"), serializeMarker({ scope: conflictScope(previous)!, version: 50, value: gm("old account") }));
    values.set(LINK_KEY, JSON.stringify({ ...previous, accountCreatedAt: "2026-12-01T00:00:00.000Z" }));
    const server = fakeServer(doc("rnr-gm", gm("new account"), 1));
    expect((await syncOnce(["rnr-gm"]))[0].conflictId).toBeDefined();
    expect(readConflictHistory()[0].base).toBeNull();
    expect(server.puts).toHaveLength(0);
    expect(values.get("rnr-gm")).toBe(gm("old account"));
  });
  it("keeps local data when the remote changes again during the decision PUT", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => init?.method === "PUT"
      ? json({ document: doc("rnr-gm", gm("newer remote"), 3) }, 409)
      : json({ documents: [server.remote] })));
    await expect(recoverConflict(outcome.conflictId!, "remote")).rejects.toThrow("изменился во время выбора");
    expect(values.get("rnr-gm")).toBe(gm("local"));
    expect(readConflictHistory()[0].status).toBe("pending");
  });
  it("preserves a newer local edit made while the chosen version is uploaded", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "PUT") { values.set("rnr-gm", gm("newer local")); return json({ version: 3 }); }
      return json({ documents: [server.remote] });
    }));
    const result = await recoverConflict(outcome.conflictId!, "remote");
    expect(result.message).toContain("Более новые местные правки сохранены");
    expect(values.get("rnr-gm")).toBe(gm("newer local"));
    expect(parseMarker(values.get(markerKey("rnr-gm"))!).value).toBe(gm("remote"));
  });
  it("rejects recovery when an account changes while the latest version is fetched", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    vi.stubGlobal("fetch", vi.fn(async () => {
      values.set(LINK_KEY, JSON.stringify({ ...link, token: "token-b", email: "b@example.test" }));
      return json({ documents: [server.remote] });
    }));
    await expect(recoverConflict(outcome.conflictId!, "remote")).rejects.toThrow("Аккаунт изменился");
    expect(values.get("rnr-gm")).toBe(gm("local"));
    expect(readConflictHistory()).toEqual([]);
  });
  it("restores a historical version only after saving the current local and server values", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    await recoverConflict(outcome.conflictId!, "local");
    values.set("rnr-gm", gm("newer local"));
    server.remote = doc("rnr-gm", gm("newer remote"), 4);
    await recoverConflict(outcome.conflictId!, "remote", "restore");
    expect(values.get("rnr-gm")).toBe(gm("remote"));
    expect(readConflictHistory().find((record) => record.kind === "checkpoint")).toMatchObject({
      local: gm("newer local"), remote: { value: gm("newer remote"), version: 4 },
    });
  });
  it("blocks destructive merge on history quota but continues other documents", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    values.set("rnr-conditions", "[]");
    const server = fakeServer(doc("rnr-gm", gm("before", "remote summary"), 2));
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      if (key === CONFLICT_HISTORY_KEY) throw new Error("quota");
      values.set(key, value);
    });
    // Independent uploads have version zero and are accepted by their own key.
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => init?.method === "PUT"
      ? json({ version: 1 }) : json({ documents: [server.remote] })));
    const outcomes = await syncOnce(["rnr-gm", "rnr-conditions"]);
    expect(outcomes[0].error).toContain("Не хватает места");
    expect(outcomes[1].action).toBe("push");
    expect(values.get("rnr-gm")).toBe(gm("local"));
  });
  it("does not replace current data if a restoration checkpoint cannot be saved", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    values.set("rnr-gm", gm("new local"));
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      if (key === CONFLICT_HISTORY_KEY) throw new Error("quota");
      values.set(key, value);
    });
    await expect(recoverConflict(outcome.conflictId!, "remote", "restore")).rejects.toThrow("Не хватает места");
    expect(server.puts).toHaveLength(0);
    expect(values.get("rnr-gm")).toBe(gm("new local"));
  });
  it("does not silently overwrite a competing database field", async () => {
    const key = "pfc-db:notes";
    baseline(key, '{"n":{"body":"before"}}', '{"n":{"body":"local"}}');
    const server = fakeServer(doc(key, '{"n":{"body":"remote"}}', 2));
    expect((await syncOnce([key]))[0].conflictId).toBeDefined();
    expect(readConflictHistory()[0].fields[0].path).toBe("/n/body");
    expect(server.puts).toHaveLength(0);
  });
  it("fingerprints the merged local map and does not upload unchanged images on the next pass", async () => {
    const baseWire = JSON.stringify({ maps: [{ id: "m", name: "before", background: { url: "blob:image" }, tokens: [{ id: "t", hp: 10 }] }], currentId: "m" });
    const localRaw = baseWire.replace("blob:image", image).replace('"name":"before"', '"name":"local"');
    baseline("rnr-maps", baseWire, localRaw);
    let remote = doc("rnr-maps", baseWire.replace('"hp":10', '"hp":5'), 2);
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/api/blobs")) return json({ ref: "blob:image" });
      if (url.includes("/api/blobs/")) return json({ dataUrl: image });
      if (init?.method === "PUT") {
        remote = doc("rnr-maps", JSON.parse(String(init.body)).value, 3);
        return json({ version: 3 });
      }
      return json({ documents: [remote] });
    });
    vi.stubGlobal("fetch", fetch);
    expect((await syncOnce(["rnr-maps"]))[0].winner).toBe("merged");
    expect(JSON.parse(values.get("rnr-maps")!).maps[0]).toMatchObject({ name: "local", tokens: [{ id: "t", hp: 5 }] });
    expect((await syncOnce(["rnr-maps"]))[0].action).toBe("none");
    expect(fetch.mock.calls.filter(([url]) => url.endsWith("/api/blobs"))).toHaveLength(1);
    expect(readConflictHistory()[0].local).not.toContain("data:");
  });
  it("does not reupload map images when an unchanged conflict is still pending", async () => {
    const baseWire = maps("blob:image", "before");
    baseline("rnr-maps", baseWire, maps(image, "local"));
    const fetch = vi.fn(async (url: string) => url.endsWith("/api/blobs")
      ? json({ ref: "blob:image" }) : json({ documents: [doc("rnr-maps", maps("blob:image", "remote"), 2)] }));
    vi.stubGlobal("fetch", fetch);
    const [first] = await syncOnce(["rnr-maps"]);
    expect(first.conflictId).toBeDefined();
    expect((await syncOnce(["rnr-maps"]))[0].conflictId).toBe(first.conflictId);
    expect(fetch.mock.calls.filter(([url]) => url.endsWith("/api/blobs"))).toHaveLength(1);
  });
  it("can resolve an existing conflict when every history slot is pending", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    const original = readConflictHistory()[0];
    for (let i = 1; i < MAX_CONFLICT_RECORDS; i++) appendConflict({ ...original, localFingerprint: `other-${i}` });
    expect(readConflictHistory()).toHaveLength(MAX_CONFLICT_RECORDS);
    await recoverConflict(outcome.conflictId!, "local");
    expect(readConflictHistory().find((record) => record.id === outcome.conflictId)?.status).toBe("resolved");
    expect(values.get("rnr-gm")).toBe(gm("local"));
  });
  it("preserves the latest server version even when the local document was removed before restoring", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    values.delete("rnr-gm");
    server.remote = doc("rnr-gm", gm("newer remote"), 3);
    await recoverConflict(outcome.conflictId!, "local", "restore");
    expect(values.get("rnr-gm")).toBe(gm("local"));
    const checkpoint = readConflictHistory().find((record) => record.kind === "checkpoint")!;
    expect(checkpoint).toMatchObject({ local: null, remote: { value: gm("newer remote") } });
    await expect(recoverConflict(checkpoint.id, "local", "restore")).rejects.toThrow("документ отсутствовал");
    await recoverConflict(checkpoint.id, "remote", "restore");
    expect(server.remote.value).toBe(gm("newer remote"));
  });
  it("clearly reports a local write failure after the server accepted a decision", async () => {
    baseline("rnr-gm", gm("before"), gm("local"));
    const server = fakeServer(doc("rnr-gm", gm("remote"), 2));
    const [outcome] = await syncOnce(["rnr-gm"]);
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      if (key === "rnr-gm") throw new Error("quota");
      values.set(key, value);
    });
    await expect(recoverConflict(outcome.conflictId!, "remote")).rejects.toThrow("Решение принято сервером");
    expect(values.get("rnr-gm")).toBe(gm("local"));
    expect(server.remote.value).toBe(gm("remote"));
    expect(readConflictHistory()[0].status).toBe("pending");
  });
});
