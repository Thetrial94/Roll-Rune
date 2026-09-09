/**
 * Лечение ранений (Treat Wounds) — занятие Медицины.
 *
 * Сверено дословно по legacy-странице pf2.ru (`/actions/treat wounds`,
 * «Источник Основная книга правил»). Раньше в беклоге эти числа были записаны
 * по памяти как «2к8 / 4к8 / 6к8 / 8к8» — и это неверно: кости не растут,
 * растёт КС, а за неё дают плоскую прибавку к вылеченному.
 *
 * Правила, которые здесь смоделированы:
 *   • занятие длится 10 минут, нужны инструменты лекаря;
 *   • цель невосприимчива к следующему лечению 1 час, и эти 10 минут входят
 *     в час (лечить можно раз в час, а не каждые 70 минут);
 *   • КС 15 для обученного; эксперт может взять КС 20 и вылечить на 10 больше,
 *     мастер — КС 30 и на 30 больше, легенда — КС 40 и на 50 больше;
 *   • критический успех — 4к8, успех — 2к8, критический провал — 1к8 урона,
 *     причём прибавка за высокую КС на урон не влияет;
 *   • успех и критический успех снимают состояние «Ранен»;
 *   • если потратить на лечение целый час, вылеченное удваивается.
 */

import type { ProficiencyRank } from "@/lib/class-proficiencies";

export type DegreeOfSuccess =
  | "criticalSuccess"
  | "success"
  | "failure"
  | "criticalFailure";

export interface TreatWoundsOption {
  /** Ранг, начиная с которого доступен этот выбор. */
  rank: ProficiencyRank;
  dc: number;
  /** Плоская прибавка к вылеченному. */
  bonus: number;
  label: string;
}

/** Занятие длится 10 минут. */
export const TREAT_WOUNDS_MINUTES = 10;

/** Повторно лечить ту же цель можно через час — считая эти 10 минут. */
export const TREAT_WOUNDS_IMMUNITY_MINUTES = 60;

/** Час лечения вместо десяти минут удваивает вылеченное. */
export const TREAT_WOUNDS_LONG_MINUTES = 60;

export const TREAT_WOUNDS_OPTIONS: TreatWoundsOption[] = [
  { rank: "trained", dc: 15, bonus: 0, label: "КС 15" },
  { rank: "expert", dc: 20, bonus: 10, label: "КС 20 (+10)" },
  { rank: "master", dc: 30, bonus: 30, label: "КС 30 (+30)" },
  { rank: "legendary", dc: 40, bonus: 50, label: "КС 40 (+50)" },
];

const RANK_ORDER: Record<ProficiencyRank, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

/**
 * Какие КС доступны при этом ранге владения Медициной.
 *
 * Более высокую КС можно взять только по рангу, более низкую — всегда: это
 * выбор игрока, а не обязанность.
 */
export function treatWoundsOptions(
  rank: ProficiencyRank
): TreatWoundsOption[] {
  return TREAT_WOUNDS_OPTIONS.filter(
    (o) => RANK_ORDER[o.rank] <= RANK_ORDER[rank]
  );
}

/** Нетренированный лечить ранения не может: занятие требует обучения. */
export function canTreatWounds(rank: ProficiencyRank): boolean {
  return RANK_ORDER[rank] >= RANK_ORDER.trained;
}

/** Степень успеха проверки: 10 и больше сверх КС — критический успех. */
export function degreeOfSuccess(
  total: number,
  dc: number,
  natural?: number
): DegreeOfSuccess {
  let degree: DegreeOfSuccess;
  if (total >= dc + 10) degree = "criticalSuccess";
  else if (total >= dc) degree = "success";
  else if (total <= dc - 10) degree = "criticalFailure";
  else degree = "failure";

  // Естественная двадцатка поднимает степень на одну, единица — опускает.
  if (natural === 20) degree = raise(degree);
  if (natural === 1) degree = lower(degree);
  return degree;
}

const LADDER: DegreeOfSuccess[] = [
  "criticalFailure",
  "failure",
  "success",
  "criticalSuccess",
];

function raise(d: DegreeOfSuccess): DegreeOfSuccess {
  return LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(d) + 1)];
}
function lower(d: DegreeOfSuccess): DegreeOfSuccess {
  return LADDER[Math.max(0, LADDER.indexOf(d) - 1)];
}

export interface TreatWoundsFormula {
  /** Сколько костей к8 бросается. */
  dice: number;
  /** Плоская прибавка за повышенную КС. */
  bonus: number;
  /** Это урон, а не лечение (критический провал). */
  isDamage: boolean;
  /** Успех и критический успех снимают «Ранен». */
  clearsWounded: boolean;
  /** Запись формулы для игрока: «2к8 + 10». */
  text: string;
}

/**
 * Что даёт степень успеха. `longTreatment` — час вместо десяти минут: он
 * удваивает вылеченное (на урон критического провала не влияет).
 */
export function treatWoundsFormula(
  degree: DegreeOfSuccess,
  bonus: number,
  longTreatment = false
): TreatWoundsFormula {
  if (degree === "criticalFailure") {
    // Прибавка за высокую КС урон не меняет — это сказано на странице прямо.
    return {
      dice: 1,
      bonus: 0,
      isDamage: true,
      clearsWounded: false,
      text: "1к8 урона",
    };
  }
  if (degree === "failure") {
    return {
      dice: 0,
      bonus: 0,
      isDamage: false,
      clearsWounded: false,
      text: "без эффекта",
    };
  }

  const multiplier = longTreatment ? 2 : 1;
  const dice = (degree === "criticalSuccess" ? 4 : 2) * multiplier;
  const flat = bonus * multiplier;
  return {
    dice,
    bonus: flat,
    isDamage: false,
    clearsWounded: true,
    text: flat > 0 ? `${dice}к8 + ${flat}` : `${dice}к8`,
  };
}

export interface TreatWoundsState {
  hpCurrent: number;
  hpMax: number;
  wounded: number;
}

export interface TreatWoundsResult extends TreatWoundsState {
  degree: DegreeOfSuccess;
  /** Сколько хитов восстановлено (0 при провале и критическом провале). */
  healed: number;
  /** Сколько урона получено при критическом провале. */
  damage: number;
  formula: TreatWoundsFormula;
}

/**
 * Применяет уже выпавшее значение костей к состоянию персонажа.
 *
 * Броски наружу: модуль остаётся чистым и проверяемым, а случайность живёт
 * в интерфейсе — там же, где и остальные броски приложения.
 */
export function applyTreatWounds(
  state: TreatWoundsState,
  degree: DegreeOfSuccess,
  diceTotal: number,
  bonus: number,
  longTreatment = false
): TreatWoundsResult {
  const formula = treatWoundsFormula(degree, bonus, longTreatment);
  const before = Math.max(0, Math.round(state.hpCurrent));

  if (formula.isDamage) {
    const damage = Math.max(0, Math.round(diceTotal));
    return {
      ...state,
      hpCurrent: Math.max(0, before - damage),
      degree,
      healed: 0,
      damage,
      formula,
    };
  }

  if (formula.dice === 0) {
    return { ...state, hpCurrent: before, degree, healed: 0, damage: 0, formula };
  }

  const restored = Math.max(0, Math.round(diceTotal)) + formula.bonus;
  const hpCurrent = Math.min(state.hpMax, before + restored);
  return {
    ...state,
    hpCurrent,
    // «Ранен» снимается целиком: состояние уходит, а не уменьшается.
    wounded: 0,
    degree,
    healed: hpCurrent - before,
    damage: 0,
    formula,
  };
}

/**
 * Можно ли лечить эту цель прямо сейчас: с прошлого лечения должен пройти час.
 * `lastAt` — время начала прошлого занятия.
 */
export function treatWoundsReadyAt(lastAt: string | undefined): number | null {
  if (!lastAt) return null;
  const at = Date.parse(lastAt);
  if (!Number.isFinite(at)) return null;
  return at + TREAT_WOUNDS_IMMUNITY_MINUTES * 60_000;
}

export function canTreatAgain(
  lastAt: string | undefined,
  now = Date.now()
): boolean {
  const ready = treatWoundsReadyAt(lastAt);
  return ready === null || now >= ready;
}

/** Сколько минут осталось до следующего лечения. */
export function minutesUntilTreat(
  lastAt: string | undefined,
  now = Date.now()
): number {
  const ready = treatWoundsReadyAt(lastAt);
  if (ready === null || now >= ready) return 0;
  return Math.ceil((ready - now) / 60_000);
}
