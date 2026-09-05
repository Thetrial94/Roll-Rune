/**
 * Шаги игроков на столе мастера.
 *
 * Стол односторонний: мастер выкладывает выжимку карты, игроки её читают.
 * Но за настоящим столом фишку двигает тот, чей ход, а не тот, у кого лежит
 * карта, — и просить мастера «подвинь меня на две клетки влево» каждый раунд
 * утомительно. Поэтому здесь появляется обратная дорожка: игрок отправляет
 * один шаг своей фишки, мастер его подхватывает и применяет к своей карте.
 *
 * Дорожка нарочно узкая. Уезжает не карта и не состояние, а три числа: какую
 * фишку, куда по горизонтали и куда по вертикали. Всё остальное — хиты,
 * состояния, туман, чужие фишки — остаётся у мастера, и подделать их отсюда
 * нельзя: сервер записывает шаг как есть, а хозяин карты остаётся один.
 *
 * Шаги живут недолго и хранятся по одному на фишку: следующий шаг той же
 * фишки затирает предыдущий. Мастеру важно, где фишка сейчас, а не как она
 * туда шла, а короткий список не разрастается за вечер игры.
 */

/**
 * Что игрок присылает со своего стола.
 *
 * Дорожка одна на два случая, потому что они об одном и том же — «вот эта
 * клетка». Шаг двигает фишку, метка ничего не двигает: она вспыхивает у
 * мастера и гаснет. За столом это заменяет «нет, левее, вон туда».
 */
export type TableMoveKind = "move" | "ping";

/** Один шаг: фишка и клетка, в которую её поставил игрок. */
export interface TableMove {
  /** Идентификатор фишки на карте мастера. */
  token: string;
  x: number;
  y: number;
  /** Когда сервер принял шаг. Ставится сервером, не клиентом. */
  at: string;
  /** Имя игрока — мастеру видно, кто ходил. */
  by?: string;
  /** Шаг двигает фишку, метка только показывает на клетку. */
  kind?: TableMoveKind;
}

/** Сколько шаг ждёт мастера. Дольше — это уже не шаг, а прошлый бой. */
export const MOVE_TTL_MS = 10 * 60 * 1000;

/** Предел списка: у стола не бывает шестидесяти фишек игроков. */
export const MAX_MOVES = 60;

const MAX_NAME = 64;
const MAX_CELL = 500;

function cell(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 0 || rounded > MAX_CELL) return null;
  return rounded;
}

/**
 * Разбор того, что прислал игрок. Данные чужие и непроверенные: их принимает
 * открытая ручка, куда пускают по коду стола, поэтому здесь отсекается всё,
 * что не является тремя числами и именем.
 */
export function parseMove(raw: unknown, at: string): TableMove | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;

  const token = typeof data.token === "string" ? data.token.trim() : "";
  if (!token || token.length > MAX_NAME) return null;

  const x = cell(data.x);
  const y = cell(data.y);
  if (x === null || y === null) return null;

  const by =
    typeof data.by === "string" && data.by.trim()
      ? data.by.trim().slice(0, MAX_NAME)
      : undefined;

  const kind: TableMoveKind = data.kind === "ping" ? "ping" : "move";
  const move: TableMove = { token, x, y, at };
  if (by) move.by = by;
  if (kind === "ping") move.kind = kind;
  return move;
}

/** Разбор списка, прочитанного из хранилища: он тоже мог прийти испорченным. */
export function parseMoves(raw: unknown): TableMove[] {
  if (!Array.isArray(raw)) return [];
  const out: TableMove[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const at = (item as { at?: unknown }).at;
    if (typeof at !== "string") continue;
    const move = parseMove(item, at);
    if (move) out.push(move);
  }
  return out;
}

/**
 * Добавить шаг к списку. Прежний шаг той же фишки уходит: мастеру нужно
 * последнее положение, а не дорожка следов. Заодно выбрасывается всё, что
 * пролежало дольше срока, — иначе список рос бы весь вечер.
 */
function slot(move: TableMove): string {
  // Метка и шаг одной фишки друг друга не затирают: игрок показывает на клетку
  // и продолжает стоять там, где стоял.
  return `${move.kind ?? "move"}:${move.token}`;
}

export function mergeMove(
  moves: TableMove[],
  move: TableMove,
  nowMs: number = Date.parse(move.at),
): TableMove[] {
  const fresh = moves.filter(
    (m) => slot(m) !== slot(move) && nowMs - Date.parse(m.at) < MOVE_TTL_MS,
  );
  fresh.push(move);
  return fresh.slice(-MAX_MOVES);
}

/**
 * Что из списка мастер ещё не применял.
 *
 * Применять всё подряд нельзя: мастер сам двигает фишки, и старый шаг игрока
 * при каждом опросе возвращал бы фишку назад — перетаскивание у мастера
 * перестало бы держаться. Поэтому по каждой фишке помнится время последнего
 * применённого шага, и берутся только те, что новее.
 */
export function pendingMoves(
  moves: TableMove[],
  applied: Record<string, string>,
): TableMove[] {
  return moves.filter((m) => {
    const last = applied[slot(m)];
    if (!last) return true;
    return Date.parse(m.at) > Date.parse(last);
  });
}

/** Отметки «применено» после того, как шаги легли на карту. */
export function markApplied(
  applied: Record<string, string>,
  moves: TableMove[],
): Record<string, string> {
  const next = { ...applied };
  for (const m of moves) {
    const last = next[slot(m)];
    if (!last || Date.parse(m.at) > Date.parse(last)) next[slot(m)] = m.at;
  }
  return next;
}
