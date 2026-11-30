import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, DELETE, POST } from "@/app/api/[...path]/route.server";
import { routeRequest } from "@/lib/api-core";
import { getUserById } from "@/lib/models";
import { clearSessionCookie, createDeviceToken, verifyToken } from "@/lib/auth";
import { REFRESHED_TOKEN_HEADER } from "@/lib/token-refresh";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";

vi.mock("@/lib/api-core", () => ({ routeRequest: vi.fn() }));
vi.mock("@/lib/models", () => ({ getUserById: vi.fn() }));
vi.mock("@/lib/auth-rate-limit", () => ({ consumeAuthAttempt: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  verifyToken: vi.fn(), verifySession: vi.fn(), clearSessionCookie: vi.fn(),
  setSessionCookie: vi.fn(), createSession: vi.fn(), createDeviceToken: vi.fn(),
}));
afterEach(() => vi.resetAllMocks());

describe("сессия удалённого аккаунта", () => {
  it("returns 429 and Retry-After without looking up an account", async () => {
    vi.mocked(consumeAuthAttempt).mockResolvedValue({ allowed: false, retryAfter: 17 });
    const res = await POST(new NextRequest("http://test/api/auth/login", { method: "POST", body: JSON.stringify({ email: "unknown@test.local", password: "test-password" }) }));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("17");
    expect(getUserById).not.toHaveBeenCalled();
    expect(routeRequest).not.toHaveBeenCalled();
  });

  it("fails closed if the shared attempt counter cannot be reached", async () => {
    vi.mocked(consumeAuthAttempt).mockRejectedValue(new Error("counter unavailable"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const res = await POST(new NextRequest("http://test/api/auth/token", { method: "POST", body: "{}" }));
      expect(res.status).toBe(500);
      expect(routeRequest).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
  it("rejects a previously valid token after a password replacement", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ userId: "owner", email: "qa@test.local" });
    vi.mocked(getUserById).mockResolvedValue({ id: "owner", authVersion: "new-password-version" } as NonNullable<Awaited<ReturnType<typeof getUserById>>>);
    const res = await GET(new NextRequest("http://test/api/characters", { headers: { Authorization: "Bearer old-test-token" } }));
    expect(res.status).toBe(401);
    expect(routeRequest).not.toHaveBeenCalled();
  });

  it("refreshes a fresh device token immediately after changing its password", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ userId: "owner", email: "qa@test.local", iat: Math.floor(Date.now() / 1000) });
    vi.mocked(getUserById).mockResolvedValue({ id: "owner" } as NonNullable<Awaited<ReturnType<typeof getUserById>>>);
    vi.mocked(routeRequest).mockImplementation(async (_method, _url, _body, ctx) => {
      ctx.setSession({ userId: "owner", email: "qa@test.local", authVersion: "renewed" });
      return { status: 200, body: { success: true } };
    });
    vi.mocked(createDeviceToken).mockResolvedValue("new-test-token");
    const res = await POST(new NextRequest("http://test/api/auth/change-password", { method: "POST", headers: { Authorization: "Bearer old-test-token" }, body: "{}" }));
    expect(res.headers.get(REFRESHED_TOKEN_HEADER)).toBe("new-test-token");
    expect(createDeviceToken).toHaveBeenCalledWith(expect.objectContaining({ authVersion: "renewed" }));
  });
  it("rejects malformed JSON before invoking any mutation", async () => {
    const res = await POST(new NextRequest("http://test/api/auth/register", { method: "POST", body: "{" }));
    expect(res.status).toBe(400);
    expect(routeRequest).not.toHaveBeenCalled();
  });

  it("bounds streamed request bodies even without Content-Length", async () => {
    const res = await POST(new NextRequest("http://test/api/blobs", { method: "POST", body: "x".repeat(2 * 1024 * 1024 + 1) }));
    expect(res.status).toBe(413);
    expect(routeRequest).not.toHaveBeenCalled();
  });
  it("не допускает старый токен к чтению и записи API", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ userId: "deleted-user", email: "qa@test.local" });
    vi.mocked(getUserById).mockResolvedValue(null);
    const res = await GET(new NextRequest("http://test/api/characters", { headers: { Authorization: "Bearer old-test-token" } }));
    expect(res.status).toBe(401);
    expect(routeRequest).not.toHaveBeenCalled();
    expect(clearSessionCookie).toHaveBeenCalled();
    expect(createDeviceToken).not.toHaveBeenCalled();
  });

  it("после удаления не выдаёт продлённый токен", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ userId: "owner", email: "qa@test.local", iat: 1 });
    vi.mocked(getUserById).mockResolvedValue({ id: "owner" } as NonNullable<Awaited<ReturnType<typeof getUserById>>>);
    vi.mocked(routeRequest).mockImplementation(async (_method, _url, _body, ctx) => {
      ctx.setSession(null);
      return { status: 200, body: { success: true } };
    });
    const res = await DELETE(new NextRequest("http://test/api/auth/account", { method: "DELETE", headers: { Authorization: "Bearer old-test-token" } }));
    expect(res.status).toBe(200);
    expect(res.headers.has(REFRESHED_TOKEN_HEADER)).toBe(false);
    expect(createDeviceToken).not.toHaveBeenCalled();
  });
});
