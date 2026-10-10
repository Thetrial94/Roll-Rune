import { describe, it, expect } from "vitest";
import {
  DEVICE_TOKEN_DAYS,
  REFRESH_AFTER_SECONDS,
  isTokenExpired,
  needsRefresh,
  tokenExpiry,
} from "@/lib/token-refresh";

function jwt(payload: object): string {
  const b64 = (o: object) =>
    Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "HS256" })}.${b64(payload)}.подпись`;
}

describe("токен устройства", () => {
  it("живёт дольше недели: неделя убивала обмен раз в семь дней", () => {
    expect(DEVICE_TOKEN_DAYS).toBeGreaterThan(7);
  });

  it("свежий токен не меняется, суточный и старше — меняется", () => {
    const now = 1_000_000;
    expect(needsRefresh(now - 60, now)).toBe(false);
    expect(needsRefresh(now - REFRESH_AFTER_SECONDS + 1, now)).toBe(false);
    expect(needsRefresh(now - REFRESH_AFTER_SECONDS, now)).toBe(true);
    expect(needsRefresh(now - 30 * 86400, now)).toBe(true);
  });

  it("токен без отметки времени считается устаревшим и меняется", () => {
    expect(needsRefresh(undefined, 1_000_000)).toBe(true);
  });

  it("срок читается из самого токена", () => {
    expect(tokenExpiry(jwt({ exp: 1234 }))).toBe(1234);
  });

  it("не токен и токен без срока дают null, а не падение", () => {
    expect(tokenExpiry("мусор")).toBeNull();
    expect(tokenExpiry("а.б.в")).toBeNull();
    expect(tokenExpiry(jwt({ userId: "u" }))).toBeNull();
  });

  it("просрочен ровно тогда, когда срок позади", () => {
    const token = jwt({ exp: 1000 });
    expect(isTokenExpired(token, 999)).toBe(false);
    expect(isTokenExpired(token, 1000)).toBe(true);
    expect(isTokenExpired(token, 5000)).toBe(true);
  });

  it("токен без срока просроченным не считаем: решает сервер", () => {
    expect(isTokenExpired("мусор", 5000)).toBe(false);
  });

  it("настоящий случай: токен от 28 августа, срок неделя, на 10 октября мёртв", () => {
    const issued = Date.UTC(2026, 7, 28, 7, 28) / 1000;
    const token = jwt({ iat: issued, exp: issued + 7 * 86400 });
    expect(isTokenExpired(token, Date.UTC(2026, 9, 10) / 1000)).toBe(true);
    expect(isTokenExpired(token, Date.UTC(2026, 8, 1) / 1000)).toBe(false);
  });
});
