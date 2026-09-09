/**
 * Три модели заклинательства (Second Edition) + фокус, кантрипы и источники-
 * предметы. Прежняя унифицированная модель (character.spellSlots) заменяется
 * этими явными сущностями.
 *
 * Логика чистая и детерминированная (без обращения к БД/окну) — тестируема.
 */

export type Tradition = "arcane" | "divine" | "occult" | "primal";
export type CastingType =
  | "prepared"
  | "spontaneous"
  | "focus"
  | "innate"
  | "item";
export type CastAbility = "intelligence" | "wisdom" | "charisma";
export type ProfRank =
  | "untrained"
  | "trained"
  | "expert"
  | "master"
  | "legendary";

export const TRADITION_LABEL: Record<Tradition, string> = {
  arcane: "мистическая",
  divine: "сакральная",
  occult: "оккультная",
  primal: "первобытная",
};

/** Бонус владения = уровень + ранг (нетренирован = 0). Локально, без models. */
function profBonus(level: number, rank: ProfRank): number {
  const base: Record<ProfRank, number> = {
    untrained: 0,
    trained: 2,
    expert: 4,
    master: 6,
    legendary: 8,
  };
  return rank === "untrained" ? 0 : base[rank] + level;
}

/** КС заклинаний = 10 + модификатор ключевой характеристики + владение. */
export function spellDc(
  characterLevel: number,
  abilityMod: number,
  prof: ProfRank
): number {
  return 10 + abilityMod + profBonus(characterLevel, prof);
}

/** Бонус атаки заклинанием = модификатор + владение. */
export function spellAttack(
  characterLevel: number,
  abilityMod: number,
  prof: ProfRank
): number {
  return abilityMod + profBonus(characterLevel, prof);
}

/**
 * Ранг автоусиления: кантрипы и фокус-заклинания творятся на «половине уровня,
 * округление вверх» (минимум 1).
 */
export function autoHeightenRank(characterLevel: number): number {
  return Math.max(1, Math.ceil(characterLevel / 2));
}

/* ------------------------------------------------------------------ */
/* Сущности                                                            */
/* ------------------------------------------------------------------ */

export interface SpellcastingEntry {
  id: string;
  characterId: string;
  tradition: Tradition;
  castingType: CastingType;
  ability: CastAbility;
  proficiency: ProfRank;
  /** Ранг → число ячеек в день (ранги 1..10). Кантрипы (0) не тратятся. */
  slotsPerRank: Record<number, number>;
  label?: string;
}

export interface PreparedSlot {
  entryId: string;
  rank: number;
  index: number;
  spellId: string | null;
  expended: boolean;
}

export interface RepertoireSpell {
  entryId: string;
  spellId: string;
  rank: number;
  isSignature: boolean;
}

export interface SpontaneousPool {
  entryId: string;
  rank: number;
  total: number;
  used: number;
}

export interface FocusPool {
  characterId: string;
  max: number; // ≤ 3
  current: number;
}

/**
 * Врождённое заклинание от черты.
 *
 * Хранится названием, а не ссылкой на запись: список заклинаний приложения —
 * выборка, и почти ни одного из этих заклинаний в нём нет. Имя взято из
 * выверенного текста черты (см. `lib/feat-innate-spells.ts`), и это честнее,
 * чем ссылка в никуда.
 */
export interface InnateSpell {
  /** Черта плюс номер её заклинания: `angelic-magic-aasimar#0`. */
  id: string;
  characterId: string;
  /** Черта-источник — по ней экран показывает, откуда заклинание. */
  featId: string;
  /** Название по-русски, как в тексте черты. */
  name: string;
  englishName?: string;
  rank?: number;
  tradition?: string;
  /** Сколько раз в период. Не задано — по желанию, без счёта. */
  usesPerDay?: number;
  period?: "day" | "week";
  used: number;
  /** Что игрок выбрал, если черта даёт выбор. */
  chosen?: string;
  note?: string;
}

/* ------------------------------------------------------------------ */
/* Подготовленные заклинания                                           */
/* ------------------------------------------------------------------ */

/** Создаёт пустые слоты подготовки под slotsPerRank записи. */
export function buildPreparedSlots(entry: SpellcastingEntry): PreparedSlot[] {
  const slots: PreparedSlot[] = [];
  for (const [rankStr, count] of Object.entries(entry.slotsPerRank)) {
    const rank = Number(rankStr);
    for (let i = 0; i < count; i++) {
      slots.push({ entryId: entry.id, rank, index: i, spellId: null, expended: false });
    }
  }
  return slots;
}

function mapSlot(
  slots: PreparedSlot[],
  rank: number,
  index: number,
  fn: (s: PreparedSlot) => PreparedSlot
): PreparedSlot[] {
  return slots.map((s) => (s.rank === rank && s.index === index ? fn(s) : s));
}

/** Кладёт заклинание в слот (сбрасывая «потрачено»). */
export function prepareSpell(
  slots: PreparedSlot[],
  rank: number,
  index: number,
  spellId: string
): PreparedSlot[] {
  return mapSlot(slots, rank, index, (s) => ({ ...s, spellId, expended: false }));
}

/** Освобождает слот. */
export function clearSlot(
  slots: PreparedSlot[],
  rank: number,
  index: number
): PreparedSlot[] {
  return mapSlot(slots, rank, index, (s) => ({ ...s, spellId: null, expended: false }));
}

/** Каст расходует КОНКРЕТНЫЙ слот (два одинаковых в двух слотах = два каста). */
export function castPreparedSlot(
  slots: PreparedSlot[],
  rank: number,
  index: number
): PreparedSlot[] {
  return mapSlot(slots, rank, index, (s) =>
    s.spellId && !s.expended ? { ...s, expended: true } : s
  );
}

/** Отмена последнего каста слота (undo). */
export function uncastPreparedSlot(
  slots: PreparedSlot[],
  rank: number,
  index: number
): PreparedSlot[] {
  return mapSlot(slots, rank, index, (s) => ({ ...s, expended: false }));
}

/** Ежедневная подготовка: снимает «потрачено» со всех слотов (заклинания
 * остаются). */
export function dailyResetPrepared(slots: PreparedSlot[]): PreparedSlot[] {
  return slots.map((s) => ({ ...s, expended: false }));
}

export function slotsUsed(slots: PreparedSlot[], rank: number): number {
  return slots.filter((s) => s.rank === rank && s.expended).length;
}
export function slotsTotal(slots: PreparedSlot[], rank: number): number {
  return slots.filter((s) => s.rank === rank).length;
}

/* --- Шаблоны дня (сохранённые наборы подготовки) --- */

export interface DayTemplate {
  name: string;
  /** rank:index -> spellId */
  assignments: Record<string, string>;
}

/** Собирает шаблон из текущей подготовки. */
export function templateFromSlots(name: string, slots: PreparedSlot[]): DayTemplate {
  const assignments: Record<string, string> = {};
  for (const s of slots) {
    if (s.spellId) assignments[`${s.rank}:${s.index}`] = s.spellId;
  }
  return { name, assignments };
}

/** Применяет шаблон: расставляет заклинания по слотам и снимает «потрачено». */
export function applyTemplate(
  slots: PreparedSlot[],
  template: DayTemplate
): PreparedSlot[] {
  return slots.map((s) => {
    const spellId = template.assignments[`${s.rank}:${s.index}`] ?? null;
    return { ...s, spellId, expended: false };
  });
}

/* ------------------------------------------------------------------ */
/* Спонтанные заклинания                                               */
/* ------------------------------------------------------------------ */

export function buildSpontaneousPools(entry: SpellcastingEntry): SpontaneousPool[] {
  return Object.entries(entry.slotsPerRank).map(([rankStr, count]) => ({
    entryId: entry.id,
    rank: Number(rankStr),
    total: count,
    used: 0,
  }));
}

/** Можно ли скастовать заклинание ранга spellRank из ячейки slotRank. */
export function canCastSpontaneous(
  pools: SpontaneousPool[],
  slotRank: number,
  spellBaseRank: number
): boolean {
  if (slotRank < spellBaseRank) return false;
  const pool = pools.find((p) => p.rank === slotRank);
  return !!pool && pool.used < pool.total;
}

/** Тратит ячейку выбранного ранга. */
export function castSpontaneous(
  pools: SpontaneousPool[],
  slotRank: number
): SpontaneousPool[] {
  return pools.map((p) =>
    p.rank === slotRank && p.used < p.total ? { ...p, used: p.used + 1 } : p
  );
}

/** Undo: возвращает потраченную ячейку. */
export function uncastSpontaneous(
  pools: SpontaneousPool[],
  slotRank: number
): SpontaneousPool[] {
  return pools.map((p) =>
    p.rank === slotRank && p.used > 0 ? { ...p, used: p.used - 1 } : p
  );
}

export function dailyResetSpontaneous(
  pools: SpontaneousPool[]
): SpontaneousPool[] {
  return pools.map((p) => ({ ...p, used: 0 }));
}

/** Сигнатурное заклинание доступно к касту любым рангом ячейки ≥ базового. */
export function signatureCastableRanks(
  pools: SpontaneousPool[],
  spellBaseRank: number
): number[] {
  return pools
    .filter((p) => p.rank >= spellBaseRank && p.used < p.total)
    .map((p) => p.rank)
    .sort((a, b) => a - b);
}

/* ------------------------------------------------------------------ */
/* Фокус                                                               */
/* ------------------------------------------------------------------ */

export function makeFocusPool(characterId: string, max: number): FocusPool {
  const m = Math.max(0, Math.min(3, max));
  return { characterId, max: m, current: m };
}

export function castFocus(pool: FocusPool): FocusPool {
  return pool.current > 0 ? { ...pool, current: pool.current - 1 } : pool;
}

/** Refocus (10 минут) восстанавливает 1 очко (не выше max). */
export function refocus(pool: FocusPool): FocusPool {
  return { ...pool, current: Math.min(pool.max, pool.current + 1) };
}

/** Ежедневная подготовка восстанавливает фокус полностью. */
export function dailyResetFocus(pool: FocusPool): FocusPool {
  return { ...pool, current: pool.max };
}

/* ------------------------------------------------------------------ */
/* Врождённые заклинания                                               */
/* ------------------------------------------------------------------ */

/** Заклинание «по желанию» считать незачем: у него нет предела. */
export function innateAtWill(spell: InnateSpell): boolean {
  return spell.usesPerDay == null;
}

export function canCastInnate(spell: InnateSpell): boolean {
  return innateAtWill(spell) || spell.used < (spell.usesPerDay ?? 0);
}

export function castInnate(spell: InnateSpell): InnateSpell {
  if (innateAtWill(spell)) return spell;
  return canCastInnate(spell) ? { ...spell, used: spell.used + 1 } : spell;
}

export function uncastInnate(spell: InnateSpell): InnateSpell {
  return spell.used > 0 ? { ...spell, used: spell.used - 1 } : spell;
}

/**
 * Ночной отдых возвращает дневные заклинания. Недельные («Путь домой» —
 * дважды в неделю) он не трогает: иначе черта раздавала бы по два переноса
 * в сутки.
 */
export function dailyResetInnate(spells: InnateSpell[]): InnateSpell[] {
  return spells.map((s) => (s.period === "week" ? s : { ...s, used: 0 }));
}

/** Начало недели: возвращаются и недельные. */
export function weeklyResetInnate(spells: InnateSpell[]): InnateSpell[] {
  return spells.map((s) => ({ ...s, used: 0 }));
}

/* ------------------------------------------------------------------ */
/* Источники-предметы: посох, жезл, свиток, талисман                   */
/* ------------------------------------------------------------------ */

export interface StaffState {
  id: string;
  name: string;
  /** Заряды начисляются при ежедневной подготовке = рангу наивысшей ячейки. */
  charges: number;
  maxCharges: number;
}

/** Каст с посоха тратит заряды = рангу заклинания. */
export function castFromStaff(
  staff: StaffState,
  spellRank: number
): { staff: StaffState; ok: boolean } {
  if (staff.charges >= spellRank) {
    return { staff: { ...staff, charges: staff.charges - spellRank }, ok: true };
  }
  return { staff, ok: false };
}

/** Ежедневная подготовка заряжает посох до maxCharges (= рангу высшей ячейки). */
export function rechargeStaff(staff: StaffState, highestSlotRank: number): StaffState {
  const max = Math.max(staff.maxCharges, highestSlotRank);
  return { ...staff, maxCharges: max, charges: max };
}

export interface WandState {
  id: string;
  name: string;
  spellRank: number;
  usedToday: boolean;
}
export function castFromWand(wand: WandState): { wand: WandState; ok: boolean } {
  if (wand.usedToday) return { wand, ok: false };
  return { wand: { ...wand, usedToday: true }, ok: true };
}
export function dailyResetWand(wand: WandState): WandState {
  return { ...wand, usedToday: false };
}

/** Наивысший ранг ячейки записи (для зарядки посоха). */
export function highestSlotRank(entry: SpellcastingEntry): number {
  const ranks = Object.keys(entry.slotsPerRank)
    .map(Number)
    .filter((r) => entry.slotsPerRank[r] > 0);
  return ranks.length > 0 ? Math.max(...ranks) : 0;
}
