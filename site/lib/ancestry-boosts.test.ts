import { describe, it, expect } from "vitest";

import {
  ANCESTRY_BOOSTS,
  ancestryBoosts,
  ancestryFreeOptions,
} from "./ancestry-boosts";
import { ancestryHpByHeritage } from "./feats-data";

const ABILITY_KEYS = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

describe("повышения характеристик от происхождения", () => {
  it("описаны все народы, у которых есть хиты предка", () => {
    for (const heritage of Object.keys(ancestryHpByHeritage)) {
      expect(ANCESTRY_BOOSTS[heritage], heritage).toBeDefined();
    }
  });

  it("каждое происхождение даёт ровно три повышения", () => {
    // Правило Core Rulebook: два фиксированных плюс свободное, либо два
    // свободных у человека. Больше трёх не даёт никто.
    for (const [heritage, boosts] of Object.entries(ANCESTRY_BOOSTS)) {
      const total = boosts.fixed.length + boosts.free;
      expect(total, heritage).toBeLessThanOrEqual(3);
      expect(total, heritage).toBeGreaterThanOrEqual(2);
    }
  });

  it("фиксированные повышения не повторяются и это настоящие характеристики", () => {
    for (const [heritage, boosts] of Object.entries(ANCESTRY_BOOSTS)) {
      expect(new Set(boosts.fixed).size, heritage).toBe(boosts.fixed.length);
      for (const key of boosts.fixed) {
        expect(ABILITY_KEYS, `${heritage}: ${key}`).toContain(key);
      }
      if (boosts.flaw) {
        expect(ABILITY_KEYS, `${heritage}: ${boosts.flaw}`).toContain(
          boosts.flaw,
        );
      }
    }
  });

  it("недостаток никогда не совпадает с повышением того же происхождения", () => {
    for (const [heritage, boosts] of Object.entries(ANCESTRY_BOOSTS)) {
      if (!boosts.flaw) continue;
      expect(boosts.fixed, heritage).not.toContain(boosts.flaw);
    }
  });

  it("у человека два свободных повышения и нет недостатка", () => {
    const human = ancestryBoosts("человек");
    expect(human.fixed).toEqual([]);
    expect(human.free).toBe(2);
    expect(human.flaw).toBeNull();
  });

  it("наследия человека повторяют человеческий набор", () => {
    for (const h of ["полуэльф", "полуорк"]) {
      expect(ancestryBoosts(h), h).toEqual(ancestryBoosts("человек"));
    }
  });

  it("контрольные точки из книги", () => {
    expect(ancestryBoosts("эльф")).toEqual({
      fixed: ["dexterity", "intelligence"],
      free: 1,
      flaw: "constitution",
    });
    expect(ancestryBoosts("дварф")).toEqual({
      fixed: ["constitution", "wisdom"],
      free: 1,
      flaw: "charisma",
    });
    // Штраф гоблина — Мудрость, а не Сила: частая ошибка переноса из PF1e.
    expect(ancestryBoosts("гоблин").flaw).toBe("wisdom");
  });

  it("незнакомое происхождение не роняет мастер повышения", () => {
    const unknown = ancestryBoosts("дракон");
    expect(unknown.free).toBe(2);
    expect(unknown.flaw).toBeNull();
  });

  it("свободное повышение нельзя вложить в уже повышенную характеристику", () => {
    const options = ancestryFreeOptions("эльф", ABILITY_KEYS);
    expect(options).not.toContain("dexterity");
    expect(options).not.toContain("intelligence");
    expect(options).toContain("strength");
    // У человека фиксированных нет — доступны все шесть.
    expect(ancestryFreeOptions("человек", ABILITY_KEYS)).toHaveLength(6);
  });
});
