import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({
  getUserByEmail: vi.fn(), createUser: vi.fn(), getCharacterById: vi.fn(),
  deleteCharacter: vi.fn(), routeRequest: vi.fn(), hashPassword: vi.fn(),
}));
vi.mock("./models", () => mocked);
vi.mock("./passwords", () => ({ hashPassword: mocked.hashPassword }));
vi.mock("./api-core", () => ({ routeRequest: mocked.routeRequest }));

const values = new Map<string, string>();
beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  values.clear();
  vi.stubEnv("NEXT_PUBLIC_OFFLINE", "1");
  vi.stubGlobal("window", {
    location: { origin: "http://offline.test" },
    fetch: vi.fn(),
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    },
  });
  mocked.getCharacterById.mockResolvedValue(null);
  mocked.getUserByEmail.mockResolvedValue(null);
  mocked.hashPassword.mockResolvedValue("hashed");
  mocked.createUser.mockImplementation(async () => ({ id: crypto.randomUUID(), email: "player@local" }));
  mocked.routeRequest.mockResolvedValue({ status: 200, body: {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("offline startup", () => {
  it("creates one local owner for parallel first requests and cleans up once", async () => {
    await import("./local-api");
    const responses = await Promise.all([
      window.fetch("/api/characters"), window.fetch("/api/notes"), window.fetch("/api/inventory"),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(mocked.createUser).toHaveBeenCalledTimes(1);
    expect(mocked.getCharacterById).toHaveBeenCalledTimes(1);
    const owners = mocked.routeRequest.mock.calls.map((call) => call[3].session.userId);
    expect(new Set(owners).size).toBe(1);
    await window.fetch("/api/characters");
    expect(mocked.getCharacterById).toHaveBeenCalledTimes(1);
  });

  it("restores the existing local owner if the seed marker survived but the session did not", async () => {
    values.set("pfc-seeded", "1");
    mocked.getUserByEmail.mockResolvedValue({ id: "existing-owner", email: "player@local" });
    await import("./local-api");
    expect((await window.fetch("/api/characters")).status).toBe(200);
    expect(mocked.createUser).not.toHaveBeenCalled();
    expect(mocked.routeRequest.mock.calls[0][3].session.userId).toBe("existing-owner");
  });

  it("reports initialization failure and retries on the next request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocked.createUser.mockRejectedValueOnce(new Error("storage full"));
    await import("./local-api");
    expect((await window.fetch("/api/characters")).status).toBe(500);
    expect(mocked.routeRequest).not.toHaveBeenCalled();
    expect((await window.fetch("/api/characters")).status).toBe(200);
    expect(mocked.createUser).toHaveBeenCalledTimes(2);
  });
});
