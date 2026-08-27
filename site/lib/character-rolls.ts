/**
 * Броски прямо с листа персонажа.
 *
 * Лист показывал итоговые значения навыков, спасбросков и Восприятия, но
 * кинуть по ним было нечем — игрок считал в уме или брал физические кости.
 * Здесь та же арифметика, что у скрытых бросков мастера: степень успеха
 * считается по правилам, а сама кость приходит извне, поэтому логика
 * детерминирована и покрывается тестами.
 */

import { degreeOfSuccess, type Degree } from "@/lib/hidden-rolls";

export type CheckKind = "skill" | "save" | "perception" | "attack" | "flat";

export const CHECK_KIND_LABEL: Record<CheckKind, string> = {
  skill: "Навык",
  save: "Спасбросок",
  perception: "Восприятие",
  attack: "Атака",
  flat: "Простая проверка",
};

/**
 * Удача заставляет бросать дважды и брать лучший результат, неудача — худший.
 * Это общее правило PF2e, а не отдельная способность.
 */
export type RollMode = "normal" | "fortune" | "misfortune";

export const ROLL_MODE_LABEL: Record<RollMode, string> = {
  normal: "Обычный",
  fortune: "Удача",
  misfortune: "Неудача",
};

export interface RollRequest {
  label: string;
  kind: CheckKind;
  modifier: number;
  /** Сложность: если не задана, показываем только сумму. */
  dc?: number | null;
  mode?: RollMode;
  /** Штраф от состояний — уже посчитанный, отрицательный или ноль. */
  conditionPenalty?: number;
  /** Штраф за серию атак: 0, −5 или −10. */
  mapPenalty?: number;
  /** Что именно применилось — показываем в журнале. */
  notes?: string[];
}

export interface RollResult {
  id: string;
  label: string;
  kind: CheckKind;
  /** Натуральный результат кости, который и решает про крит. */
  die: number;
  /** Оба броска при удаче или неудаче — чтобы видеть, что отбросили. */
  dice: number[];
  modifier: number;
  total: number;
  dc: number | null;
  degree: Degree | null;
  mode: RollMode;
  /** Штраф от состояний, вошедший в модификатор. */
  conditionPenalty: number;
  /** Штраф за серию атак, вошедший в модификатор. */
  mapPenalty: number;
  notes: string[];
  at: number;
}

/** Сколько бросков держим в журнале: дальше листать смысла нет. */
export const MAX_ROLL_LOG = 12;

let counter = 0;

function nextId(at: number): string {
  counter += 1;
  return `roll-${at}-${counter}`;
}

/**
 * Бросок проверки. Кость передаётся функцией: в приложении это настоящий d20,
 * в тестах — заранее заданная последовательность.
 */
export function rollCheck(
  request: RollRequest,
  rollDie: () => number,
  now = 0,
): RollResult {
  const mode = request.mode ?? "normal";
  const dice = mode === "normal" ? [rollDie()] : [rollDie(), rollDie()];
  const die =
    mode === "fortune"
      ? Math.max(...dice)
      : mode === "misfortune"
        ? Math.min(...dice)
        : dice[0];

  // Штрафы от состояний и за серию атак входят в общий модификатор броска.
  const conditionPenalty = Math.min(0, Math.round(request.conditionPenalty ?? 0));
  const mapPenalty = Math.min(0, Math.round(request.mapPenalty ?? 0));
  const modifier = request.modifier + conditionPenalty + mapPenalty;

  const total = die + modifier;
  const dc =
    typeof request.dc === "number" && request.dc > 0 ? request.dc : null;

  return {
    id: nextId(now),
    label: request.label,
    kind: request.kind,
    die,
    dice,
    modifier,
    total,
    dc,
    degree: dc === null ? null : degreeOfSuccess(total, dc, die),
    mode,
    conditionPenalty,
    mapPenalty,
    notes: request.notes ?? [],
    at: now,
  };
}

/** Новый бросок встаёт первым, старые вытесняются за пределом журнала. */
export function pushRoll(log: RollResult[], result: RollResult): RollResult[] {
  return [result, ...log].slice(0, MAX_ROLL_LOG);
}

export function signed(value: number): string {
  return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
}

/** Строка вида «Атлетика: 14 +9 = 23 против 20 — успех». */
export function describeRoll(result: RollResult): string {
  const head = `${result.label}: ${result.die} ${signed(result.modifier)} = ${result.total}`;
  if (result.dc === null) return head;
  return `${head} против ${result.dc}`;
}

/** Натуральная двадцатка и единица заслуживают отдельной пометки. */
export function isNatural20(result: RollResult): boolean {
  return result.die === 20;
}

export function isNatural1(result: RollResult): boolean {
  return result.die === 1;
}
