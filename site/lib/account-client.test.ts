import { afterEach, describe, expect, it, vi } from "vitest";
import { accountRequest } from "@/lib/account-client";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const link = { url: "https://account.example.test", email: "qa@example.test", token: "test-device-token" };

describe("управление аккаунтом с устройства", () => {
  it.each(["/api/auth/account", "/api/auth/change-password"] as const)("отправляет %s к подключённому серверу с токеном", async (path) => {
    vi.stubEnv("NEXT_PUBLIC_OFFLINE", "1");
    const fetch = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetch);
    const body = JSON.stringify({ currentPassword: "test-old", newPassword: "test-new" });
    await accountRequest(path, { method: path.endsWith("account") ? "DELETE" : "POST", body }, link);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(link.url + path);
    expect(init.headers.get("Authorization")).toBe("Bearer test-device-token");
    expect(init.body).toBe(body);
  });
  it("без серверного входа не вызывает локальное удаление", async () => {
    vi.stubEnv("NEXT_PUBLIC_OFFLINE", "1");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    await expect(accountRequest("/api/auth/account", { method: "DELETE" }, null)).rejects.toThrow("Сначала войдите");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("на серверном сайте сохраняет относительный адрес и сессию в cookie", async () => {
    vi.stubEnv("NEXT_PUBLIC_OFFLINE", "0");
    const fetch = vi.fn().mockResolvedValue(new Response("{}")); vi.stubGlobal("fetch", fetch);
    await accountRequest("/api/auth/account", { method: "DELETE" }, null);
    expect(fetch.mock.calls[0][0]).toBe("/api/auth/account");
    expect(fetch.mock.calls[0][1].headers.has("Authorization")).toBe(false);
  });
});
