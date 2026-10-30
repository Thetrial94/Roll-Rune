import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, DELETE } from "@/app/api/[...path]/route.server";
import { routeRequest } from "@/lib/api-core";
import { getUserById } from "@/lib/models";
import { clearSessionCookie, createDeviceToken, verifyToken } from "@/lib/auth";
import { REFRESHED_TOKEN_HEADER } from "@/lib/token-refresh";

vi.mock("@/lib/api-core", () => ({ routeRequest: vi.fn() }));
vi.mock("@/lib/models", () => ({ getUserById: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  verifyToken: vi.fn(), verifySession: vi.fn(), clearSessionCookie: vi.fn(),
  setSessionCookie: vi.fn(), createSession: vi.fn(), createDeviceToken: vi.fn(),
}));
afterEach(() => vi.resetAllMocks());

describe("сессия удалённого аккаунта", () => {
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
