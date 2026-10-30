import { describe, it, expect } from "vitest";
import {
  type Creature,
  type Hazard,
  partyBudget,
  creatureXp,
  hazardXp,
  adjustedLevel,
  statDelta,
  eliteHpDelta,
  weakHpDelta,
  hpDelta,
  entryXp,
  encounterXp,
  classifyDifficulty,
  generateEncounters,
  TEMPLATE_LABEL,
} from "./encounter";

describe("Бюджет XP", () => {
  it("партия из 4 — базовые значения", () => {
    expect(partyBudget("trivial", 4)).toBe(40);
    expect(partyBudget("low", 4)).toBe(60);
    expect(partyBudget("moderate", 4)).toBe(80);
    expect(partyBudget("severe", 4)).toBe(120);
    expect(partyBudget("extreme", 4)).toBe(160);
  });
  it("корректировка на число игроков (>4 и <4)", () => {
    expect(partyBudget("moderate", 5)).toBe(100);
    expect(partyBudget("moderate", 6)).toBe(120);
    expect(partyBudget("moderate", 3)).toBe(60);
    expect(partyBudget("extreme", 6)).toBe(240);
    // < 4 — вычитаем (Лёгкая: коррекция 20 по книге)
    expect(partyBudget("low", 1)).toBe(0);
    expect(partyBudget("trivial", 2)).toBe(20);
  });
  it("может быть отрицательным при очень малой партии", () => {
    expect(partyBudget("trivial", 0)).toBe(0);
    // отрицательный случай (формула это допускает): Лёгкая на 0 игроков
    expect(partyBudget("low", 0)).toBe(-20);
    expect(partyBudget("trivial", 1)).toBe(10);
  });
});

describe("Цена существа по Δ", () => {
  const pl = 5;
  it("вся таблица −4..+4", () => {
    expect(creatureXp(1, pl)).toBe(10); // -4
    expect(creatureXp(2, pl)).toBe(15); // -3
    expect(creatureXp(3, pl)).toBe(20); // -2
    expect(creatureXp(4, pl)).toBe(30); // -1
    expect(creatureXp(5, pl)).toBe(40); // 0
    expect(creatureXp(6, pl)).toBe(60); // +1
    expect(creatureXp(7, pl)).toBe(80); // +2
    expect(creatureXp(8, pl)).toBe(120); // +3
    expect(creatureXp(9, pl)).toBe(160); // +4
  });
  it("Δ < −4 → 0; Δ > +4 → 160 (клауза)", () => {
    expect(creatureXp(0, pl)).toBe(0); // -5
    expect(creatureXp(10, pl)).toBe(160); // +5
  });
});

describe("Опасности", () => {
  const pl = 5;
  it("простая = 1/5 таблицы", () => {
    expect(hazardXp(1, pl, false)).toBe(2); // -4
    expect(hazardXp(5, pl, false)).toBe(8); // 0
    expect(hazardXp(9, pl, false)).toBe(32); // +4
    expect(hazardXp(0, pl, false)).toBe(0); // -5
  });
  it("сложная = как существо того же уровня", () => {
    expect(hazardXp(5, pl, true)).toBe(40);
    expect(hazardXp(7, pl, true)).toBe(80);
  });
});

describe("Elite / Weak", () => {
  it("смещение уровня и статов", () => {
    expect(adjustedLevel(5, "ELITE")).toBe(7);
    expect(adjustedLevel(5, "WEAK")).toBe(3);
    expect(adjustedLevel(5, "NONE")).toBe(5);
    expect(statDelta("ELITE")).toBe(2);
    expect(statDelta("WEAK")).toBe(-2);
    expect(statDelta("NONE")).toBe(0);
  });
  it("Elite HP по всем порогам уровня", () => {
    expect(eliteHpDelta(1)).toBe(10); // ≤1
    expect(eliteHpDelta(0)).toBe(10);
    expect(eliteHpDelta(2)).toBe(15); // 2–4
    expect(eliteHpDelta(4)).toBe(15);
    expect(eliteHpDelta(5)).toBe(20); // 5–19
    expect(eliteHpDelta(19)).toBe(20);
    expect(eliteHpDelta(20)).toBe(30); // ≥20
  });
  it("Weak HP по всем порогам уровня", () => {
    expect(weakHpDelta(1)).toBe(10); // 1–2
    expect(weakHpDelta(2)).toBe(10);
    expect(weakHpDelta(3)).toBe(15); // 3–5
    expect(weakHpDelta(5)).toBe(15);
    expect(weakHpDelta(6)).toBe(20); // 6–20
    expect(weakHpDelta(20)).toBe(20);
    expect(weakHpDelta(21)).toBe(30); // ≥21
  });
  it("hpDelta со знаком", () => {
    expect(hpDelta(3, "ELITE")).toBe(15);
    expect(hpDelta(3, "WEAK")).toBe(-15);
    expect(hpDelta(3, "NONE")).toBe(0);
  });
});

describe("XP записи и столкновения", () => {
  const goblin: Creature = { id: "gob", name: "Гоблин", level: 1, traits: ["гоблин"] };
  const pl = 3;
  it("Elite повышает уровень → дороже; Weak дешевле; count умножает", () => {
    // базово Δ=-2 → 20 XP
    expect(entryXp({ kind: "creature", creature: goblin, adjustment: "NONE", count: 1 }, pl)).toBe(20);
    // elite: level 3, Δ=0 → 40
    expect(entryXp({ kind: "creature", creature: goblin, adjustment: "ELITE", count: 1 }, pl)).toBe(40);
    // weak: level -1 → Δ=-4 → 10
    expect(entryXp({ kind: "creature", creature: goblin, adjustment: "WEAK", count: 1 }, pl)).toBe(10);
    // count 3
    expect(entryXp({ kind: "creature", creature: goblin, adjustment: "NONE", count: 3 }, pl)).toBe(60);
  });
  it("hazard entry и суммарный XP", () => {
    const hz: Hazard = { id: "trap", name: "Ловушка", level: 3, complex: false };
    const total = encounterXp(
      [
        { kind: "creature", creature: goblin, adjustment: "NONE", count: 2 },
        { kind: "hazard", hazard: hz },
      ],
      pl
    );
    expect(total).toBe(20 * 2 + hazardXp(3, pl, false)); // 40 + 8 = 48
  });
});

describe("Классификация сложности", () => {
  it("по фактическому XP", () => {
    expect(classifyDifficulty(40, 4)).toBe("trivial");
    expect(classifyDifficulty(60, 4)).toBe("low");
    expect(classifyDifficulty(80, 4)).toBe("moderate");
    expect(classifyDifficulty(120, 4)).toBe("severe");
    expect(classifyDifficulty(200, 4)).toBe("extreme");
    expect(classifyDifficulty(50, 4)).toBe("trivial"); // между trivial и low
  });
});

describe("Генератор столкновений", () => {
  const pl = 5;
  const pool: Creature[] = [
    { id: "boss1", name: "Огр-вожак", level: 7, traits: ["великан"], environments: ["горы"], role: "boss" },
    { id: "boss2", name: "Тролль", level: 8, traits: ["великан"], environments: ["горы"] },
    { id: "duo1", name: "Наёмник", level: 5, traits: ["человек"], environments: ["город"] },
    { id: "duo2", name: "Разбойник", level: 6, traits: ["человек"], environments: ["город"] },
    { id: "min1", name: "Гоблин", level: 1, traits: ["гоблин"], environments: ["горы"] },
    { id: "min2", name: "Кобольд", level: 2, traits: ["кобольд"], environments: ["горы"] },
    { id: "min3", name: "Волк", level: 3, traits: ["зверь"], environments: ["горы"] },
  ];
  const hazards: Hazard[] = [{ id: "pit", name: "Яма", level: 4, complex: false }];

  it("возвращает несколько вариантов с корректным бюджетом", () => {
    const res = generateEncounters({ partyLevel: pl, partySize: 4, difficulty: "moderate", pool, hazards });
    expect(res.length).toBeGreaterThanOrEqual(1);
    for (const v of res) {
      expect(v.budget).toBe(partyBudget("moderate", 4));
      expect(v.totalXp).toBe(encounterXp(v.entries, pl));
      expect(v.entries.length).toBeGreaterThan(0);
    }
  });

  it("не превышает бюджет даже у фиксированных шаблонов и опасностей", () => {
    for (const difficulty of ["trivial", "low", "moderate", "severe", "extreme"] as const) {
      for (const partySize of [1, 2, 4, 6, 8]) {
        for (const random of [0.01, 0.5, 0.99]) {
          const res = generateEncounters({ partyLevel: pl, partySize, difficulty, pool, hazards, rng: () => random });
          for (const v of res) expect(v.totalXp).toBeLessThanOrEqual(Math.max(0, v.budget));
        }
      }
    }
  });

  it("BOSS-вариант содержит существо Δ +2..+3", () => {
    const res = generateEncounters({ partyLevel: pl, partySize: 4, difficulty: "severe", pool, hazards });
    const boss = res.find((v) => v.template === "BOSS");
    expect(boss).toBeTruthy();
    const hasBigCreature = boss!.entries.some(
      (e) => e.kind === "creature" && e.creature.level - pl >= 2
    );
    expect(hasBigCreature).toBe(true);
  });

  it("MIXED может включать опасность", () => {
    const res = generateEncounters({ partyLevel: pl, partySize: 4, difficulty: "moderate", pool, hazards });
    const mixed = res.find((v) => v.template === "MIXED");
    // не гарантируем всегда, но структура допускает hazard-запись
    if (mixed) expect(mixed.entries.every((e) => e.kind === "creature" || e.kind === "hazard")).toBe(true);
  });

  it("нехватка существ под фильтры → частичный результат с предупреждением, без падения", () => {
    const res = generateEncounters({
      partyLevel: pl,
      partySize: 4,
      difficulty: "moderate",
      pool: [],
      filters: { environment: "пустыня" },
    });
    expect(res.length).toBeGreaterThanOrEqual(1);
    expect(res.some((v) => v.warning)).toBe(true);
  });

  it("фильтр по трейтам: и отбор, и провал", () => {
    const ok = generateEncounters({
      partyLevel: pl, partySize: 4, difficulty: "moderate", pool, filters: { traits: ["гоблин"] },
    });
    for (const v of ok) for (const e of v.entries) {
      if (e.kind === "creature") expect(e.creature.traits).toContain("гоблин");
    }
    const fail = generateEncounters({
      partyLevel: pl, partySize: 4, difficulty: "moderate", pool, filters: { traits: ["дракон"] },
    });
    expect(fail.some((v) => v.warning)).toBe(true);
  });

  it("MIXED добавляет опасность, когда существ в диапазоне нет", () => {
    // пул только с миньонами (Δ −4..−2): для MIXED (Δ −1..+1) существ нет,
    // поэтому добавляется простая опасность.
    const minionsOnly: Creature[] = [
      { id: "m1", name: "Гоблин", level: 1, traits: ["гоблин"] },
      { id: "m2", name: "Кобольд", level: 2, traits: ["кобольд"] },
    ];
    const res = generateEncounters({
      partyLevel: pl, partySize: 4, difficulty: "moderate", pool: minionsOnly, hazards,
    });
    const mixed = res.find((v) => v.template === "MIXED");
    expect(mixed?.entries.some((e) => e.kind === "hazard")).toBe(true);
  });

  it("фильтр по окружению отсеивает неподходящих", () => {
    const res = generateEncounters({
      partyLevel: pl,
      partySize: 4,
      difficulty: "moderate",
      pool,
      filters: { environment: "город" },
    });
    for (const v of res) {
      for (const e of v.entries) {
        if (e.kind === "creature") {
          expect(e.creature.environments).toContain("город");
        }
      }
    }
  });
  it("каждое нажатие даёт другой состав", () => {
    // Пул из нескольких равноценных существ: генератор обязан их перебирать,
    // а не выдавать раз за разом одного и того же «самого дорогого».
    const wide: Creature[] = Array.from({ length: 8 }, (_, i) => ({
      id: `m${i}`,
      name: `Существо ${i}`,
      level: pl - 2,
      traits: ["зверь"],
    }));
    const seen = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      const res = generateEncounters({
        partyLevel: pl,
        partySize: 4,
        difficulty: "moderate",
        pool: wide,
      });
      const troop = res.find((v) => v.template === "TROOP");
      seen.add(
        (troop?.entries ?? [])
          .map((e) => (e.kind === "creature" ? `${e.count}×${e.creature.id}` : "hz"))
          .join("+"),
      );
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it("с тем же источником случайности состав повторяется", () => {
    const rng = (seed: number) => {
      let v = seed;
      return () => {
        v = (v * 16807) % 2147483647;
        return (v - 1) / 2147483646;
      };
    };
    const shape = () =>
      JSON.stringify(
        generateEncounters({
          partyLevel: pl,
          partySize: 4,
          difficulty: "moderate",
          pool,
          hazards,
          rng: rng(2026),
        }).map((v) => v.entries.map((e) => (e.kind === "creature" ? e.creature.id : e.hazard.id))),
      );
    expect(shape()).toBe(shape());
  });

  it("фильтр «кто нападает» пропускает любого с этой чертой", () => {
    const res = generateEncounters({
      partyLevel: pl,
      partySize: 4,
      difficulty: "moderate",
      pool,
      filters: { traitsAny: ["гоблин", "кобольд"] },
    });
    for (const v of res) {
      for (const e of v.entries) {
        if (e.kind !== "creature") continue;
        expect(
          e.creature.traits.includes("гоблин") || e.creature.traits.includes("кобольд"),
        ).toBe(true);
      }
    }
  });

  it("у каждого шаблона есть русская подпись", () => {
    const res = generateEncounters({
      partyLevel: pl, partySize: 4, difficulty: "moderate", pool, hazards,
    });
    for (const v of res) {
      expect(TEMPLATE_LABEL[v.template]?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it("одинаковые существа складываются в одну запись со счётчиком", () => {
    const one: Creature[] = [
      { id: "solo", name: "Волк", level: pl - 3, traits: ["зверь"] },
    ];
    const res = generateEncounters({
      partyLevel: pl, partySize: 6, difficulty: "severe", pool: one,
    });
    const troop = res.find((v) => v.template === "TROOP");
    expect(troop!.entries).toHaveLength(1);
    const first = troop!.entries[0];
    expect(first.kind === "creature" && first.count).toBeGreaterThan(1);
  });
});
