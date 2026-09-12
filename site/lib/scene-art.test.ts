import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  SCENE_ART_KEYS,
  hasSceneArt,
  sceneArtKey,
  sceneArtUrl,
} from "@/lib/scene-art";
import { worldArtUrl } from "@/lib/world-art";
import { worldData } from "@/lib/data";

const locationSlugs = (): string[] =>
  worldData.find((c) => c.id === "locations")?.entries.map((e) => e.slug) ?? [];

/**
 * У мест картинка — вид, а не лицо: рамка карточки 3:2, и портрет фишки в неё
 * не годится. Набор поэтому отдельный, и держать его надо в согласии с тремя
 * местами сразу: адресами записей, скриптом подготовки и промптами.
 */
describe("виды мест", () => {
  it("в справочнике двенадцать мест", () => {
    expect(locationSlugs()).toHaveLength(12);
  });

  it("скрипт подготовки знает ровно те же адреса", () => {
    const script = readFileSync("scripts/prepare-scenes.py", "utf8");
    const block = script.slice(script.indexOf("KNOWN = {"), script.indexOf("}", script.indexOf("KNOWN = {")));
    const known = [...block.matchAll(/"([a-z-]+)"/g)].map((m) => m[1]).sort();
    expect(known).toEqual([...locationSlugs()].sort());
  });

  it("на каждое место написан промпт", () => {
    const doc = readFileSync("../docs/SCENE-PROMPTS-LOCATIONS.md", "utf8");
    const missing = locationSlugs().filter((slug) => !doc.includes(`\`${slug}\``));
    expect(missing).toEqual([]);
  });

  it("у каждого места есть вид", () => {
    // Набор наполнен 12 сентября, и проверка с этого дня строгая. До того она
    // сверялась с самим набором («есть картинка — есть ключ») и была верна при
    // любом его содержимом, в том числе пустом: место без вида она пропускала.
    const без = locationSlugs().filter((slug) => !hasSceneArt(slug));
    expect(без, "место без вида — карточка покажет заглушку").toEqual([]);
    expect(SCENE_ART_KEYS).toHaveLength(12);
  });

  it("ключ вида есть только у мест", () => {
    for (const slug of locationSlugs()) {
      expect(sceneArtKey("locations", slug)).toBe(slug);
    }
    expect(sceneArtKey("races", "humans")).toBeNull();
    expect(sceneArtKey("classes", "fighter")).toBeNull();
    expect(sceneArtKey("bestiary", "goblin")).toBeNull();
  });

  it("в наборе не лежит ничего постороннего", () => {
    const slugs = new Set(locationSlugs());
    expect(SCENE_ART_KEYS.filter((k) => !slugs.has(k))).toEqual([]);
  });

  it("адрес вида отличается от адреса портрета", () => {
    expect(sceneArtUrl("port-city")).toBe("/scenes/port-city.webp");
    expect(sceneArtUrl("такого-места-нет")).toBe("");
  });

  it("места не подхватывают чужой портрет", () => {
    // «Портового города» в наборе лиц нет и быть не должно: место берёт вид из
    // своего набора или не берёт ничего.
    for (const slug of locationSlugs()) {
      expect(worldArtUrl("locations", slug)).toBe(`/scenes/${slug}.webp`);
    }
  });

  it("портреты по-прежнему приходят из набора лиц", () => {
    expect(worldArtUrl("races", "humans")).toContain("/tokens/");
  });
});
