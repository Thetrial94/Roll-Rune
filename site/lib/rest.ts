/**
 * Отдых по правилам Pathfinder 2e.
 *
 * За ночь (8 часов) персонаж восстанавливает хиты, равные модификатору
 * Телосложения, умноженному на уровень; модификатор считается не ниже единицы,
 * поэтому даже хилый волшебник лечится по хиту за уровень. Отдых также
 * прекращает умирание, а состояние «Ранен» спадает, если персонаж дошёл до
 * полных хитов.
 *
 * Раньше отдыха в приложении не было вовсе: игроку приходилось вписывать хиты
 * руками и помнить формулу.
 */
import { abilityMod } from "@/lib/combat-calc";

export interface RestState {
  level: number;
  constitution: number;
  hpCurrent: number;
  hpMax: number;
  /** Временные хиты за ночь пропадают. */
  hpTemp?: number;
  dying?: number;
  wounded?: number;
}

/** Сколько хитов лечит ночь. */
export function nightRestHeal(level: number, constitution: number): number {
  const conMod = Math.max(1, abilityMod(constitution));
  return conMod * Math.max(1, level);
}

/** Что меняется у персонажа после ночного отдыха. */
export function applyNightRest(state: RestState): {
  hpCurrent: number;
  hpTemp: number;
  dying: number;
  wounded: number;
  healed: number;
} {
  const heal = nightRestHeal(state.level, state.constitution);
  const before = Math.max(0, state.hpCurrent);
  const hpCurrent = Math.min(state.hpMax, before + heal);
  const full = hpCurrent >= state.hpMax;
  return {
    hpCurrent,
    hpTemp: 0,
    dying: 0,
    // «Ранен» держится, пока персонаж не вылечился полностью.
    wounded: full ? 0 : (state.wounded ?? 0),
    healed: hpCurrent - before,
  };
}
