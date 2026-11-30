/**
 * Привязка устройства к серверу: важна не только удача, но и внятность отказа.
 * На телефоне «не удалось связаться» без подробностей означало часы гаданий,
 * поэтому причина различается по шагам — сеть, адрес, версия сервера, пароль.
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import { linkToServer, normalizeUrl, describeFetchError, adoptRefreshedToken, loadLink, saveLink } from "@/lib/server-link";

// Привязка живёт в браузере: в тестах хватает хранилища на объекте.
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
  dispatchEvent: () => true,
};

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  vi.restoreAllMocks();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Ответы по адресам: чего нет в таблице — считаем недоступным. */
function mockServer(routes: Record<string, () => Response | Promise<Response>>) {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    for (const [suffix, make] of Object.entries(routes)) {
      if (url.endsWith(suffix)) return make();
    }
    throw new TypeError("Failed to fetch");
  }) as unknown as typeof fetch;
}

describe("адрес сервера", () => {
  it("дописывает схему и убирает хвостовые слэши", () => {
    expect(normalizeUrl("example.ru/")).toBe("https://example.ru");
    expect(normalizeUrl("  http://127.0.0.1:3000//  ")).toBe("http://127.0.0.1:3000");
  });

  it("пустой адрес остаётся пустым", () => {
    expect(normalizeUrl("   ")).toBe("");
  });
});

describe("привязка устройства", () => {
  it("без адреса просит его указать", async () => {
    const result = await linkToServer("", "a@b.ru", "parol12345");
    expect(result).toEqual({ ok: false, error: "Укажите адрес сервера" });
  });

  it("недоступный сервер: сказано про интернет и адрес, а не про пароль", async () => {
    mockServer({});
    const result = await linkToServer("example.ru", "a@b.ru", "parol12345");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("недоступен с этого устройства");
    expect(result.error).toContain("https://example.ru");
  });

  it("сервер отвечает, но старой версии — сказано про выкладку", async () => {
    mockServer({
      "/api/health": () => jsonResponse({ status: "ok" }),
      "/api/auth/token": () => jsonResponse({ error: "нет такого" }, 404),
    });
    const result = await linkToServer("example.ru", "a@b.ru", "parol12345");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("старая версия");
  });

  it("неверный пароль отличается от сетевой беды", async () => {
    mockServer({
      "/api/health": () => jsonResponse({ status: "ok" }),
      "/api/auth/token": () => jsonResponse({ error: "неверно" }, 401),
    });
    const result = await linkToServer("example.ru", "a@b.ru", "parol12345");
    expect(result).toEqual({ ok: false, error: "Неверная почта или пароль" });
  });

  it("сервер жив, но обмен запрещён — причина отделена от отсутствия сети", async () => {
    mockServer({
      "/api/health": () => jsonResponse({ status: "ok" }),
    });
    const result = await linkToServer("example.ru", "a@b.ru", "parol12345");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("вход не прошёл");
  });

  it("удачная привязка возвращает токен и запоминает связь", async () => {
    mockServer({
      "/api/health": () => jsonResponse({ status: "ok" }),
      "/api/auth/token": () =>
        jsonResponse({ token: "abc", user: { id: "1", email: "a@b.ru" } }),
    });
    const result = await linkToServer("example.ru", "a@b.ru", "parol12345");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.link).toEqual({
      url: "https://example.ru",
      token: "abc",
      email: "a@b.ru",
    });
    expect(window.localStorage.getItem("rnr-server")).toContain("abc");
  });
  it("keeps the authenticated account incarnation through token renewal", async () => {
    const createdAt = "2026-12-01T10:00:00.000Z";
    mockServer({
      "/api/health": () => jsonResponse({ status: "ok" }),
      "/api/auth/token": () => jsonResponse({ token: "abc", user: { id: "1", email: "a@b.ru", createdAt } }),
    });
    const result = await linkToServer("example.ru", "a@b.ru", "parol12345");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(loadLink()?.accountCreatedAt).toBe(createdAt);
    adoptRefreshedToken(new Response(null, { headers: { "X-Refreshed-Token": "password-change-or-refresh" } }), result.link);
    expect(loadLink()).toMatchObject({ accountCreatedAt: createdAt, token: "password-change-or-refresh" });
  });
  it("shows the pending deletion explanation returned by the token endpoint", async () => {
    mockServer({
      "/api/health": () => jsonResponse({ status: "ok" }),
      "/api/auth/token": () => jsonResponse({ error: "Удаление аккаунта ещё не завершено" }, 409),
    });
    expect(await linkToServer("example.ru", "a@b.ru", "parol12345")).toEqual({ ok: false, error: "Удаление аккаунта ещё не завершено" });
  });
});

describe("описание сбоя", () => {
  it("берёт текст ошибки и не разрастается", () => {
    expect(describeFetchError(new TypeError("Failed to fetch"))).toBe("Failed to fetch");
    expect(describeFetchError(new Error("x".repeat(400))).length).toBe(120);
  });
});

describe("refresh responses belong to the request session", () => {
  const a = { url: "https://example.test", email: "a@example.test", token: "a" };
  const response = () => new Response(null, { headers: { "X-Refreshed-Token": "fresh-a" } });
  it("adopts a refresh for the current session", () => {
    saveLink(a);
    adoptRefreshedToken(response(), a);
    expect(loadLink()?.token).toBe("fresh-a");
  });
  it("does not overwrite a new login", () => {
    saveLink({ ...a, email: "b@example.test", token: "b" });
    adoptRefreshedToken(response(), a);
    expect(loadLink()?.token).toBe("b");
  });
  it("does not restore a logged-out account", () => {
    saveLink(null);
    adoptRefreshedToken(response(), a);
    expect(loadLink()).toBeNull();
  });
});
