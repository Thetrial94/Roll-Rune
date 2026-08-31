/**
 * Свой выбор лиц для справочника мира.
 */

import { describe, expect, it, beforeEach } from "vitest";
import {
  parseChoices,
  readChoices,
  setWorldArt,
  worldArtAddress,
  WORLD_ART_KEY,
} from "@/lib/world-art-store";
import { SYNC_KEYS } from "@/lib/sync-core";

// Выбор живёт в браузере: в тестах хватает хранилища на объекте.
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
  dispatchEvent: () => true,
};

describe("выбор лиц в справочнике", () => {
  beforeEach(() => {
    store.clear();
  });

  it("адрес записи складывается из раздела и адреса", () => {
    expect(worldArtAddress("races", "humans")).toBe("races/humans");
  });

  it("выбор сохраняется и читается", () => {
    setWorldArt("races", "humans", "folk-human-rogue");
    expect(readChoices()["races/humans"]).toBe("folk-human-rogue");
  });

  it("null возвращает запись к подбору по умолчанию", () => {
    setWorldArt("races", "humans", "folk-human-rogue");
    setWorldArt("races", "humans", null);
    expect(readChoices()["races/humans"]).toBeUndefined();
  });

  it("чужие записи не задеваются", () => {
    setWorldArt("races", "humans", "folk-human-rogue");
    setWorldArt("classes", "bard", "hero-bard");
    setWorldArt("races", "humans", null);
    expect(readChoices()).toEqual({ "classes/bard": "hero-bard" });
  });

  it("мусор в хранилище не роняет чтение", () => {
    store.set(WORLD_ART_KEY, "не json");
    expect(readChoices()).toEqual({});
    expect(parseChoices('["массив"]')).toEqual({});
    expect(parseChoices('{"races/humans": 5}')).toEqual({});
  });

  it("выбор ездит между устройствами", () => {
    expect(SYNC_KEYS).toContain("rnr-world-art");
  });
});
