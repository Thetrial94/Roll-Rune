/**
 * Скрытые броски мастера. По правилам PF2e Восприятие и Скрытность за игроков
 * бросает мастер втайне, чтобы игроки не знали результата.
 *
 * Случайность приходит извне: бросок кости передаётся функцией, поэтому вся
 * логика детерминирована и покрывается тестами.
 */

export type RollKind = "perception" | "stealth" | "custom";

export const ROLL_KIND_LABEL: Record<RollKind, string> = {
  perception: "Восприятие",
  stealth: "Скрытность",
  custom: "Свой бросок",
};

export type Degree =
  | "criticalSuccess"
  | "success"
  | "failure"
  | "criticalFailure";

export const DEGREE_LABEL: Record<Degree, string> = {
  criticalSuccess: "Крит. успех",
  success: "Успех",
  failure: "Провал",
  criticalFailure: "Крит. провал",
};

/**
 * Степень успеха по правилам: разница в 10 меняет степень на крайнюю,
 * натуральная двадцатка поднимает результат на ступень, единица опускает.
 */
export function degreeOfSuccess(
  total: number,
  dc: number,
  die: number
): Degree {
  const order: Degree[] = [
    "criticalFailure",
    "failure",
    "success",
    "criticalSuccess",
  ];

  let index: number;
  if (total >= dc + 10) index = 3;
  else if (total >= dc) index = 2;
  else if (total <= dc - 10) index = 0;
  else index = 1;

  if (die === 20) index += 1;
  else if (die === 1) index -= 1;

  return order[Math.min(3, Math.max(0, index))];
}

export interface RollTarget {
  id: string;
  name: string;
  modifier: number;
}

export interface RollOutcome {
  id: string;
  name: string;
  die: number;
  modifier: number;
  total: number;
  degree: Degree | null;
}

/** Бросок d20 за каждого участника; dc не задан — степень не считается. */
export function rollParty(
  targets: RollTarget[],
  rollDie: () => number,
  dc: number | null = null
): RollOutcome[] {
  return targets.map((target) => {
    const die = Math.min(20, Math.max(1, Math.round(rollDie())));
    const total = die + target.modifier;
    return {
      id: target.id,
      name: target.name,
      die,
      modifier: target.modifier,
      total,
      degree: dc === null ? null : degreeOfSuccess(total, dc, die),
    };
  });
}

/** Бросок настоящей костью — используется интерфейсом. */
export function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
}

/** Строка для журнала сессии: кто и сколько выбросил. */
export function summarizeRolls(
  kind: RollKind,
  outcomes: RollOutcome[],
  dc: number | null
): string {
  const parts = outcomes.map((o) => {
    const degree = o.degree ? `, ${DEGREE_LABEL[o.degree].toLowerCase()}` : "";
    return `${o.name} ${o.total}${degree}`;
  });
  const target = dc === null ? "" : ` против КС ${dc}`;
  return `Скрытый бросок (${ROLL_KIND_LABEL[kind].toLowerCase()})${target}: ${parts.join("; ")}`;
}
