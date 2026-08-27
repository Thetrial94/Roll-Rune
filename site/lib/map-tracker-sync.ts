/**
 * Карта и трекер в обе стороны.
 *
 * Хиты попадали на фишку один раз — при расстановке из трекера, — и дальше
 * фишка и участник боя жили порознь: побил противника на карте, а в трекере он
 * целый. Здесь связь двусторонняя.
 *
 * Связь идёт по `combatantId`: фишка помнит участника, из которого поставлена.
 * Фишки без него (свои значки, состав группы) не трогаются вовсе.
 *
 * Обе функции чистые и возвращают исходную ссылку, когда менять нечего, —
 * это и защищает от бесконечного круга «карта обновила трекер, трекер обновил
 * карту».
 */

import type { BattleMap, MapToken } from "./map-store";
import type { Combatant } from "./tracker";

export interface HpSnapshot {
  hp: number;
  hpMax: number;
  dead: boolean;
}

function snapshotOf(c: Combatant): HpSnapshot {
  return { hp: c.hp, hpMax: c.hpMax, dead: !!c.dead };
}

/** Хиты участников боя по идентификатору — для сверки с фишками. */
export function combatantHp(order: Combatant[]): Record<string, HpSnapshot> {
  const out: Record<string, HpSnapshot> = {};
  for (const c of order) out[c.id] = snapshotOf(c);
  return out;
}

function tokenNeedsUpdate(token: MapToken, snap: HpSnapshot): boolean {
  return (
    token.hp !== snap.hp ||
    token.hpMax !== snap.hpMax ||
    !!token.dead !== snap.dead
  );
}

/**
 * Тянет хиты с трекера на фишки. Мастер бил в трекере — на карте это видно.
 */
export function pullTokensFromTracker(
  map: BattleMap,
  order: Combatant[],
): BattleMap {
  if (map.tokens.length === 0 || order.length === 0) return map;
  const byId = combatantHp(order);

  let changed = false;
  const tokens = map.tokens.map((token) => {
    if (!token.combatantId) return token;
    const snap = byId[token.combatantId];
    if (!snap || !tokenNeedsUpdate(token, snap)) return token;
    changed = true;
    return { ...token, hp: snap.hp, hpMax: snap.hpMax, dead: snap.dead };
  });

  return changed ? { ...map, tokens } : map;
}

/**
 * Толкает хиты с фишек в очередь боя. Мастер бил на карте — в трекере тоже.
 * Фишка без хитов (её ставили не из трекера) участника не трогает.
 */
export function pushTokensToTracker(
  order: Combatant[],
  tokens: MapToken[],
): Combatant[] {
  if (order.length === 0 || tokens.length === 0) return order;

  const byCombatant = new Map<string, MapToken>();
  for (const token of tokens) {
    if (token.combatantId && typeof token.hp === "number") {
      byCombatant.set(token.combatantId, token);
    }
  }
  if (byCombatant.size === 0) return order;

  let changed = false;
  const next = order.map((c) => {
    const token = byCombatant.get(c.id);
    if (!token || typeof token.hp !== "number") return c;
    const hpMax = typeof token.hpMax === "number" ? token.hpMax : c.hpMax;
    const hp = Math.max(0, Math.min(hpMax, token.hp));
    const dead = !!token.dead;
    if (c.hp === hp && c.hpMax === hpMax && !!c.dead === dead) return c;
    changed = true;
    return { ...c, hp, hpMax, dead };
  });

  return changed ? next : order;
}

/** Что связано, а что разошлось — для подписи на экране карт. */
export function linkStats(
  map: BattleMap,
  order: Combatant[],
): { linked: number; loose: number; drifted: number } {
  const byId = combatantHp(order);
  let linked = 0;
  let loose = 0;
  let drifted = 0;

  for (const token of map.tokens) {
    const snap = token.combatantId ? byId[token.combatantId] : undefined;
    if (!snap) {
      loose += 1;
      continue;
    }
    linked += 1;
    if (tokenNeedsUpdate(token, snap)) drifted += 1;
  }

  return { linked, loose, drifted };
}
