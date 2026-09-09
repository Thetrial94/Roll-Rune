import { describe, it, expect } from "vitest";
import { SPELLS } from "@/lib/magic-spells";
import { classList, allFeats, classFeatsByClass, raceFeatsByRace, raceList } from "@/lib/feats-data";
import { FEAT_EFFECTS } from "@/lib/feat-mechanics";

/**
 * Данные, до которых игрок не может дойти, — это не запас, а мусор.
 *
 * Фокус-заклинание «Похищение души» было записано на класс «оракул», которого
 * в приложении нет: в списках оно не показывалось ни одному персонажу и просто
 * лежало в наборе. Тест ловит такие записи, пока их одна, а не двадцать.
 */
describe("каждая запись достижима", () => {
  it("фокус-заклинания привязаны к существующим классам", () => {
    const orphan = SPELLS.filter((s) =>
      (s.classes ?? []).some((c) => !classList.includes(c)),
    ).map((s) => [s.id, s.classes]);
    expect(orphan).toEqual([]);
  });

  it("классовые черты привязаны к существующим классам", () => {
    expect(Object.keys(classFeatsByClass).filter((c) => !classList.includes(c))).toEqual([]);
    const orphan = allFeats
      .filter((f) => f.type === "class" && f.className && !classList.includes(f.className))
      .map((f) => f.id);
    expect(orphan).toEqual([]);
  });

  it("расовые черты привязаны к существующим народам", () => {
    const races = new Set(raceList as unknown as string[]);
    expect(Object.keys(raceFeatsByRace).filter((r) => !races.has(r))).toEqual([]);
  });

  it("реестр постоянных эффектов не ссылается на несуществующие черты", () => {
    const ids = new Set(allFeats.map((f) => f.id));
    expect(Object.keys(FEAT_EFFECTS).filter((k) => !ids.has(k))).toEqual([]);
  });

  it("у каждого класса есть черты на всех чётных уровнях", () => {
    const gaps: [string, number[]][] = [];
    for (const cls of classList) {
      const feats = classFeatsByClass[cls] ?? [];
      const missing = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].filter(
        (l) => !feats.some((f) => f.level === l),
      );
      if (missing.length) gaps.push([cls, missing]);
    }
    expect(gaps).toEqual([]);
  });
});
