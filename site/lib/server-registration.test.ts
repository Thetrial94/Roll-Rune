import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PutCommand, QueryCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/db";
import { createUser, getUserByEmail, getUserById, UserAlreadyExistsError, findOrCreateYandexUser } from "@/lib/models";
import { routeRequest, type ApiRequestContext } from "@/lib/api-core";
import { createDeviceToken } from "@/lib/auth";
import { GET } from "@/app/api/[...path]/route.server";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: vi.fn() }) }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });
const context = (): ApiRequestContext => ({ session: null, offline: false, setSession() {} });

describe("atomic email registration", () => {
  it("does not scan users when a login address is unknown", async () => {
    const send = vi.spyOn(docClient, "send");
    expect(await getUserByEmail(`${crypto.randomUUID()}@test.local`)).toBeNull();
    expect(send.mock.calls.some(([command]) => command instanceof ScanCommand)).toBe(false);
  });
  it("allows only one of concurrent registrations with the same email", async () => {
    const email = `${crypto.randomUUID()}@test.local`;
    const results = await Promise.all([
      routeRequest("POST", new URL("http://test/api/auth/register"), { email, password: "password-first" }, context()),
      routeRequest("POST", new URL("http://test/api/auth/register"), { email: email.toUpperCase(), password: "password-second" }, context()),
    ]);
    expect(results.map(result => result.status).sort()).toEqual([201, 409]);
    const winner = await getUserByEmail(email);
    expect(winner?.email).toBe(email);
    expect(winner?.authVersion).toBeTruthy();
  });

  it("retains legacy UUID accounts even when their GSI entry is not visible", async () => {
    const email = `${crypto.randomUUID()}@test.local`;
    const legacy = { id: crypto.randomUUID(), email: email.toUpperCase(), passwordHash: "legacy-hash", createdAt: new Date().toISOString() };
    await docClient.send(new PutCommand({ TableName: "users", Item: legacy }));
    const send = docClient.send.bind(docClient);
    vi.spyOn(docClient, "send").mockImplementation(command =>
      command instanceof QueryCommand ? Promise.resolve({ Items: [] }) : send(command));
    expect(await getUserByEmail(email)).toBeNull();
    await expect(createUser({ email, passwordHash: "other-hash" })).rejects.toBeInstanceOf(UserAlreadyExistsError);
    expect(await getUserById(legacy.id)).toEqual(legacy);
  });

  it("handles simultaneous OAuth first sign-ins without creating duplicate users", async () => {
    const profile = { id: "test-yandex-id", email: `${crypto.randomUUID()}@test.local` };
    const [a, b] = await Promise.all([findOrCreateYandexUser(profile), findOrCreateYandexUser(profile)]);
    expect(a.id).toBe(b.id);
    expect(a.authVersion).toBe(b.authVersion);
  });

  it("permits registration after deletion without reviving old tokens", async () => {
    vi.stubEnv("JWT_SECRET", "test-only-registration-secret");
    const email = `${crypto.randomUUID()}@test.local`;
    const original = await createUser({ email, passwordHash: "old-hash" });
    const oldToken = await createDeviceToken({ userId: original.id, email, authVersion: original.authVersion });
    const deleted = await routeRequest("DELETE", new URL("http://test/api/auth/account"), null, {
      ...context(), session: { userId: original.id, email, authVersion: original.authVersion },
    });
    expect(deleted.status).toBe(200);
    const replacement = await createUser({ email, passwordHash: "new-hash" });
    expect(replacement.id).toBe(original.id);
    expect(replacement.authVersion).not.toBe(original.authVersion);
    const rejected = await GET(new NextRequest("http://test/api/characters", { headers: { authorization: `Bearer ${oldToken}` } }));
    expect(rejected.status).toBe(401);
    const freshToken = await createDeviceToken({ userId: replacement.id, email, authVersion: replacement.authVersion });
    const accepted = await GET(new NextRequest("http://test/api/characters", { headers: { authorization: `Bearer ${freshToken}` } }));
    expect(accepted.status).toBe(200);
  });
});
