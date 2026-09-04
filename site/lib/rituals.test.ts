import { describe, it, expect } from "vitest";

import {
  RITUALS,
  ritualById,
  ritualRanks,
  ritualSkills,
  type Ritual,
} from "./rituals";
import { SPELLS } from "./magic-spells";
import { buildSearchIndex } from "./search-index";

const SKILLS = [
  "Мистицизм",
  "Оккультизм",
  "Религия",
  "Природа",
  "Ремесло",
  "Исполнение",
  "Общество",
  "Выживание",
  "Медицина",
  "Дипломатия",
  "Запугивание",
  "Знание",
  "Атлетика",
];

describe("справочник ритуалов", () => {
  it("ритуалов достаточно, чтобы список был списком", () => {
    expect(RITUALS.length).toBeGreaterThanOrEqual(20);
  });

  it("идентификаторы не повторяются", () => {
    const ids = RITUALS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("названия не повторяются", () => {
    const names = RITUALS.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("круг у каждого от 1 до 10", () => {
    for (const r of RITUALS) {
      expect(r.rank, r.id).toBeGreaterThanOrEqual(1);
      expect(r.rank, r.id).toBeLessThanOrEqual(10);
    }
  });

  it("у каждого есть основная проверка настоящим навыком", () => {
    // Знание в PF2e — не один навык, а семейство: «Знание (военное дело)»,
    // «Знание (кулинария)». Такие записи тоже настоящие, поэтому проверяем
    // либо точное совпадение со списком навыков, либо форму «Знание (тема)».
    const lore = /^Знание \(.+\)$/;
    for (const r of RITUALS) {
      expect(r.primarySkills.length, r.id).toBeGreaterThan(0);
      for (const skill of r.primarySkills) {
        const ok = SKILLS.includes(skill) || lore.test(skill);
        expect(ok, `${r.id}: ${skill}`).toBe(true);
      }
    }
  });

  it("если помощники нужны, сказано чем они проверяются", () => {
    for (const r of RITUALS) {
      if (r.secondaryCasters > 0) {
        expect(r.secondaryChecks.length, r.id).toBeGreaterThan(0);
      } else {
        expect(r.secondaryChecks, r.id).toHaveLength(0);
      }
    }
  });

  it("проведение измеряется временем, а не действиями", () => {
    // Это и отличает ритуал от заклинания: «2 действия» здесь быть не может.
    for (const r of RITUALS) {
      expect(r.castingTime, r.id).toMatch(/час|дн|день|недел|минут/i);
    }
  });

  it("у каждого есть признак «ритуал» и короткое описание", () => {
    for (const r of RITUALS) {
      expect(r.traits, r.id).toContain("ритуал");
      expect(r.short.length, r.id).toBeGreaterThan(20);
    }
  });

  it("ритуал не подменяет заклинание: списки не пересекаются", () => {
    // Воскрешение, создание нежити и призыв — ритуалы, и в списке заклинаний
    // их быть не должно, иначе игрок подготовит воскрешение в ячейку.
    const spellNames = new Set(SPELLS.map((s) => s.name.toLowerCase()));
    for (const r of RITUALS) {
      expect(spellNames.has(r.name.toLowerCase()), r.name).toBe(false);
    }
  });

  it("то, что заказчик назвал поимённо, на месте", () => {
    const ids = RITUALS.map((r) => r.id);
    expect(ids).toContain("resurrect");
    expect(ids).toContain("create-undead");
    expect(ids).toContain("planar-ally");
    expect(ids).toContain("planar-binding");
  });

  it("поиск по идентификатору находит ритуал", () => {
    const found: Ritual | undefined = ritualById("resurrect");
    expect(found?.name).toBe("Воскрешение");
    expect(ritualById("нет-такого")).toBeUndefined();
  });

  it("круги и навыки для фильтров собираются без повторов", () => {
    const ranks = ritualRanks();
    expect(new Set(ranks).size).toBe(ranks.length);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);

    const skills = ritualSkills();
    expect(new Set(skills).size).toBe(skills.length);
    expect(skills).toContain("Религия");
  });
});

describe("ритуалы в сквозном поиске", () => {
  it("каждый ритуал попал в индекс и ведёт на свой экран", () => {
    const entries = buildSearchIndex();
    const rituals = entries.filter((e) => e.kind === "ritual");
    expect(rituals).toHaveLength(RITUALS.length);
    for (const entry of rituals) {
      expect(entry.href).toBe("/rituals");
      // Ритуал ведут по навыку, а не по классу, поэтому «своё» — всегда.
      expect(entry.mine, entry.name).toBe(true);
    }
  });
});
