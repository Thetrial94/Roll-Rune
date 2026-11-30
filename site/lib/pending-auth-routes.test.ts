import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST, DELETE } from "@/app/api/[...path]/route.server";
import { GET as oauthCallback } from "@/app/api/auth/yandex/callback/route.server";
import { routeRequest } from "./api-core";
import { AccountDeletionPendingError, findOrCreateYandexUser, getUserById } from "./models";
import { verifySession, verifyToken, createSession, createDeviceToken, setSessionCookie, clearSessionCookie } from "./auth";
import { exchangeCode, fetchProfile, readYandexConfig } from "./oauth-yandex";

vi.mock("./server-db-context", () => ({}));
vi.mock("./api-core", () => ({ routeRequest: vi.fn() }));
vi.mock("./models", () => ({
  getUserById: vi.fn(), findOrCreateYandexUser: vi.fn(),
  AccountDeletionPendingError: class extends Error { constructor() { super("Удаление аккаунта ещё не завершено"); } },
}));
vi.mock("./auth-rate-limit", () => ({ consumeAuthAttempt: vi.fn(async () => ({ allowed: true })) }));
vi.mock("./auth", () => ({
  verifySession: vi.fn(), verifyToken: vi.fn(), createSession: vi.fn(), createDeviceToken: vi.fn(),
  setSessionCookie: vi.fn(), clearSessionCookie: vi.fn(),
}));
vi.mock("./oauth-yandex", () => ({ readYandexConfig: vi.fn(), exchangeCode: vi.fn(), fetchProfile: vi.fn(), authorizeUrl: vi.fn() }));

const user = { id: "pending-user", email: "pending@test.test", passwordHash: "hash", createdAt: "2026-01-01", authVersion: "current-version", deletionPending: "cleanup-job" };
const session = { userId: user.id, email: user.email, authVersion: user.authVersion, iat: 1 };
const request = (path: string, method = "GET") => new NextRequest(`http://test${path}`, {
  method, headers: { Authorization: "Bearer current-token", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
  ...(method === "POST" ? { body: "{}" } : {}),
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getUserById).mockResolvedValue(user);
  vi.mocked(verifyToken).mockResolvedValue(session);
  vi.mocked(verifySession).mockResolvedValue(session);
  vi.mocked(routeRequest).mockResolvedValue({ status: 200, body: { success: true } });
});

describe("HTTP session barrier for deletion in progress", () => {
  it("returns account creation metadata without including it in the device JWT payload", async () => {
    vi.mocked(verifyToken).mockResolvedValue(null);
    vi.mocked(verifySession).mockResolvedValue(null);
    vi.mocked(createDeviceToken).mockResolvedValue("signed-token");
    vi.mocked(routeRequest).mockResolvedValue({ status: 200, body: { issueTokenFor: {
      userId: user.id, email: user.email, authVersion: user.authVersion, accountCreatedAt: user.createdAt,
    } } });
    const response = await POST(request("/api/auth/token", "POST"));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ token: "signed-token", user: { createdAt: user.createdAt } });
    expect(createDeviceToken).toHaveBeenCalledWith({ userId: user.id, email: user.email, authVersion: user.authVersion });
  });
  it.each(["/api/characters", "/api/auth/me", "/api/state", "/api/health"])("blocks %s without clearing the resume session", async (path) => {
    const response = await GET(request(path));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: expect.stringContaining("Удаление аккаунта ещё не завершено") });
    expect(routeRequest).not.toHaveBeenCalled();
    expect(clearSessionCookie).not.toHaveBeenCalled();
    expect(createDeviceToken).not.toHaveBeenCalled();
  });
  it("does not allow a pending cookie session to change its password", async () => {
    const response = await POST(new NextRequest("http://test/api/auth/change-password", { method: "POST", body: "{}" }));
    expect(response.status).toBe(409);
    expect(routeRequest).not.toHaveBeenCalled();
  });
  it("lets the existing token resume DELETE and clears cookies only after success", async () => {
    vi.mocked(routeRequest).mockImplementation(async (_method, _url, _body, context) => {
      context.setSession(null);
      return { status: 200, body: { success: true } };
    });
    const response = await DELETE(request("/api/auth/account/", "DELETE"));
    expect(response.status).toBe(200);
    expect(routeRequest).toHaveBeenCalledTimes(1);
    expect(clearSessionCookie).toHaveBeenCalledTimes(1);
    expect(createDeviceToken).not.toHaveBeenCalled();
  });
  it("retains the same cookie when cleanup needs to be retried", async () => {
    vi.mocked(routeRequest).mockResolvedValue({ status: 503, body: { error: "cleanup failed" } });
    const response = await DELETE(request("/api/auth/account", "DELETE"));
    expect(response.status).toBe(503);
    expect(clearSessionCookie).not.toHaveBeenCalled();
    expect(setSessionCookie).not.toHaveBeenCalled();
    expect(createDeviceToken).not.toHaveBeenCalled();
  });
  it("rejects an obsolete authVersion even for the resume endpoint", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ ...session, authVersion: "old-version" });
    expect((await DELETE(request("/api/auth/account", "DELETE"))).status).toBe(401);
    expect(routeRequest).not.toHaveBeenCalled();
  });
});

describe("OAuth callback barrier", () => {
  const callbackRequest = () => new NextRequest("http://test/api/auth/yandex/callback?code=code&state=state", {
    headers: { Cookie: "yandex-oauth-state=state" },
  });
  beforeEach(() => {
    vi.mocked(readYandexConfig).mockReturnValue({ clientId: "test", clientSecret: "test", redirectUri: "http://test/callback" });
    vi.mocked(exchangeCode).mockResolvedValue("oauth-token");
    vi.mocked(fetchProfile).mockResolvedValue({ id: "yandex-user", email: user.email, displayName: "Test" });
  });
  it("does not create a session when model lookup rejects pending deletion", async () => {
    vi.mocked(findOrCreateYandexUser).mockRejectedValue(new AccountDeletionPendingError());
    const response = await oauthCallback(callbackRequest());
    expect(response.status).toBe(409);
    expect(response.cookies.get("yandex-oauth-state")?.value).toBe("");
    expect(createSession).not.toHaveBeenCalled();
    expect(setSessionCookie).not.toHaveBeenCalled();
    expect(clearSessionCookie).not.toHaveBeenCalled();
  });
  it("also rejects a returned pending user before session creation", async () => {
    vi.mocked(findOrCreateYandexUser).mockResolvedValue(user);
    expect((await oauthCallback(callbackRequest())).status).toBe(409);
    expect(createSession).not.toHaveBeenCalled();
    expect(setSessionCookie).not.toHaveBeenCalled();
  });
});
