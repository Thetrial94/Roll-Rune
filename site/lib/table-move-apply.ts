/**
 * Шаг игрока со стола, применённый к карте мастера.
 *
 * Правило одно на всех, поэтому и живёт отдельно: применяют шаг два экрана —
 * карты и боевой, — и если бы проверка была написана в каждом, они бы
 * разъехались ровно так же, как разъезжались состояния, очередь и умирание.
 *
 * Доверять присланному на слово нельзя: сервер пускает к столу по коду, а код
 * знают все за столом. Проверок две. Первая: двигаются только фишки вида
 * «игрок» — противник, ловушка и метка остаются мастерскими. Вторая: фишка
 * должна быть той, кем игрок назвался, — имя в шаге и имя фишки должны
 * совпасть. Это не защита от злого умысла (имя можно написать любое), а защита
 * от путаницы: двое игроков за одним столом не двигают друг друга по ошибке.
 */

import { moveToken, type MapsState } from "@/lib/map-store";
import type { TableMove } from "@/lib/table-moves";

function same(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function applyPlayerMove(state: MapsState, move: TableMove): MapsState {
  const map = state.maps.find((m) => m.id === state.currentId);
  const token = map?.tokens.find((t) => t.id === move.token);
  if (!map || !token || token.kind !== "player") return state;
  if (!move.by || !same(move.by, token.name)) return state;
  return moveToken(state, map.id, move.token, move.x, move.y);
}
