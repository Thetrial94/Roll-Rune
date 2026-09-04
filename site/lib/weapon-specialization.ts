/**
 * Специализация оружия: постоянная прибавка к урону, которую боевые классы
 * получают на 7 уровне, а заклинатели — на 13.
 *
 * Правило Core Rulebook: «Специализация оружия» даёт +2 урона тем оружием, в
 * котором вы эксперт, +3 — мастер, +4 — легенда. «Улучшенная специализация»
 * (15 уровень у боевых классов) удваивает: +4, +6 и +8 соответственно.
 *
 * В приложении прибавка не применялась вовсе: особенность лежала в справочнике
 * текстом, а урон на листе считался без неё — воин двадцатого уровня бил на
 * восемь единиц слабее книжного.
 */
import type { ProficiencyRank } from "@/lib/class-proficiencies";

/** Уровни получения обеих особенностей по классам (нижний регистр, рус.). */
const SPECIALIZATION_LEVELS: Record<
  string,
  { specialization: number; greater?: number }
> = {
  варвар: { specialization: 7, greater: 15 },
  воин: { specialization: 7, greater: 15 },
  монах: { specialization: 7, greater: 15 },
  плут: { specialization: 7, greater: 15 },
  следопыт: { specialization: 7, greater: 15 },
  чемпион: { specialization: 7, greater: 15 },
  изобретатель: { specialization: 7, greater: 15 },
  // Заклинатели получают только базовую специализацию и позже.
  бард: { specialization: 13 },
  волшебник: { specialization: 13 },
  друид: { specialization: 13 },
  жрец: { specialization: 13 },
  чародей: { specialization: 13 },
};

const BASE: Partial<Record<ProficiencyRank, number>> = {
  expert: 2,
  master: 3,
  legendary: 4,
};

const GREATER: Partial<Record<ProficiencyRank, number>> = {
  expert: 4,
  master: 6,
  legendary: 8,
};

/**
 * Прибавка к урону конкретным оружием. Ранг — владение ИМЕННО этим оружием:
 * воин-легенда с длинным мечом и он же нетренированный с луком получают
 * разное.
 */
export function weaponSpecializationDamage(
  characterClass: string | undefined,
  level: number,
  rank: ProficiencyRank,
): number {
  const table = SPECIALIZATION_LEVELS[(characterClass ?? "").trim().toLowerCase()];
  if (!table) return 0;
  if (level < table.specialization) return 0;
  const greater = table.greater !== undefined && level >= table.greater;
  return (greater ? GREATER[rank] : BASE[rank]) ?? 0;
}

/** Уровни особенностей — для сверки со справочником классовых особенностей. */
export function specializationLevels(characterClass: string) {
  return SPECIALIZATION_LEVELS[characterClass.trim().toLowerCase()] ?? null;
}
