import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { syncOnce, describeOutcomes } from "./sync-client";
import { markerKey, parseMarker, serializeMarker, type SyncDocument } from "./sync-core";
import { LINK_KEY } from "./server-link";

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
    values.set(markerKey("rnr-maps"), serializeMarker({ version: 1, value: maps("blob:old"), localValue: old }));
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
    expect(result[0].error).toBeUndefined();
    expect(values.get("rnr-maps")).toBe(edit);
    expect(sent).toContain("new local edit");
  });

  it("retries unresolved image references even without a new server version", async () => {
    const raw = maps("blob:missing");
    values.set("rnr-maps", raw);
    values.set(markerKey("rnr-maps"), serializeMarker({ version: 1, value: raw, localValue: raw }));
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
    values.set(markerKey("rnr-maps"), serializeMarker({ version: 1, value: maps("blob:old"), localValue: local }));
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
    expect(result[0].error).toContain("изменились");
    expect(values.get("rnr-gm")).toBe("local");
    expect(values.has(markerKey("rnr-gm"))).toBe(false);
  });

  it("checks the size of merged row documents before sending", async () => {
    const key = "pfc-db:notes";
    values.set(key, JSON.stringify({ local: { text: "a".repeat(140_000) } }));
    const fetch = vi.fn(async () => json({ documents: [doc(key, JSON.stringify({ remote: { text: "b".repeat(140_000) } }))] }));
    vi.stubGlobal("fetch", fetch);
    const result = await syncOnce([key]);
    expect(result[0].error).toContain("велико");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("acknowledges newer equal data before the next local change", async () => {
    values.set("rnr-gm", "same");
    values.set(markerKey("rnr-gm"), serializeMarker({ version: 1, value: "same" }));
    vi.stubGlobal("fetch", vi.fn(async () => json({ documents: [doc("rnr-gm", "same", 7)] })));
    expect((await syncOnce(["rnr-gm"]))[0].action).toBe("none");
    expect(parseMarker(values.get(markerKey("rnr-gm"))!).version).toBe(7);
  });

  it("does not describe a partial failure as everything synchronized", () => {
    expect(describeOutcomes([{ key: "rnr-gm", action: "none" }, { key: "rnr-maps", action: "none", error: "quota" }])).toContain("не удалось");
  });
});
