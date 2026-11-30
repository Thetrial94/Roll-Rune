import { afterEach, describe, expect, it, vi } from "vitest";
import { consumeAuthAttempt, AUTH_ATTEMPTS_PER_MINUTE } from "@/lib/auth-rate-limit";
import { docClient } from "@/lib/db";

afterEach(() => vi.restoreAllMocks());

describe("bounded distributed authentication limiter", () => {
  it("shares a normalized identity across entry points and resets in the next window", async () => {
    const identity = `${crypto.randomUUID()}@example.test`;
    const now = 600_000;
    for (let i = 0; i < AUTH_ATTEMPTS_PER_MINUTE; i++) {
      expect((await consumeAuthAttempt(`email:${identity}`, now)).allowed).toBe(true);
    }
    expect(await consumeAuthAttempt(`EMAIL:${identity.toUpperCase()}`, now + 1234)).toEqual({ allowed: false, retryAfter: 59 });
    expect((await consumeAuthAttempt(`email:${identity}`, now + 60_000)).allowed).toBe(true);
  });

  it("does not exceed the limit when workers race for the last allowance", async () => {
    const identity = `email:${crypto.randomUUID()}@example.test`;
    const now = 1_200_000;
    for (let i = 0; i < AUTH_ATTEMPTS_PER_MINUTE - 1; i++) await consumeAuthAttempt(identity, now);
    const results = await Promise.all(Array.from({ length: 6 }, () => consumeAuthAttempt(identity, now)));
    expect(results.filter(result => result.allowed)).toHaveLength(1);
  });

  it("propagates storage failures without granting an attempt", async () => {
    vi.spyOn(docClient, "send").mockRejectedValue(new Error("storage unavailable"));
    await expect(consumeAuthAttempt("email:unknown@example.test")).rejects.toThrow("storage unavailable");
  });
});
