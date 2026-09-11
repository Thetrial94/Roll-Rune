/**
 * Трекер инициативы (§A4). Чистая логика + редьюсер + сохранение в
 * localStorage, чтобы бой переживал поворот экрана и убийство процесса.
 *
 * Случайность (d20) НЕ внутри редьюсера: бросок передаётся значением в
 * действие, поэтому вся логика детерминирована и тестируема.
 */
import type { AdjustmentFlag, Creature, EncounterEntry } from "@/lib/encounter";
import { adjustedLevel, hpDelta } from "@/lib/encounter";

export type CombatantKind = "player" | "creature" | "hazard";

export interface Condition {
  /**
   * Ключ общего словаря состояний (`lib/character-conditions.ts`).
   *
   * Раньше состояние мастера было только строкой, а у игрока — типизированной
   * записью с посчитанными поправками к атакам, КД и навыкам. Мастер вешал
   * «Напуган 2», и у игрока в числах не менялось ничего: связать строку с
   * записью было нечем. Ключ и есть эта связь. У старых записей его нет —
   * тогда состояние остаётся подписью, как и было.
   */
  key?: string;
  name: string;
  /** Значение состояния: «Напуган 2». */
  value?: number;
  /**
   * Сколько раундов осталось. Считается в конце хода носителя; на нуле
   * состояние снимается само. Без этого поля состояние держится вручную.
   */
  rounds?: number;
}

/**
 * Состояния, значение которых по правилам PF2e само уменьшается на 1 в конце
 * хода носителя. Список намеренно короткий: сюда попадает только то, что
 * действительно так работает в книге.
 */
export const SELF_DECREASING_CONDITIONS = ["Напуган"];

export interface Combatant {
  id: string;
  baseName: string;
  name: string;
  kind: CombatantKind;
  initiative: number | null;
  hp: number;
  hpMax: number;
  conditions: Condition[];
  dead: boolean;
  perception?: number;
  level?: number;
  ac?: number;
  speed?: number;
  /** Запись бестиария, из которой поставлен участник — для статблока. */
  creatureId?: string;
  /**
   * Имя открыто игрокам. У существ и опасностей по умолчанию нет: пока партия
   * не опознала тварь, на столе она значится «Противник 1». Мастер открывает
   * имя, когда игроки его узнали. Своих это не касается — их имена игроки и
   * так знают.
   */
  revealed?: boolean;
}

export interface TrackerState {
  id: string;
  title: string;
  round: number;
  turnIndex: number;
  order: Combatant[];
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Построение участников из столкновения                              */
/* ------------------------------------------------------------------ */

export interface PartyMember {
  name: string;
  perception?: number;
  hp?: number;
  ac?: number;
}

let idCounter = 0;
/** Детерминированный id (без Date.now/Math.random в чистой логике). */
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

/** Проставляет имена группе одинаковых baseName: 1 шт → без номера, ≥2 → «N». */
export function renumber(order: Combatant[]): Combatant[] {
  const counts = new Map<string, number>();
  for (const c of order) counts.set(c.baseName, (counts.get(c.baseName) ?? 0) + 1);
  const seen = new Map<string, number>();
  return order.map((c) => {
    const total = counts.get(c.baseName) ?? 1;
    if (total <= 1) return { ...c, name: c.baseName };
    const n = (seen.get(c.baseName) ?? 0) + 1;
    seen.set(c.baseName, n);
    return { ...c, name: `${c.baseName} ${n}` };
  });
}

/** Разворачивает столкновение (с учётом Elite/Weak и count) в участников. */
export function buildCombatants(
  entries: EncounterEntry[],
  party: PartyMember[] = []
): Combatant[] {
  const list: Combatant[] = [];

  for (const pm of party) {
    list.push({
      id: nextId("pc"),
      baseName: pm.name,
      name: pm.name,
      kind: "player",
      initiative: null,
      hp: pm.hp ?? 0,
      hpMax: pm.hp ?? 0,
      conditions: [],
      dead: false,
      perception: pm.perception,
      ac: pm.ac,
    });
  }

  for (const e of entries) {
    if (e.kind === "hazard") {
      list.push({
        id: nextId("hz"),
        baseName: e.hazard.name,
        name: e.hazard.name,
        kind: "hazard",
        initiative: null,
        hp: 0,
        hpMax: 0,
        conditions: [],
        dead: false,
        level: e.hazard.level,
      });
      continue;
    }
    const lvl = adjustedLevel(e.creature.level, e.adjustment);
    const baseHp = e.creature.hp ?? 0;
    const hp = Math.max(1, baseHp + hpDelta(e.creature.level, e.adjustment));
    for (let i = 0; i < e.count; i++) {
      list.push({
        id: nextId("cr"),
        baseName: e.creature.name,
        name: e.creature.name,
        kind: "creature",
        initiative: null,
        hp: baseHp > 0 ? hp : 0,
        hpMax: baseHp > 0 ? hp : 0,
        conditions: [],
        dead: false,
        perception: e.creature.perception,
        level: lvl,
        ac: e.creature.ac,
        speed: e.creature.speed,
        creatureId: e.creature.id,
      });
    }
  }

  return renumber(list);
}

/**
 * Участник боя из записи бестиария — чтобы противника можно было добавить
 * посреди схватки, а не только при сборке столкновения.
 *
 * За столом это обычное дело: партия нашумела, и на шум пришли ещё двое. До
 * сих пор добавить их было нечем — кнопка в трекере заводила только своего, с
 * именем и хитами вручную, без статблока и без портрета. Мастеру приходилось
 * выходить в раздел «Карты», ставить фишку там и вести хиты отдельно.
 *
 * Уровень и хиты берутся как при сборке столкновения, вместе с поправкой на
 * Elite и Weak: противник, пришедший посреди боя, ничем не отличается от
 * поставленного заранее.
 */
export function combatantFromCreature(
  creature: Creature,
  adjustment: AdjustmentFlag = "NONE",
): Combatant {
  const baseHp = creature.hp ?? 0;
  const hp = Math.max(1, baseHp + hpDelta(creature.level, adjustment));
  return {
    id: nextId("cr"),
    baseName: creature.name,
    name: creature.name,
    kind: "creature",
    initiative: null,
    hp: baseHp > 0 ? hp : 0,
    hpMax: baseHp > 0 ? hp : 0,
    conditions: [],
    dead: false,
    perception: creature.perception,
    level: adjustedLevel(creature.level, adjustment),
    ac: creature.ac,
    speed: creature.speed,
    creatureId: creature.id,
  };
}

export function createTracker(
  title: string,
  order: Combatant[],
  createdAt: string
): TrackerState {
  return { id: nextId("enc"), title, round: 1, turnIndex: 0, order, createdAt };
}

/* ------------------------------------------------------------------ */
/* Сортировка инициативы                                              */
/* ------------------------------------------------------------------ */

/** d20 + модификатор. Бросок d20 приходит извне (детерминизм). */
export function initiativeTotal(die: number, mod: number): number {
  return die + mod;
}

/**
 * Ничья в инициативе по книге.
 *
 * «If your result is tied with a foe\'s result, the adversary goes first. If
 * your result is tied with another PC\'s, you can decide between yourselves who
 * goes first when you reach that place in the initiative order»
 * (Core Rulebook, «Encounter Mode»; дословно с legacy-страницы).
 *
 * Значит, при равных числах существо или опасность идут раньше игрока — это
 * решает правило, а не порядок в списке. Двое игроков между собой и двое
 * существ между собой договариваются за столом, поэтому там порядок остаётся
 * тем, что есть, и его можно переставить руками.
 */
function tieBreak(a: Combatant, b: Combatant): number {
  const foe = (c: Combatant) => c.kind !== "player";
  if (foe(a) === foe(b)) return 0;
  return foe(a) ? -1 : 1;
}

/**
 * Сортировка: мёртвые всегда в конце (серым), живые — по убыванию инициативы;
 * не бросившие (null) — ниже бросивших среди живых. При равных числах
 * противник опережает игрока (правило выше), а свои со своими сохраняют
 * порядок — стабильно, чтобы ручная перестановка держалась.
 */
export function sortInitiative(order: Combatant[]): Combatant[] {
  return order
    .map((c, i) => ({ c, i }))
    .sort((a, b) => {
      if (a.c.dead !== b.c.dead) return a.c.dead ? 1 : -1;
      const ai = a.c.initiative ?? -Infinity;
      const bi = b.c.initiative ?? -Infinity;
      if (bi !== ai) return bi - ai;
      // Не бросившие ещё никому не проигрывают по правилу: у них нет числа,
      // с которым можно сравняться.
      if (a.c.initiative !== null && b.c.initiative !== null) {
        const tie = tieBreak(a.c, b.c);
        if (tie !== 0) return tie;
      }
      return a.i - b.i; // стабильность
    })
    .map((x) => x.c);
}

/**
 * По правилам инициатива бросается по Восприятию, если мастер не назначил
 * другой навык. У опасностей своего Восприятия обычно нет — берём ноль.
 */
export function initiativeModifier(c: Combatant): number {
  return typeof c.perception === "number" ? c.perception : 0;
}

/**
 * За кого мастер бросает сам: за существ и опасности. Игроки бросают свои
 * кости за столом, поэтому их инициатива не трогается.
 */
export function initiativeTargets(order: Combatant[]): Combatant[] {
  return order.filter((c) => c.kind !== "player" && !c.dead);
}

/* ------------------------------------------------------------------ */
/* Действия / редьюсер                                                */
/* ------------------------------------------------------------------ */

export type TrackerAction =
  | { type: "hydrate"; state: TrackerState }
  | { type: "setInitiative"; id: string; value: number | null }
  | { type: "rollInitiative"; dice: Record<string, number> }
  | { type: "addCombatant"; combatant: Combatant }
  | { type: "sort" }
  | { type: "nextTurn" }
  | { type: "damage"; id: string; amount: number }
  | { type: "heal"; id: string; amount: number }
  | { type: "setHp"; id: string; value: number }
  | { type: "toggleDead"; id: string }
  | { type: "toggleRevealed"; id: string }
  | { type: "revealAll"; value: boolean }
  | {
      type: "addCondition";
      id: string;
      name: string;
      /** Ключ общего словаря: без него состояние останется подписью. */
      key?: string;
      value?: number;
      rounds?: number;
    }
  | { type: "removeCondition"; id: string; name: string }
  | { type: "duplicate"; id: string }
  | { type: "remove"; id: string }
  | { type: "move"; id: string; dir: -1 | 1 };

function mapC(order: Combatant[], id: string, fn: (c: Combatant) => Combatant) {
  return order.map((c) => (c.id === id ? fn(c) : c));
}

/* ------------------------------------------------------------------ */
/* Группировка одинаковых существ для показа                          */
/* ------------------------------------------------------------------ */

export interface CombatantGroup {
  /** Ключ для списка: имя плюс позиция первого участника группы. */
  key: string;
  baseName: string;
  kind: CombatantKind;
  members: Combatant[];
  /** Индексы участников в исходной очереди — для подсветки текущего хода. */
  indexes: number[];
}

/**
 * Схлопывает подряд идущих одинаковых существ в одну строку. Группируются
 * только соседи: если между гоблинами в очереди стоит игрок, порядок
 * инициативы важнее, и они останутся отдельными строками.
 */
export function groupCombatants(
  order: Combatant[],
  enabled = true
): CombatantGroup[] {
  const groups: CombatantGroup[] = [];

  order.forEach((combatant, index) => {
    const previous = groups[groups.length - 1];
    const canJoin =
      enabled &&
      previous &&
      combatant.kind === "creature" &&
      previous.kind === "creature" &&
      previous.baseName === combatant.baseName &&
      previous.indexes[previous.indexes.length - 1] === index - 1;

    if (canJoin) {
      previous.members.push(combatant);
      previous.indexes.push(index);
      return;
    }

    groups.push({
      key: `${combatant.id}-${index}`,
      baseName: combatant.baseName,
      kind: combatant.kind,
      members: [combatant],
      indexes: [index],
    });
  });

  return groups;
}

/**
 * Завершение хода участника: длительность состояний уменьшается на раунд,
 * истёкшие снимаются, у «Напуган» дополнительно убывает значение.
 */
export function tickConditions(combatant: Combatant): Combatant {
  const conditions: Condition[] = [];

  for (const condition of combatant.conditions) {
    let next: Condition = { ...condition };

    if (SELF_DECREASING_CONDITIONS.includes(next.name) && next.value != null) {
      const value = next.value - 1;
      // Значение дошло до нуля — состояние снимается целиком.
      if (value <= 0) continue;
      next = { ...next, value };
    }

    if (next.rounds != null) {
      const rounds = next.rounds - 1;
      if (rounds <= 0) continue;
      next = { ...next, rounds };
    }

    conditions.push(next);
  }

  return { ...combatant, conditions };
}

/** Индекс следующего живого участника; при переходе через конец — раунд +1. */
function advance(state: TrackerState): TrackerState {
  const n = state.order.length;
  if (n === 0) return state;
  let idx = state.turnIndex;
  let round = state.round;
  for (let step = 0; step < n; step++) {
    idx += 1;
    if (idx >= n) {
      idx = 0;
      round += 1;
    }
    if (!state.order[idx].dead) break;
  }
  return { ...state, turnIndex: idx, round };
}

export function trackerReducer(
  state: TrackerState,
  action: TrackerAction
): TrackerState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "setInitiative":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({
          ...c,
          initiative: action.value,
        })),
      };
    case "rollInitiative": {
      // Кость приходит извне: редьюсер остаётся чистым и проверяемым.
      const order = state.order.map((c) => {
        const die = action.dice[c.id];
        if (typeof die !== "number") return c;
        return {
          ...c,
          initiative: initiativeTotal(die, initiativeModifier(c)),
        };
      });
      return { ...state, order: sortInitiative(order), turnIndex: 0 };
    }
    case "addCombatant":
      return { ...state, order: renumber([...state.order, action.combatant]) };
    case "sort":
      return { ...state, order: sortInitiative(state.order), turnIndex: 0 };
    case "nextTurn": {
      // Ход завершает текущий участник — его состояния и тикают.
      const finishing = state.order[state.turnIndex];
      const withTick = finishing
        ? {
            ...state,
            order: mapC(state.order, finishing.id, tickConditions),
          }
        : state;
      return advance(withTick);
    }
    case "damage":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({
          ...c,
          hp: Math.max(0, c.hp - action.amount),
        })),
      };
    case "heal":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({
          ...c,
          hp: Math.min(c.hpMax, c.hp + action.amount),
        })),
      };
    case "setHp":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({
          ...c,
          hp: Math.max(0, Math.min(c.hpMax, action.value)),
        })),
      };
    case "toggleRevealed":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({
          ...c,
          revealed: !c.revealed,
        })),
      };
    case "revealAll":
      return {
        ...state,
        order: state.order.map((c) => ({ ...c, revealed: action.value })),
      };
    case "toggleDead":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({ ...c, dead: !c.dead })),
      };
    case "addCondition":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => {
          const rest = c.conditions.filter((x) => x.name !== action.name);
          return {
            ...c,
            conditions: [
              ...rest,
              {
                name: action.name,
                key: action.key,
                value: action.value,
                rounds: action.rounds,
              },
            ],
          };
        }),
      };
    case "removeCondition":
      return {
        ...state,
        order: mapC(state.order, action.id, (c) => ({
          ...c,
          conditions: c.conditions.filter((x) => x.name !== action.name),
        })),
      };
    case "duplicate": {
      const src = state.order.find((c) => c.id === action.id);
      if (!src || src.kind === "hazard") return state;
      const copy: Combatant = {
        ...src,
        id: nextId("cr"),
        conditions: [],
        dead: false,
        hp: src.hpMax,
        initiative: null,
      };
      return { ...state, order: renumber([...state.order, copy]) };
    }
    case "remove":
      return {
        ...state,
        order: renumber(state.order.filter((c) => c.id !== action.id)),
      };
    case "move": {
      const idx = state.order.findIndex((c) => c.id === action.id);
      const j = idx + action.dir;
      if (idx < 0 || j < 0 || j >= state.order.length) return state;
      const order = [...state.order];
      [order[idx], order[j]] = [order[j], order[idx]];
      return { ...state, order };
    }
    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/* Сохранение (localStorage) — переживает поворот и process death      */
/* ------------------------------------------------------------------ */

export const TRACKER_KEY = "rnr-tracker";

export function saveTracker(state: TrackerState): void {
  try {
    window.localStorage.setItem(TRACKER_KEY, JSON.stringify(state));
  } catch {
    //
  }
}

export function loadTracker(): TrackerState | null {
  try {
    const raw = window.localStorage.getItem(TRACKER_KEY);
    return raw ? (JSON.parse(raw) as TrackerState) : null;
  } catch {
    return null;
  }
}

export function clearTracker(): void {
  try {
    window.localStorage.removeItem(TRACKER_KEY);
  } catch {
    //
  }
}
