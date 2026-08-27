/**
 * Статблок существа в трекере.
 *
 * В очереди боя были видны только хиты, КД и Восприятие — атаки, спасброски и
 * способности мастер искал в книге посреди хода. Здесь участник боя связывается
 * с записью бестиария, где всё это уже есть.
 *
 * Связь по `creatureId`, который проставляется при сборке столкновения. У боёв,
 * сохранённых до этой связи, его нет — тогда ищем по названию, потому что имя в
 * очереди берётся из той же записи бестиария («Гоблин-воин 2» → «Гоблин-воин»).
 */

import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import type { Creature } from "@/lib/encounter";
import type { Combatant } from "@/lib/tracker";

/** Имя в очереди может быть с номером: «Гоблин-воин 2». */
export function baseNameOf(name: string): string {
  return name.replace(/\s+\d+$/, "").trim();
}

export function findCreature(
  creatureId: string | undefined,
  name: string,
): Creature | null {
  if (creatureId) {
    const byId = BESTIARY_CREATURES.find((c) => c.id === creatureId);
    if (byId) return byId;
  }
  const wanted = baseNameOf(name).toLowerCase();
  return (
    BESTIARY_CREATURES.find((c) => c.name.toLowerCase() === wanted) ?? null
  );
}

/** Есть ли что показывать сверх того, что и так видно в строке. */
export function hasStatblock(creature: Creature | null): boolean {
  if (!creature) return false;
  return !!(
    creature.saves ||
    (creature.strikes && creature.strikes.length > 0) ||
    (creature.abilities && creature.abilities.length > 0)
  );
}

export function statblockFor(combatant: Combatant): Creature | null {
  if (combatant.kind !== "creature") return null;
  const creature = findCreature(
    combatant.creatureId,
    combatant.baseName || combatant.name,
  );
  return hasStatblock(creature) ? creature : null;
}

export type Adjustment = "elite" | "weak" | null;

/**
 * Подстройка столкновения меняет уровень существа на единицу, а вместе с ним —
 * КД, атаки и КС на 2. В статблоке числа книжные, поэтому о поправке надо
 * предупредить прямо в панели.
 */
export function adjustmentOf(
  combatant: Combatant,
  creature: Creature | null,
): Adjustment {
  if (!creature || typeof combatant.level !== "number") return null;
  if (combatant.level > creature.level) return "elite";
  if (combatant.level < creature.level) return "weak";
  return null;
}

export function adjustmentHint(adjustment: Adjustment): string | null {
  if (adjustment === "elite") {
    return "Существо элитное: КД, атаки, КС и спасброски на 2 выше книжных.";
  }
  if (adjustment === "weak") {
    return "Существо ослабленное: КД, атаки, КС и спасброски на 2 ниже книжных.";
  }
  return null;
}

export function signedValue(value: number): string {
  return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
}
