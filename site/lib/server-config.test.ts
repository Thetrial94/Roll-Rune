import { afterEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { createSession, verifyToken } from "@/lib/auth";
import { docClient, resetDbAvailableCache } from "@/lib/db";
import { readRemoteConfig } from "@/lib/db-remote";

afterEach(() => { vi.unstubAllEnvs(); resetDbAvailableCache(); });

describe("production configuration fails closed", () => {
  it("does not sign production sessions with the known development secret", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "");
    await expect(createSession({ userId: "one", email: "one@test.local" })).rejects.toThrow("JWT_SECRET");
  });

  it("validates signed token claims and requires expiry", async () => {
    vi.stubEnv("JWT_SECRET", "a-secret-for-auth-regression-tests");
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const token = await new SignJWT({ userId: 123, email: "test@example.test" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(secret);
    expect(await verifyToken(token)).toBeNull();
    const noExpiry = await new SignJWT({ userId: "one", email: "test@example.test" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().sign(secret);
    expect(await verifyToken(noExpiry)).toBeNull();
    expect(await verifyToken(await createSession({ userId: "one", email: "one@test.local" }))).toMatchObject({ userId: "one" });
  });

  it("does not silently store production data in ephemeral memory", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("YDB_ENDPOINT", "");
    vi.stubEnv("ALLOW_IN_MEMORY_DB", "");
    await expect(docClient.send(new GetCommand({ TableName: "users", Key: { id: "one" } }))).rejects.toThrow("YDB_ENDPOINT");
  });

  it("rejects partially configured remote storage", () => {
    vi.stubEnv("YDB_ENDPOINT", "https://example.test");
    vi.stubEnv("YDB_ACCESS_KEY_ID", "");
    vi.stubEnv("YDB_SECRET_ACCESS_KEY", "");
    expect(() => readRemoteConfig()).toThrow("Incomplete YDB configuration");
  });
});
