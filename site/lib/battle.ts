/**
 * Общее представление боя — одно на игрока и на мастера.
 *
 * Раньше бой существовал дважды: `lib/tracker.ts` вёл его у мастера
 * (инициатива, состояния с длительностью, статблоки), а `lib/combat-session.ts`
 * — у игрока (три действия, реакция, штраф за серию). Модели не знали друг о
 * друге, поэтому и экраны вышли разными: у мастера очередь без карты, у игрока
 * карточка без очереди и без противников.
 *
 * Здесь описано то, что нужно обоим: кто участвует, на чьей стороне, сколько у
 * него хитов, какие состояния и чей сейчас ход. Обе прежние модели приводятся
 * к нему переходниками, поэтому общий экран можно строить, не переписывая
 * хранилища разом.
 */

export type BattleSide = "player" | "ally" | "foe" | "hazard";

export interface BattleCondition {
  /**
   * Ключ общего словаря состояний. Есть — состояние считается в поправках к
   * броскам; нет (старая запись мастера) — остаётся подписью.
   */
  key?: string;
  name: string;
  /** Значение состояния: «Напуган 2». */
  value?: number;
  /** Сколько раундов осталось; без поля — держится, пока не снимут. */
  rounds?: number;
}

export interface BattleParticipant {
  id: string;
  name: string;
  side: BattleSide;
  /** Не бросал — null: такие стоят ниже бросивших. */
  initiative: number | null;
  hp: number;
  hpMax: number;
  ac?: number;
  conditions: BattleCondition[];
  dead: boolean;
  /** Участник, за которого играет это устройство. */
  isSelf?: boolean;
  /** Запись бестиария — для статблока у мастера. */
  creatureId?: string;
  /** Нет связи: ход можно пропустить вручную. */
  offline?: boolean;
}

export interface BattleView {
  id: string;
  title: string;
  round: number;
  turnIndex: number;
  order: BattleParticipant[];
}

/** Чей сейчас ход. */
export function currentParticipant(
  view: BattleView
): BattleParticipant | null {
  return view.order[view.turnIndex] ?? null;
}

/**
 * Ближайшие ходы по кругу, начиная с текущего.
 *
 * Ход переходит просто к следующему в списке — `(turnIndex + 1) % order.length`
 * в `combat-session`, — поэтому и здесь круг идёт без пропусков: подсказка
 * «следом» должна обещать ровно то, что случится, включая павших, чей ход
 * мастер пролистывает вручную.
 */
export function upcomingTurns(
  view: BattleView,
  count = 3
): BattleParticipant[] {
  const total = view.order.length;
  if (total === 0) return [];
  const result: BattleParticipant[] = [];
  for (let step = 0; step < Math.min(count, total); step += 1) {
    result.push(view.order[(view.turnIndex + step) % total]);
  }
  return result;
}

/** Стороны отдельными списками — так их и показывают в составе. */
export function participantsBySide(
  view: BattleView
): Record<"allies" | "foes", BattleParticipant[]> {
  const allies: BattleParticipant[] = [];
  const foes: BattleParticipant[] = [];
  for (const p of view.order) {
    if (p.side === "foe" || p.side === "hazard") foes.push(p);
    else allies.push(p);
  }
  return { allies, foes };
}

/**
 * Грубая полоса здоровья — то, что игрок видит у противника, пока мастер не
 * открыл точные числа.
 *
 * Это соглашение интерфейса, а не правило книги: в Pathfinder таких ступеней
 * нет, игрок просто описывает раны словами. Ступени выбраны так, чтобы
 * подсказывать решение («добить или отступить»), не выдавая точных хитов.
 */
export type HealthBand =
  | "unharmed"
  | "scratched"
  | "wounded"
  | "bloodied"
  | "critical"
  | "down";

export const HEALTH_BAND_LABEL: Record<HealthBand, string> = {
  unharmed: "Цел",
  scratched: "Задет",
  wounded: "Ранен",
  bloodied: "Тяжело ранен",
  critical: "При смерти",
  down: "Повержен",
};

export function healthBand(hp: number, hpMax: number): HealthBand {
  if (hp <= 0) return "down";
  if (hpMax <= 0) return "unharmed";
  const share = hp / hpMax;
  // Границы включают верхнее значение: ровно половина хитов — ещё «Ранен», а
  // не «Тяжело ранен». Иначе половина от чётного максимума и половина от
  // нечётного попадали бы в разные ступени.
  if (share >= 1) return "unharmed";
  if (share > 0.75) return "scratched";
  if (share >= 0.5) return "wounded";
  if (share >= 0.25) return "bloodied";
  return "critical";
}

/** Доля хитов от 0 до 1 — для полосы. */
export function healthShare(hp: number, hpMax: number): number {
  if (hpMax <= 0) return 0;
  return Math.max(0, Math.min(1, hp / hpMax));
}

/** Подпись состояния: «Напуган 2», «Замедлен 1 (2 р.)». */
export function conditionLabel(condition: BattleCondition): string {
  const value = condition.value != null ? ` ${condition.value}` : "";
  const rounds =
    condition.rounds != null ? ` (${condition.rounds} р.)` : "";
  return `${condition.name}${value}${rounds}`;
}

/* ------------------------------------------------------------------ */
/* Переходники от прежних моделей                                     */
/* ------------------------------------------------------------------ */

interface TrackerLike {
  id: string;
  title: string;
  round: number;
  turnIndex: number;
  order: {
    id: string;
    name: string;
    kind: string;
    initiative: number | null;
    hp: number;
    hpMax: number;
    ac?: number;
    conditions: BattleCondition[];
    dead: boolean;
    creatureId?: string;
  }[];
}

/** Бой мастера: игроки — свои, существа и опасности — противники. */
export function battleFromTracker(
  state: TrackerLike,
  selfId?: string
): BattleView {
  return {
    id: state.id,
    title: state.title,
    round: state.round,
    turnIndex: state.turnIndex,
    order: state.order.map((c) => ({
      id: c.id,
      name: c.name,
      side:
        c.kind === "player"
          ? "player"
          : c.kind === "hazard"
            ? "hazard"
            : "foe",
      initiative: c.initiative,
      hp: c.hp,
      hpMax: c.hpMax,
      ac: c.ac,
      conditions: c.conditions ?? [],
      dead: c.dead,
      creatureId: c.creatureId,
      isSelf: selfId != null && c.id === selfId,
    })),
  };
}

interface SessionLike {
  round: number;
  turnIndex: number;
  order: {
    id: string;
    name: string;
    kind: string;
    initiative: number;
    hp: number;
    hpMax: number;
    ac?: number;
    isSelf?: boolean;
    offline?: boolean;
    conditions?: string[];
  }[];
}

/**
 * Бой игрока. Состояния там — просто строки без значения и длительности,
 * поэтому они переносятся именами: числа появятся, когда бой будет приходить
 * от мастера.
 */
export function battleFromSession(
  state: SessionLike,
  title = "Бой"
): BattleView {
  return {
    id: "session",
    title,
    round: state.round,
    turnIndex: state.turnIndex,
    order: state.order.map((c) => ({
      id: c.id,
      name: c.name,
      side: c.kind === "foe" ? "foe" : c.isSelf ? "player" : "ally",
      initiative: c.initiative,
      hp: c.hp,
      hpMax: c.hpMax,
      ac: c.ac,
      conditions: (c.conditions ?? []).map((name) => ({ name })),
      dead: c.hp <= 0,
      isSelf: c.isSelf,
      offline: c.offline,
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Что нужно выбросить, чтобы попасть                                 */
/* ------------------------------------------------------------------ */

export interface NeededRoll {
  /** Значение на кости, начиная с которого атака попадает. */
  value: number;
  /** Попадает при любом броске, кроме естественной единицы. */
  always: boolean;
  /** Не попадает ничем, кроме естественной двадцатки. */
  onlyTwenty: boolean;
  /** Подпись для игрока. */
  text: string;
}

/**
 * Сколько нужно выбросить на к20, чтобы попасть по КД цели.
 *
 * Натуральная единица — всегда на степень хуже, натуральная двадцатка — на
 * степень лучше, поэтому крайние случаи подписываются словами, а не числом
 * «0+» или «23+», которых на кости не бывает.
 *
 * Показывается только там, где КД цели известна: у мастера всегда, у игрока —
 * когда бой ведёт он сам. Подсматривать чужие числа приложение не даёт.
 */
export function neededRoll(bonus: number, ac: number): NeededRoll {
  const value = ac - bonus;
  if (value <= 1) {
    return {
      value: 2,
      always: true,
      onlyTwenty: false,
      text: "попадает любым броском, кроме 1",
    };
  }
  if (value > 20) {
    return {
      value: 20,
      always: false,
      onlyTwenty: true,
      text: "только естественная 20",
    };
  }
  return { value, always: false, onlyTwenty: false, text: `нужно ${value}+` };
}

/* ------------------------------------------------------------------ */
/* Бой, пришедший со стола мастера                                     */
/* ------------------------------------------------------------------ */

interface TableBattleLike {
  title: string;
  round: number;
  turnIndex: number;
  order: {
    id: string;
    name: string;
    side: "player" | "foe" | "hazard";
    initiative: number | null;
    dead: boolean;
    hp?: number;
    hpMax?: number;
    band?: HealthBand;
    conditions: BattleCondition[];
  }[];
}

/** Доля хитов, восстановленная по ступени: полосу рисовать всё равно надо. */
const BAND_SHARE: Record<HealthBand, number> = {
  unharmed: 1,
  scratched: 0.85,
  wounded: 0.6,
  bloodied: 0.35,
  critical: 0.12,
  down: 0,
};

/**
 * Бой мастера к общему виду. У противников точных хитов нет — только ступень,
 * поэтому полоса рисуется по ней: она честно показывает, насколько плохо,
 * не выдавая чисел.
 */
export function battleFromTable(
  table: TableBattleLike,
  selfName?: string
): BattleView {
  return {
    id: "table",
    title: table.title,
    round: table.round,
    turnIndex: table.turnIndex,
    order: table.order.map((c) => {
      const known = typeof c.hp === "number" && typeof c.hpMax === "number";
      const share = c.band ? BAND_SHARE[c.band] : 1;
      return {
        id: c.id,
        name: c.name,
        side:
          c.side === "player"
            ? selfName && c.name === selfName
              ? "player"
              : "ally"
            : c.side,
        initiative: c.initiative,
        hp: known ? (c.hp as number) : Math.round(share * 100),
        hpMax: known ? (c.hpMax as number) : 100,
        conditions: c.conditions ?? [],
        dead: c.dead,
        isSelf: !!selfName && c.name === selfName,
      };
    }),
  };
}

/**
 * Состояния, которые мастер повесил на этого игрока, — в виде, который
 * понимает счётчик поправок.
 *
 * Это и есть то, ради чего у состояния появился ключ: раньше «Напуган 2» от
 * мастера доезжал до игрока подписью и на числа не влиял. Состояния без ключа
 * (старые записи мастера) отбрасываются: гадать по названию нельзя — «Раненый»
 * и «Ранен» это разные строки и разные вещи.
 */
export function conditionsFromTable(
  view: BattleView | null | undefined
): { key: string; value?: number }[] {
  // Кто «я», вид боя уже знает: пометка ставится, когда его собирают под
  // конкретного игрока. Второй раз спрашивать имя значило бы завести второй
  // ответ на тот же вопрос — и они разошлись бы.
  const me = view?.order.find((p) => p.isSelf);
  if (!me) return [];
  const out: { key: string; value?: number }[] = [];
  for (const condition of me.conditions) {
    if (!condition.key) continue;
    out.push(
      condition.value != null
        ? { key: condition.key, value: condition.value }
        : { key: condition.key }
    );
  }
  return out;
}
