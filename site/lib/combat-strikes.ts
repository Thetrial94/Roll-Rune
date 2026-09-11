import type { Pf2eAttack } from "@/lib/models";

/** Удар, как его показывает боевой экран. */
export interface CombatStrike {
  name: string;
  bonus: number;
  damage: string;
  traits: string;
  ranged?: boolean;
}

/**
 * Удары для боевого экрана.
 *
 * Раньше отсюда уходил только первый удар каждого рода — `list[0]`. Персонаж с
 * мечом, луком и кинжалом видел в бою два удара из трёх, а остальные строки
 * листа на боевом экране не существовали вовсе.
 *
 * Пустые строки лист хранит нарочно (их три на каждый род, чтобы было куда
 * писать), и в бой они попадать не должны: кнопка без названия ничего не
 * значит.
 */
export function strikesFrom(data: Record<string, unknown>): CombatStrike[] {
  const list = (key: string): Pf2eAttack[] => {
    const value = data[key];
    return Array.isArray(value) ? (value as Pf2eAttack[]) : [];
  };
  const named = (a: Pf2eAttack | undefined) =>
    !!a && typeof a.name === "string" && a.name.trim().length > 0;

  const ranged = list("rangedAttacks")
    .filter(named)
    .map((a) => ({
      name: a.name,
      bonus: a.bonus,
      damage: a.damage,
      traits: a.traits,
      ranged: true,
    }));
  const melee = list("meleeAttacks")
    .filter(named)
    .map((a) => ({
      name: a.name,
      bonus: a.bonus,
      damage: a.damage,
      traits: a.traits,
    }));

  // Один и тот же удар в обоих списках — не повод рисовать его дважды.
  const seen = new Set<string>();
  return [...melee, ...ranged].filter((w) => {
    const key = `${w.name}|${w.bonus}|${w.damage}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
