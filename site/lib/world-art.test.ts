/**
 * Лица в справочнике мира: адрес записи → ключ набора.
 */

import { describe, expect, it } from "vitest";
import { worldArtKey, worldArtUrl } from "@/lib/world-art";
import { worldData } from "@/lib/data";

describe("справочник мира", () => {
  it("у каждой расы и каждого класса есть лицо", () => {
    for (const category of worldData) {
      if (category.id !== "races" && category.id !== "classes") continue;
      for (const entry of category.entries) {
        expect(worldArtKey(category.id, entry.slug), `${category.id}/${entry.slug}`)
          .toBeTruthy();
      }
    }
  });

  it("боги и места остаются с заглушкой: лиц у них не бывает", () => {
    expect(worldArtKey("deities", "war")).toBeNull();
    expect(worldArtKey("locations", "port-city")).toBeNull();
  });

  it("существо берёт тот же портрет, что и его фишка", () => {
    expect(worldArtKey("bestiary", "goblin")).toBe("goblin-warrior");
    expect(worldArtUrl("bestiary", "goblin")).toContain("/tokens/goblin-warrior.webp");
  });

  it("неизвестный адрес не роняет карточку", () => {
    expect(worldArtKey("races", "выдумка")).toBeNull();
    expect(worldArtUrl("races", "выдумка")).toBe("");
  });
});
