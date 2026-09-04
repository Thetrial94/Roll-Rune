/**
 * Падение до нуля хитов и возвращение к сознанию.
 *
 * По правилам это не «ноль в поле хитов», а цепочка следствий: персонаж
 * теряет сознание и получает «Умирает», причём начальное значение зависит от
 * того, был ли он уже ранен; а когда его подняли, «Умирает» снимается и
 * «Ранен» вырастает на единицу. Раньше приложение вело только само число
 * хитов: игрок доводил себя до нуля и оставался бодрым, пока не вспоминал
 * вписать «Умирание» руками — а «Ранен» после подъёма не рос никогда, из-за
 * чего второе падение начиналось с той же единицы, что и первое.
 *
 * Модуль чистый: на входе состояние, на выходе новое состояние и строки о
 * том, что произошло.
 */

import { dyingThreshold } from "@/lib/character-conditions";

export interface HealthState {
  hpCurrent: number;
  dying: number;
  wounded: number;
}

export interface HealthChange extends HealthState {
  /** Персонаж достиг предела умирания — это смерть. */
  dead: boolean;
  /** Что произошло: строки для сообщения игроку. */
  notes: string[];
}

/**
 * Значение «Умирает» при падении до нуля хитов: единица плюс «Ранен», и ещё
 * единица, если удар был критическим.
 */
export function dyingOnKnockOut(wounded: number, critical = false): number {
  const base = 1 + Math.max(0, Math.round(wounded));
  return base + (critical ? 1 : 0);
}

/**
 * Переход хитов к новому значению со всеми следствиями.
 *
 * `deathAt` — предел умирания: обычно 4, больше с чертой «Живучий», меньше с
 * состоянием «Обречён». Считается через `dyingThreshold`.
 */
export function applyHpChange(
  state: HealthState,
  nextHp: number,
  options: { critical?: boolean; deathAt?: number } = {}
): HealthChange {
  const deathAt = options.deathAt ?? dyingThreshold(undefined, 0);
  const before = Math.max(0, Math.round(state.hpCurrent));
  const hpCurrent = Math.max(0, Math.round(nextHp));
  let dying = Math.max(0, Math.round(state.dying));
  let wounded = Math.max(0, Math.round(state.wounded));
  const notes: string[] = [];

  if (hpCurrent === 0 && before > 0) {
    dying = dyingOnKnockOut(wounded, options.critical);
    notes.push(
      options.critical
        ? `Ноль хитов от критического удара: «Умирает ${dying}»`
        : `Ноль хитов: без сознания, «Умирает ${dying}»`
    );
    if (wounded > 0) {
      notes.push(`Начальное значение поднято состоянием «Ранен ${wounded}»`);
    }
  } else if (hpCurrent > 0 && dying > 0) {
    // Подъём с нуля: «Умирает» снимается, «Ранен» растёт на единицу.
    dying = 0;
    wounded += 1;
    notes.push(`Персонаж пришёл в себя: «Умирает» снято, «Ранен ${wounded}»`);
  }

  const dead = dying >= deathAt;
  if (dead) {
    dying = deathAt;
    notes.push(`Достигнут предел умирания ${deathAt} — персонаж погиб`);
  }

  return { hpCurrent, dying, wounded, dead, notes };
}
