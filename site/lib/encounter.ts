/**
 * Движок генератора боевых столкновений (Second Edition).
 *
 * Данные существ приходят извне (пул), таблицы бюджета/цены — константы.
 * Значения помечены `// verify against GM Core` и подлежат сверке с книгой
 * перед релизом.
 */

export type Difficulty = "trivial" | "low" | "moderate" | "severe" | "extreme";
export type AdjustmentFlag = "NONE" | "ELITE" | "WEAK";

/** Бюджет XP на партию из 4 персонажей + корректировка на 1 игрока. */
export const XP_BUDGET: Record<Difficulty, { base: number; perPlayer: number }> =
  {
    // Сверено с книгой (pf2.ru «Боевые сцены»/GM Core). Внимание: у «Лёгкой»
    // коррекция на игрока = 20 (в ТЗ ошибочно стояло 15).
    trivial: { base: 40, perPlayer: 10 },
    low: { base: 60, perPlayer: 20 },
    moderate: { base: 80, perPlayer: 20 },
    severe: { base: 120, perPlayer: 30 },
    extreme: { base: 160, perPlayer: 40 },
  };

/** Порядок сложностей по возрастанию (для определения попадания). */
export const DIFFICULTY_ORDER: Difficulty[] = [
  "trivial",
  "low",
  "moderate",
  "severe",
  "extreme",
];

/**
 * Итоговый бюджет = базовый + корректировка × (числоИгроков − 4).
 * Может быть отрицательным при числе игроков < 4.
 */
export function partyBudget(difficulty: Difficulty, partySize: number): number {
  const { base, perPlayer } = XP_BUDGET[difficulty];
  return base + perPlayer * (partySize - 4);
}

/** Цена существа в XP по разнице уровней (существо − партия). */
export const CREATURE_XP_BY_DELTA: Record<number, number> = {
  [-4]: 10, // verify against GM Core
  [-3]: 15,
  [-2]: 20,
  [-1]: 30,
  [0]: 40,
  [1]: 60,
  [2]: 80,
  [3]: 120,
  [4]: 160,
};

/** Цена простой опасности (1/5 от существа того же Δ). */
export const SIMPLE_HAZARD_XP_BY_DELTA: Record<number, number> = {
  [-4]: 2,
  [-3]: 3,
  [-2]: 4,
  [-1]: 6,
  [0]: 8,
  [1]: 12,
  [2]: 16,
  [3]: 24,
  [4]: 32,
};

/** Клауза Δ в диапазон таблицы [−4..+4]. */
function clampDelta(delta: number): number {
  if (delta > 4) return 4;
  if (delta < -4) return -4;
  return delta;
}

/**
 * XP существа для партии. Δ < −4 → 0 (не предлагается генератором, только как
 * «декорация»). Δ > +4 считается как +4 (крайне опасно).
 */
export function creatureXp(creatureLevel: number, partyLevel: number): number {
  const delta = creatureLevel - partyLevel;
  if (delta < -4) return 0;
  return CREATURE_XP_BY_DELTA[clampDelta(delta)];
}

/** XP опасности: сложная — как существо того же уровня; простая — 1/5. */
export function hazardXp(
  hazardLevel: number,
  partyLevel: number,
  complex: boolean
): number {
  const delta = hazardLevel - partyLevel;
  if (complex) return creatureXp(hazardLevel, partyLevel);
  if (delta < -4) return 0;
  return SIMPLE_HAZARD_XP_BY_DELTA[clampDelta(delta)];
}

/* ------------------------------------------------------------------ */
/* Elite / Weak                                                        */
/* ------------------------------------------------------------------ */

/** Смещение уровня: Elite +2, Weak −2. */
export function adjustedLevel(baseLevel: number, flag: AdjustmentFlag): number {
  if (flag === "ELITE") return baseLevel + 2;
  if (flag === "WEAK") return baseLevel - 2;
  return baseLevel;
}

/** Смещение к AC/спасброскам/атакам/DC/Perception/навыкам/урону. */
export function statDelta(flag: AdjustmentFlag): number {
  if (flag === "ELITE") return 2;
  if (flag === "WEAK") return -2;
  return 0;
}

/** Бонус хитов Elite по БАЗОВОМУ уровню существа. */
export function eliteHpDelta(baseLevel: number): number {
  if (baseLevel <= 1) return 10; // verify against GM Core
  if (baseLevel <= 4) return 15;
  if (baseLevel <= 19) return 20;
  return 30;
}

/** Штраф хитов Weak (положительная величина) по БАЗОВОМУ уровню. */
export function weakHpDelta(baseLevel: number): number {
  if (baseLevel <= 2) return 10; // verify against GM Core
  if (baseLevel <= 5) return 15;
  if (baseLevel <= 20) return 20;
  return 30;
}

/** Итоговое смещение хитов с учётом флага (Elite +, Weak −, None 0). */
export function hpDelta(baseLevel: number, flag: AdjustmentFlag): number {
  if (flag === "ELITE") return eliteHpDelta(baseLevel);
  if (flag === "WEAK") return -weakHpDelta(baseLevel);
  return 0;
}

/* ------------------------------------------------------------------ */
/* Существа, опасности, участники столкновения                        */
/* ------------------------------------------------------------------ */

/** Удар существа: то, чем оно бьёт, и чем это грозит. */
export interface CreatureStrike {
  name: string;
  bonus: number;
  /** Вид «2к8+7 рубящий». */
  damage: string;
  traits?: string;
}

/** Способность существа: короткое изложение механики своими словами. */
export interface CreatureAbility {
  name: string;
  text: string;
}

export interface CreatureSkill {
  name: string;
  value: number;
}

export interface Creature {
  id: string;
  name: string;
  level: number;
  traits: string[];
  environments?: string[];
  role?: string;
  /** Базовые статы (для трекера/статблока), опционально. */
  hp?: number;
  ac?: number;
  perception?: number;
  speed?: number;
  /* --- Статблок: то, что мастеру приходилось искать в книге --- */
  saves?: { fortitude: number; reflex: number; will: number };
  strikes?: CreatureStrike[];
  abilities?: CreatureAbility[];
  skills?: CreatureSkill[];
  immunities?: string;
  resistances?: string;
  weaknesses?: string;
  languages?: string;
  /** Откуда сверено — «AoN 3201». */
  source?: string;
  /** Замечание составителя: расхождения, отряды, редкие случаи. */
  note?: string;
}

export interface Hazard {
  id: string;
  name: string;
  level: number;
  complex: boolean;
}

export interface EncounterCreatureEntry {
  kind: "creature";
  creature: Creature;
  adjustment: AdjustmentFlag;
  /** Количество одинаковых существ (миньоны/труппа). */
  count: number;
}

export interface EncounterHazardEntry {
  kind: "hazard";
  hazard: Hazard;
}

export type EncounterEntry = EncounterCreatureEntry | EncounterHazardEntry;

/** XP одной записи столкновения с учётом Elite/Weak и количества. */
export function entryXp(entry: EncounterEntry, partyLevel: number): number {
  if (entry.kind === "hazard") {
    return hazardXp(entry.hazard.level, partyLevel, entry.hazard.complex);
  }
  const lvl = adjustedLevel(entry.creature.level, entry.adjustment);
  return creatureXp(lvl, partyLevel) * entry.count;
}

/** Суммарный XP столкновения. */
export function encounterXp(
  entries: EncounterEntry[],
  partyLevel: number
): number {
  return entries.reduce((sum, e) => sum + entryXp(e, partyLevel), 0);
}

/** Определяет ближайшую сложность по фактическому XP относительно партии. */
export function classifyDifficulty(
  totalXp: number,
  partySize: number
): Difficulty {
  let result: Difficulty = "trivial";
  for (const d of DIFFICULTY_ORDER) {
    if (totalXp >= partyBudget(d, partySize)) result = d;
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Шаблоны состава и генерация                                        */
/* ------------------------------------------------------------------ */

export type TemplateKind =
  | "BOSS"
  | "DUO"
  | "TROOP"
  | "BOSS_AND_LIEUTENANTS"
  | "MIXED";

export interface GenerationFilters {
  traits?: string[];
  environment?: string;
  role?: string;
}

export interface GenerationInput {
  partyLevel: number;
  partySize: number;
  difficulty: Difficulty;
  pool: Creature[];
  hazards?: Hazard[];
  filters?: GenerationFilters;
}

export interface GeneratedEncounter {
  template: TemplateKind;
  entries: EncounterEntry[];
  totalXp: number;
  budget: number;
  matchesDifficulty: boolean;
  xpReward: number;
  /** Не хватило существ под фильтры/шаблон — частичный результат. */
  warning?: string;
}

function passesFilters(c: Creature, f?: GenerationFilters): boolean {
  if (!f) return true;
  if (f.role && c.role !== f.role) return false;
  if (f.environment && !(c.environments ?? []).includes(f.environment))
    return false;
  if (f.traits && f.traits.length > 0) {
    const set = new Set(c.traits);
    if (!f.traits.every((t) => set.has(t))) return false;
  }
  return true;
}

/** Существа пула в диапазоне Δ, отсортированные по убыванию уровня. */
function candidatesInDelta(
  pool: Creature[],
  partyLevel: number,
  minDelta: number,
  maxDelta: number,
  f?: GenerationFilters
): Creature[] {
  return pool
    .filter((c) => passesFilters(c, f))
    .filter((c) => {
      const d = c.level - partyLevel;
      return d >= minDelta && d <= maxDelta;
    })
    .sort((a, b) => b.level - a.level);
}

interface Slot {
  minDelta: number;
  maxDelta: number;
  /** Точное число существ, либо undefined для «добора мелочью». */
  count?: number;
}

const TEMPLATES: Record<TemplateKind, Slot[]> = {
  BOSS: [
    { minDelta: 2, maxDelta: 3, count: 1 },
    { minDelta: -4, maxDelta: -2 },
  ],
  DUO: [{ minDelta: 0, maxDelta: 1, count: 2 }],
  TROOP: [{ minDelta: -4, maxDelta: -2 }],
  BOSS_AND_LIEUTENANTS: [
    { minDelta: 2, maxDelta: 2, count: 1 },
    { minDelta: -1, maxDelta: -1, count: 2 },
  ],
  MIXED: [{ minDelta: -1, maxDelta: 1 }],
};

/** Генерация одного варианта под конкретный шаблон. */
function buildTemplate(
  kind: TemplateKind,
  input: GenerationInput,
  budget: number
): GeneratedEncounter {
  const { partyLevel, partySize, pool, filters, hazards } = input;
  const entries: EncounterEntry[] = [];
  let remaining = budget;
  let warning: string | undefined;

  const addCreature = (c: Creature, count = 1) => {
    entries.push({ kind: "creature", creature: c, adjustment: "NONE", count });
    remaining -= creatureXp(c.level, partyLevel) * count;
  };

  for (const slot of TEMPLATES[kind]) {
    const cands = candidatesInDelta(
      pool,
      partyLevel,
      slot.minDelta,
      slot.maxDelta,
      filters
    );
    if (slot.count !== undefined) {
      // Точный слот: берём самого «дорогого», влезающего в остаток.
      let placed = 0;
      for (let i = 0; i < slot.count; i++) {
        const pick =
          cands.find((c) => creatureXp(c.level, partyLevel) <= remaining) ??
          cands[0];
        if (!pick) break;
        addCreature(pick);
        placed++;
      }
      if (placed < slot.count) {
        warning =
          "Недостаточно существ подходящего уровня, ослабьте фильтры.";
      }
    } else {
      // Добор мелочью, пока остаток бюджета > 10 XP.
      let guard = 0;
      while (remaining > 10 && guard < 20) {
        const pick = cands.find(
          (c) =>
            creatureXp(c.level, partyLevel) <= remaining &&
            creatureXp(c.level, partyLevel) > 0
        );
        if (!pick) break;
        addCreature(pick);
        guard++;
      }
    }
  }

  // MIXED: добавляем одну простую опасность, если есть подходящая.
  if (kind === "MIXED" && hazards && hazards.length > 0) {
    const hz = hazards
      .filter((h) => hazardXp(h.level, partyLevel, h.complex) <= remaining + 8)
      .sort((a, b) => b.level - a.level)[0];
    if (hz) {
      entries.push({ kind: "hazard", hazard: hz });
      remaining -= hazardXp(hz.level, partyLevel, hz.complex);
    }
  }

  if (entries.length === 0) {
    warning = "Недостаточно существ подходящего уровня, ослабьте фильтры.";
  }

  const totalXp = encounterXp(entries, partyLevel);
  return {
    template: kind,
    entries,
    totalXp,
    budget,
    matchesDifficulty: classifyDifficulty(totalXp, partySize) === input.difficulty,
    xpReward: totalXp,
    warning,
  };
}

/**
 * Генерирует 3–5 разных вариантов состава на один запрос.
 * Никогда не бросает исключение: при нехватке существ возвращает частичные
 * варианты с предупреждением.
 */
export function generateEncounters(
  input: GenerationInput
): GeneratedEncounter[] {
  const budget = partyBudget(input.difficulty, input.partySize);
  const kinds: TemplateKind[] = [
    "BOSS",
    "DUO",
    "TROOP",
    "BOSS_AND_LIEUTENANTS",
    "MIXED",
  ];
  const variants = kinds.map((k) => buildTemplate(k, input, budget));
  // Отбрасываем полностью пустые (не удалось собрать ничего), но гарантируем
  // хотя бы один результат с предупреждением.
  const nonEmpty = variants.filter((v) => v.entries.length > 0);
  return nonEmpty.length > 0 ? nonEmpty : [variants[0]];
}
