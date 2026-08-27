import { describe, it, expect } from "vitest";
import {
  baseNameOf,
  findCreature,
  hasStatblock,
  statblockFor,
  adjustmentOf,
  adjustmentHint,
  signedValue,
} from "@/lib/creature-statblock";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import type { Combatant } from "@/lib/tracker";

function combatant(patch: Partial<Combatant> = {}): Combatant {
  return {
    id: "cr1",
    baseName: "Питон",
    name: "Питон 1",
    kind: "creature",
    initiative: 12,
    hp: 20,
    hpMax: 20,
    conditions: [],
    dead: false,
    level: 1,
    ...patch,
  };
}

describe("поиск записи бестиария", () => {
  it("номер в имени отбрасывается", () => {
    expect(baseNameOf("Гоблин-воин 12")).toBe("Гоблин-воин");
    expect(baseNameOf("Питон")).toBe("Питон");
  });

  it("находит по идентификатору", () => {
    expect(findCreature("python", "что угодно")?.name).toBe("Питон");
  });

  it("находит по названию, когда идентификатора нет", () => {
    expect(findCreature(undefined, "Гоблин-воин 3")?.id).toBe("goblin-warrior");
  });

  it("незнакомое существо не находится", () => {
    expect(findCreature(undefined, "Дракон из головы мастера")).toBeNull();
  });

  it("у игрока статблока нет", () => {
    expect(statblockFor(combatant({ kind: "player" }))).toBeNull();
  });

  it("у существа из бестиария статблок есть", () => {
    const creature = statblockFor(combatant({ creatureId: "python" }));
    expect(creature?.strikes?.[0].name).toBe("Челюсти");
  });

  it("запись без ударов и спасбросков статблоком не считается", () => {
    expect(hasStatblock({ id: "x", name: "X", level: 1, traits: [] })).toBe(
      false,
    );
  });
});

describe("подстройка столкновения", () => {
  it("уровень выше книжного — существо элитное", () => {
    const creature = findCreature("python", "Питон");
    expect(adjustmentOf(combatant({ level: 2 }), creature)).toBe("elite");
  });

  it("уровень ниже книжного — ослабленное", () => {
    const creature = findCreature("python", "Питон");
    expect(adjustmentOf(combatant({ level: 0 }), creature)).toBe("weak");
  });

  it("совпадение уровней подстройкой не считается", () => {
    const creature = findCreature("python", "Питон");
    expect(adjustmentOf(combatant({ level: 1 }), creature)).toBeNull();
  });

  it("подсказка объясняет поправку", () => {
    expect(adjustmentHint("elite")).toContain("на 2 выше");
    expect(adjustmentHint("weak")).toContain("на 2 ниже");
    expect(adjustmentHint(null)).toBeNull();
  });

  it("знак модификатора ставится по правилам", () => {
    expect(signedValue(3)).toBe("+3");
    expect(signedValue(0)).toBe("+0");
    expect(signedValue(-2)).toBe("−2");
  });
});

describe("полнота статблоков бестиария", () => {
  it("у каждого существа есть спасброски и источник", () => {
    const missing = BESTIARY_CREATURES.filter(
      (c) => !c.saves || !c.source,
    ).map((c) => c.id);
    expect(missing).toEqual([]);
  });

  it("у каждого существа есть либо удары, либо способности", () => {
    const empty = BESTIARY_CREATURES.filter(
      (c) =>
        (c.strikes?.length ?? 0) === 0 && (c.abilities?.length ?? 0) === 0,
    ).map((c) => c.id);
    expect(empty).toEqual([]);
  });

  it("кости урона записаны по-русски, а не латиницей", () => {
    // Удар без урона бывает по правилам (язык боггарда только хватает),
    // поэтому проверяем не наличие числа, а запись костей.
    const bad: string[] = [];
    for (const c of BESTIARY_CREATURES) {
      for (const s of c.strikes ?? []) {
        if (/\dd\d/.test(s.damage) || !s.damage.trim()) {
          bad.push(`${c.id}: ${s.damage}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("бонусы ударов правдоподобны для уровня", () => {
    const bad: string[] = [];
    for (const c of BESTIARY_CREATURES) {
      for (const s of c.strikes ?? []) {
        if (s.bonus < 0 || s.bonus > 60) bad.push(`${c.id}: ${s.bonus}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("у способностей есть и название, и текст", () => {
    const bad: string[] = [];
    for (const c of BESTIARY_CREATURES) {
      for (const a of c.abilities ?? []) {
        if (!a.name.trim() || a.text.trim().length < 10) bad.push(c.id);
      }
    }
    expect(bad).toEqual([]);
  });

  it("названия способностей несут английский оригинал в скобках", () => {
    const withEnglish = BESTIARY_CREATURES.flatMap((c) => c.abilities ?? [])
      .filter((a) => /\([A-Za-z]/.test(a.name)).length;
    const total = BESTIARY_CREATURES.flatMap((c) => c.abilities ?? []).length;
    expect(total).toBeGreaterThan(30);
    expect(withEnglish / total).toBeGreaterThan(0.8);
  });
});
