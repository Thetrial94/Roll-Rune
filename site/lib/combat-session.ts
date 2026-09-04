/**
 * Состояние боевой сессии и её синхронизация со столом.
 *
 * Экран боя работает в двух режимах:
 *   "table" — очередь ходов ведёт мастер, порядок приходит с сервера;
 *   "local" — трекер только на этом устройстве (мастер ведёт бой на бумаге).
 *
 * Источник истины по очереди и раунду — мастер. Если серверная версия
 * разошлась с локальной, мы не подменяем состояние молча: поднимаем флаг
 * conflict, интерфейс показывает баннер с явным подтверждением.
 *
 * Транспорт намеренно вынесен в CombatTransport: пока серверной части нет,
 * подставляется NullTransport и режим "local" работает без изменений в UI.
 */

import { weaponHasTrait } from "@/lib/pf2e-weapons";

export type CombatantKind = "player" | "ally" | "foe";

export interface Combatant {
  id: string;
  name: string;
  kind: CombatantKind;
  initiative: number;
  hp: number;
  hpMax: number;
  /** Ставится участнику, за которого играет это устройство. */
  isSelf?: boolean;
  /** Нет связи — ход можно пропустить вручную. */
  offline?: boolean;
  conditions?: string[];
  /**
   * КД участника. Есть не всегда: игрок знает КД противника, только если бой
   * ведёт он сам или мастер открыл числа. Без неё экран показывает бонус
   * атаки, но не говорит, сколько нужно выбросить.
   */
  ac?: number;
}

export interface CombatState {
  /** Отсортирован по убыванию инициативы. */
  order: Combatant[];
  turnIndex: number;
  round: number;
  /** Потрачено действий в текущем ходу, 0..3. */
  actionsSpent: number;
  reactionSpent: boolean;
  /** Сколько ударов уже сделано в ходу — даёт штраф за серию атак. */
  strikeCount: number;
  targetId: string | null;
  log: CombatLogEntry[];
  /** Версия состояния для разрешения конфликтов со столом. */
  revision: number;
}

export interface CombatLogEntry {
  id: string;
  text: string;
  at: number;
}

export type CombatAction =
  | { type: "damage"; id: string; amount: number }
  | { type: "heal"; id: string; amount: number }
  | { type: "spendAction" }
  | { type: "resetActions" }
  | { type: "toggleReaction" }
  | { type: "setTarget"; id: string }
  | { type: "strike"; weapon: string; bonus: number; log: string }
  /** Запись в журнал без изменения хода: сотворённое заклинание, например. */
  | { type: "note"; text: string }
  | { type: "endTurn" }
  | { type: "jumpTo"; index: number }
  | { type: "toggleCondition"; id: string; condition: string }
  | { type: "adopt"; state: CombatState };

/**
 * Штраф за серию атак: вторая атака −5, третья и далее −10. Ловким оружием
 * (agile) штраф меньше — −4 и −8; раньше этого различия не было вовсе, и
 * дуэлянт с кинжалом бил по тем же числам, что воин двуручником.
 *
 * Оружие передаётся по названию: свойство берётся из таблицы оружия, так что
 * вызывающему не нужно ничего знать про признаки.
 */
export function multipleAttackPenalty(
  strikeCount: number,
  weaponName?: string,
): number {
  const agile = weaponName ? weaponHasTrait(weaponName, "ловкое") : false;
  const step = agile ? 4 : 5;
  return Math.min(step * 2, strikeCount * step);
}

/**
 * Бросок к20 для боевого экрана. Вынесен из компонента: вызов Math.random
 * прямо в теле рендера ломает правило чистоты React-компонентов.
 */
export function rollD20(): number {
  return 1 + Math.floor(Math.random() * 20);
}

export function signed(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
}

function entry(text: string): CombatLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    at: Date.now(),
  };
}

function withLog(state: CombatState, text: string): CombatState {
  return { ...state, log: [entry(text), ...state.log].slice(0, 50) };
}

function mapCombatant(
  state: CombatState,
  id: string,
  fn: (c: Combatant) => Combatant,
): Combatant[] {
  return state.order.map((c) => (c.id === id ? fn(c) : c));
}

export function combatReducer(
  state: CombatState,
  action: CombatAction,
): CombatState {
  const bump = (next: CombatState): CombatState => ({
    ...next,
    revision: state.revision + 1,
  });

  switch (action.type) {
    case "damage": {
      const target = state.order.find((c) => c.id === action.id);
      const next = {
        ...state,
        order: mapCombatant(state, action.id, (c) => ({
          ...c,
          hp: Math.max(0, c.hp - action.amount),
        })),
      };
      return bump(
        withLog(next, `${target?.name ?? "—"}: −${action.amount} урона`),
      );
    }

    case "heal": {
      const target = state.order.find((c) => c.id === action.id);
      const next = {
        ...state,
        order: mapCombatant(state, action.id, (c) => ({
          ...c,
          hp: Math.min(c.hpMax, c.hp + action.amount),
        })),
      };
      return bump(
        withLog(next, `${target?.name ?? "—"}: +${action.amount} лечения`),
      );
    }

    case "spendAction":
      return bump({
        ...state,
        actionsSpent: state.actionsSpent >= 3 ? 0 : state.actionsSpent + 1,
      });

    case "resetActions":
      return bump({ ...state, actionsSpent: 0, strikeCount: 0 });

    case "toggleReaction":
      return bump({ ...state, reactionSpent: !state.reactionSpent });

    case "setTarget":
      return bump({ ...state, targetId: action.id });

    case "strike":
      return bump(
        withLog(
          {
            ...state,
            strikeCount: state.strikeCount + 1,
            actionsSpent: Math.min(3, state.actionsSpent + 1),
          },
          action.log,
        ),
      );

    // Заклинание стоит обычно два действия, но бывает и одно, и три, поэтому
    // счётчик действий здесь не трогаем: игрок отмечает их сам. В журнал
    // запись попадает — за столом важно помнить, что уже сотворили.
    case "note":
      return bump(withLog(state, action.text));

    case "endTurn": {
      const nextIndex = (state.turnIndex + 1) % state.order.length;
      const wrapped = nextIndex === 0;
      const next: CombatState = {
        ...state,
        turnIndex: nextIndex,
        round: wrapped ? state.round + 1 : state.round,
        actionsSpent: 0,
        strikeCount: 0,
        reactionSpent: wrapped ? false : state.reactionSpent,
      };
      return bump(
        withLog(
          next,
          wrapped
            ? `Начало раунда ${next.round}`
            : `Ход: ${state.order[nextIndex].name}`,
        ),
      );
    }

    case "jumpTo":
      return bump({
        ...state,
        turnIndex: action.index,
        actionsSpent: 0,
        strikeCount: 0,
      });

    case "toggleCondition":
      return bump({
        ...state,
        order: mapCombatant(state, action.id, (c) => {
          const list = c.conditions ?? [];
          return {
            ...c,
            conditions: list.includes(action.condition)
              ? list.filter((x) => x !== action.condition)
              : [...list, action.condition],
          };
        }),
      });

    // Принятие серверной версии — только по явному подтверждению игрока.
    case "adopt":
      return { ...action.state, revision: action.state.revision };

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/* Транспорт                                                           */
/* ------------------------------------------------------------------ */

export interface CombatTransport {
  /** Подписка на состояние от мастера. Возвращает отписку. */
  subscribe(onState: (state: CombatState) => void): () => void;
  /** Отправка локального изменения на стол. */
  publish(state: CombatState): void;
}

/** Заглушка на время, пока серверной части нет: режим "local". */
export const NullTransport: CombatTransport = {
  subscribe() {
    return () => {};
  },
  publish() {},
};

/**
 * Вебсокет-транспорт. Событий немного и они мелкие, поэтому шлём
 * состояние целиком — дельты избыточны.
 *
 * Ожидаемый контракт сервера:
 *   → { type: "state", state: CombatState }   от сервера клиенту
 *   ← { type: "patch", state: CombatState }   от клиента серверу
 */
export function createWebSocketTransport(url: string): CombatTransport {
  let socket: WebSocket | null = null;
  let listener: ((state: CombatState) => void) | null = null;
  let queue: CombatState[] = [];

  const connect = () => {
    socket = new WebSocket(url);
    socket.addEventListener("open", () => {
      queue.forEach((s) =>
        socket?.send(JSON.stringify({ type: "patch", state: s })),
      );
      queue = [];
    });
    socket.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data?.type === "state" && listener) listener(data.state);
      } catch {
        //
      }
    });
    // Обрыв связи не должен ронять экран: участник просто помечается offline,
    // локальные изменения копятся в очереди и уходят при восстановлении.
    socket.addEventListener("close", () => {
      setTimeout(connect, 3000);
    });
  };

  return {
    subscribe(onState) {
      listener = onState;
      connect();
      return () => {
        listener = null;
        socket?.close();
        socket = null;
      };
    },
    publish(state) {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "patch", state }));
      } else {
        queue.push(state);
      }
    },
  };
}

/** Разошлись ли очередь или раунд между локальной и серверной версией. */
export function hasOrderConflict(
  local: CombatState,
  remote: CombatState,
): boolean {
  if (local.round !== remote.round) return true;
  if (local.turnIndex !== remote.turnIndex) return true;
  if (local.order.length !== remote.order.length) return true;
  return local.order.some((c, i) => c.id !== remote.order[i].id);
}
