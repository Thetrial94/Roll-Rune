/**
 * Лица в справочнике мира: адрес записи → ключ набора.
 */

import { describe, expect, it } from "vitest";
import { worldArtKey, worldArtOptions, worldArtUrl } from "@/lib/world-art";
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

describe("что предлагать на замену", () => {
  it("народу — только его лица", () => {
    const options = worldArtOptions("races", "humans");
    expect(options.length).toBeGreaterThan(10);
    expect(options.every((k) => k.startsWith("folk-human"))).toBe(true);
    expect(options).toContain("folk-human");
    expect(options).toContain("folk-human-rogue");
    expect(options).toContain("folk-human-bard-2");
  });

  it("похожие имена народов не путаются", () => {
    const elves = worldArtOptions("races", "elves");
    expect(elves).toContain("folk-elf-ranger");
    expect(elves).not.toContain("folk-half-elf-ranger");
    const halfElves = worldArtOptions("races", "half-elves");
    expect(halfElves.every((k) => k.startsWith("folk-half-elf"))).toBe(true);
  });

  it("ремеслу — это же ремесло у разных народов", () => {
    const options = worldArtOptions("classes", "bard");
    expect(options).toContain("hero-bard");
    expect(options).toContain("folk-orc-bard");
    expect(options).toContain("folk-human-bard-2");
    expect(options).not.toContain("folk-orc-druid");
  });

  it("бестиарию — существа и противники, но не народы", () => {
    const options = worldArtOptions("bestiary", "lich");
    expect(options).toContain("foe-lich");
    expect(options).toContain("goblin-warrior");
    expect(options.some((k) => k.startsWith("folk-"))).toBe(false);
  });

  it("богам и местам менять нечего", () => {
    expect(worldArtOptions("deities", "war")).toHaveLength(0);
    expect(worldArtOptions("locations", "port-city")).toHaveLength(0);
  });
});
