/**
 * Стол на устройстве: где хранятся код и адрес, и как часто уходят правки.
 */

import { describe, expect, it, beforeEach } from "vitest";
import {
  GUEST_KEY,
  HOST_KEY,
  PUBLISH_GAP_MS,
  loadGuest,
  loadHost,
  publishDelay,
  saveGuest,
  saveHost,
} from "@/lib/table-client";
import { DEFAULT_SERVER_URL } from "@/lib/server-link";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

beforeEach(() => {
  (globalThis as { window?: unknown }).window = { localStorage: memoryStorage() };
});

describe("пауза между отправками", () => {
  it("первая правка уходит сразу", () => {
    expect(publishDelay(null, 1000)).toBe(0);
  });

  it("сразу после отправки следующая ждёт", () => {
    expect(publishDelay(1000, 1000)).toBe(PUBLISH_GAP_MS);
    expect(publishDelay(1000, 2000, 3000)).toBe(2000);
  });

  it("после паузы правки снова уходят без задержки", () => {
    expect(publishDelay(1000, 9000)).toBe(0);
  });
});

describe("память устройства", () => {
  it("стол мастера переживает перезапуск", () => {
    saveHost({ code: "K7QX2M", mapId: "m1", at: "2026-08-10T12:00:00.000Z" });
    expect(loadHost()?.code).toBe("K7QX2M");
    saveHost(null);
    expect(loadHost()).toBeNull();
  });

  it("испорченная запись не мешает открыть стол заново", () => {
    window.localStorage.setItem(HOST_KEY, "не json");
    expect(loadHost()).toBeNull();
    window.localStorage.setItem(GUEST_KEY, JSON.stringify({ code: "нет" }));
    expect(loadGuest()).toBeNull();
  });

  it("игроку без адреса подставляется общий сервер", () => {
    window.localStorage.setItem(GUEST_KEY, JSON.stringify({ code: "K7QX2M" }));
    expect(loadGuest()).toEqual({ code: "K7QX2M", url: DEFAULT_SERVER_URL });
  });

  it("код игрока запоминается как есть, а адрес приводится к виду ссылки", () => {
    saveGuest({ code: "K7QX2M", url: "example.org" });
    expect(loadGuest()?.url).toBe("https://example.org");
  });
});
