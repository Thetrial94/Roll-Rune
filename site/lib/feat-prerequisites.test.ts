import { describe, it, expect } from "vitest";

import { skillFeats, generalFeats } from "./feats-data";
import {
  ANY_SKILL,
  LORE_SKILL,
  RANK_ORDER,
  SKILL_FEAT_SKILL,
  TRADITION_SKILL,
  featRequirement,
  rankForLevel,
  skillRequirementLabel,
} from "./feat-prerequisites";

const APP_SKILLS = [
  "Акробатика",
  "Аркана",
  "Атлетика",
  "Дипломатия",
  "Запугивание",
  "Изготовление",
  "Ловкость рук",
  "Оккультизм",
  "Медицина",
  "Обман",
  "Общество",
  "Природа",
  "Религия",
  "Скрытность",
  "Спектакль",
  "Выживание",
];

describe("требования черт навыков", () => {
  it("у каждой черты навыка требование есть", () => {
    // Черта навыка без навыка — то, чего в правилах не бывает. Исключение
    // одно: «Обучение навыку» требует не навык, а Интеллект 12.
    const without = skillFeats.filter(
      (f) => !SKILL_FEAT_SKILL[f.id] && !featRequirement(f).ability,
    );
    expect(without.map((f) => f.id)).toEqual([]);
  });

  it("навык либо настоящий, либо честно помечен как выбор", () => {
    for (const [id, skill] of Object.entries(SKILL_FEAT_SKILL)) {
      const known =
        APP_SKILLS.includes(skill) ||
        skill === ANY_SKILL ||
        skill === TRADITION_SKILL ||
        skill === LORE_SKILL;
      expect(known, `${id}: ${skill}`).toBe(true);
    }
  });

  it("в таблице нет черт, которых нет в справочнике", () => {
    const ids = new Set(skillFeats.map((f) => f.id));
    const stale = Object.keys(SKILL_FEAT_SKILL).filter((id) => !ids.has(id));
    expect(stale).toEqual([]);
  });

  it("ранг растёт лестницей по уровню черты", () => {
    expect(rankForLevel(1)).toBe("trained");
    expect(rankForLevel(2)).toBe("expert");
    expect(rankForLevel(7)).toBe("master");
    expect(rankForLevel(15)).toBe("legendary");
  });

  it("лестница совпадает с требованиями, записанными в тексте черты", () => {
    // 24 черты держали требование словами внутри описания. Ранг, выведенный
    // из уровня, обязан совпадать с тем, что написано, — иначе лестница
    // выдумана, а не взята из книги.
    const RU: Record<string, string> = {
      изучено: "trained",
      эксперт: "expert",
      мастер: "master",
      легенда: "legendary",
    };
    let checked = 0;
    for (const feat of skillFeats) {
      const m = /Требование:\s*([^(]+)\(([^)]+)\)/.exec(feat.effect);
      if (!m) continue;
      const expected = RU[m[2].trim()];
      if (!expected) continue;
      checked++;
      expect(rankForLevel(feat.level), feat.id).toBe(expected);
    }
    expect(checked).toBeGreaterThanOrEqual(20);
  });

  it("требование собирается целиком", () => {
    const catFall = skillFeats.find((f) => f.id === "cat-fall")!;
    const req = featRequirement(catFall);
    expect(req.level).toBe(1);
    expect(req.skill).toEqual({ name: "Акробатика", rank: "trained" });
    expect(skillRequirementLabel(req)).toBe("Акробатика — обучен");

    const scare = skillFeats.find((f) => f.id === "scare-to-death")!;
    expect(featRequirement(scare).skill).toEqual({
      name: "Запугивание",
      rank: "legendary",
    });
  });

  it("выбор навыка не выдаётся за конкретный", () => {
    const assurance = skillFeats.find((f) => f.id === "assurance-skill")!;
    const req = featRequirement(assurance);
    expect(req.skillIsChoice).toBe(true);
    expect(skillRequirementLabel(req)).toBe("любой навык — обучен");

    const recognize = skillFeats.find((f) => f.id === "recognize-spell")!;
    expect(skillRequirementLabel(featRequirement(recognize))).toBe(
      "навык традиции — обучен",
    );
  });

  it("у классовых и расовых черт требование — класс или народ", () => {
    const req = featRequirement({
      id: "x",
      name: "x",
      englishName: "x",
      type: "class",
      level: 4,
      description: "",
      effect: "",
      className: "следопыт",
      tags: [],
    });
    expect(req.className).toBe("следопыт");
    expect(req.skill).toBeUndefined();
  });

  it("ранги сравнимы между собой", () => {
    expect(RANK_ORDER.untrained).toBeLessThan(RANK_ORDER.trained);
    expect(RANK_ORDER.expert).toBeLessThan(RANK_ORDER.master);
    expect(RANK_ORDER.master).toBeLessThan(RANK_ORDER.legendary);
  });

  it("общие черты справочник не ломают", () => {
    for (const feat of generalFeats) {
      expect(() => featRequirement(feat)).not.toThrow();
    }
  });
});
