import { describe, it, expect } from "vitest";
import {
  getCharacterProficiencies,
  getClassSaveProficiencies,
} from "@/lib/class-proficiencies";
import { computeSave, saveBreakdown } from "@/lib/combat-calc";
import type { Pf2eCharacter } from "@/lib/models";

/** Воин: Воля тренирована на 1, эксперт с 3, мастера по таблице нет вовсе. */
const fighter = (over: Partial<Pf2eCharacter> = {}) =>
  ({
    level: 5,
    characterClass: "воин",
    constitution: 12,
    dexterity: 14,
    wisdom: 12,
    fortitude: 0, fortitudeItem: 0, fortitudeTemp: 0,
    reflex: 0, reflexItem: 0, reflexTemp: 0,
    will: 0, willItem: 0, willTemp: 0,
    feats: [],
    ...over,
  }) as unknown as Pf2eCharacter;

describe("«Острый ум» поднимает выбранную защиту", () => {
  it("без черты ничего не меняется", () => {
    expect(getCharacterProficiencies(fighter()).will).toBe("expert");
    expect(getCharacterProficiencies(fighter({ level: 1 })).will).toBe("trained");
  });

  it("черта без выбора ничего не даёт", () => {
    const c = fighter({ level: 1, feats: ["canny-acumen"] });
    expect(getCharacterProficiencies(c).will).toBe("trained");
  });

  it("выбранная защита становится экспертной", () => {
    const c = fighter({
      level: 1,
      feats: ["canny-acumen"],
      featChoices: { "canny-acumen": "will" },
    });
    expect(getCharacterProficiencies(c).will).toBe("expert");
    // остальные дорожки не трогаются
    expect(getCharacterProficiencies(c).fortitude).toBe("expert");
    expect(getCharacterProficiencies(c).reflex).toBe("expert");
  });

  it("с 17 уровня — мастер", () => {
    const c = fighter({
      level: 17,
      feats: ["canny-acumen"],
      featChoices: { "canny-acumen": "will" },
    });
    expect(getCharacterProficiencies(c).will).toBe("master");
  });

  it("ранг по классу никогда не опускается", () => {
    // Воин на 15: Реакция уже мастер по таблице, черта не должна её понизить.
    const c = fighter({
      level: 15,
      feats: ["canny-acumen"],
      featChoices: { "canny-acumen": "reflex" },
    });
    expect(getClassSaveProficiencies("воин", 15, null).reflex).toBe("master");
    expect(getCharacterProficiencies(c).reflex).toBe("master");
  });

  it("выбор доходит до числа спасброска", () => {
    const plain = fighter({ level: 1 });
    const canny = fighter({
      level: 1,
      feats: ["canny-acumen"],
      featChoices: { "canny-acumen": "will" },
    });
    expect(computeSave(canny, "will") - computeSave(plain, "will")).toBe(2);
    expect(saveBreakdown(canny, "will").rank).toBe("expert");
  });

  it("Внимание тоже можно выбрать", () => {
    const c = fighter({
      level: 3,
      characterClass: "волшебник",
      feats: ["canny-acumen"],
      featChoices: { "canny-acumen": "perception" },
    });
    expect(getClassSaveProficiencies("волшебник", 3, null).perception).toBe("trained");
    expect(getCharacterProficiencies(c).perception).toBe("expert");
  });

  it("мусор в выборе игнорируется", () => {
    const c = fighter({
      level: 1,
      feats: ["canny-acumen"],
      featChoices: { "canny-acumen": "classDc" },
    });
    expect(getCharacterProficiencies(c).classDc).toBe("trained");
  });
});
