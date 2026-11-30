/**
 * Что сейчас с синхронизацией, одним словом для экрана.
 *
 * Обмен идёт сам, без кнопки, а значит человек не видит, работает он или
 * тихо умер. Состояние последнего обмена запоминается и показывается строкой
 * «Синхронизировано 2 минуты назад» или «Нужно войти заново». Прежний экран на
 * любой сбой писал «нет связи с сервером», даже когда причиной был просроченный
 * вход: чинить по такой подсказке было нечего.
 */

export const STATUS_KEY = "rnr-sync-status";
export const STATUS_EVENT = "rnr-sync-status-changed";

export type SyncState = "ok" | "offline" | "auth" | "error";

export interface SyncStatus {
  state: SyncState;
  /** Когда это состояние установилось, миллисекунды. */
  at: number;
  /** Когда обмен последний раз прошёл удачно; null — ещё ни разу. */
  okAt: number | null;
}

interface OutcomeLike {
  error?: string;
  networkError?: boolean;
  authExpired?: boolean;
}

/** Итог прохода обмена одним состоянием. */
export function stateOf(outcomes: OutcomeLike[]): SyncState {
  if (outcomes.some((o) => o.authExpired)) return "auth";
  if (outcomes.length > 0 && outcomes.every((o) => o.error && o.networkError !== false)) return "offline";
  if (outcomes.some((o) => o.error)) return "error";
  return "ok";
}

export function nextStatus(
  previous: SyncStatus | null,
  outcomes: OutcomeLike[],
  now: number,
): SyncStatus {
  const state = stateOf(outcomes);
  return {
    state,
    at: now,
    okAt: state === "ok" ? now : (previous?.okAt ?? null),
  };
}

export function parseStatus(raw: string | null): SyncStatus | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SyncStatus>;
    if (data.state !== "ok" && data.state !== "offline" && data.state !== "auth" && data.state !== "error") {
      return null;
    }
    if (typeof data.at !== "number") return null;
    return {
      state: data.state,
      at: data.at,
      okAt: typeof data.okAt === "number" ? data.okAt : null,
    };
  } catch {
    return null;
  }
}

export function loadStatus(): SyncStatus | null {
  try {
    return parseStatus(window.localStorage.getItem(STATUS_KEY));
  } catch {
    return null;
  }
}

/** Запоминает итог обмена и сообщает экрану. Среда без браузера — молча. */
export function recordOutcomes(outcomes: OutcomeLike[], now = Date.now()): void {
  try {
    const next = nextStatus(loadStatus(), outcomes, now);
    window.localStorage.setItem(STATUS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(STATUS_EVENT));
  } catch {
    //
  }
}

/** «2 минуты назад» — русское склонение без библиотек. */
export function ago(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 45) return "только что";
  const plural = (n: number, one: string, few: string, many: string) => {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  };
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} ${plural(min, "минуту", "минуты", "минут")} назад`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} ${plural(hours, "час", "часа", "часов")} назад`;
  const days = Math.round(hours / 24);
  return `${days} ${plural(days, "день", "дня", "дней")} назад`;
}

/** Строка состояния для экрана. */
export function describeStatus(status: SyncStatus | null, now: number): string {
  if (!status) return "Первый обмен ещё не проходил";
  const last =
    status.okAt === null ? null : `Последний обмен: ${ago(now - status.okAt)}`;
  if (status.state === "ok") return `Синхронизировано ${ago(now - status.at)}`;
  if (status.state === "auth") {
    return "Сессия истекла: войдите заново, данные на устройстве целы";
  }
  if (status.state === "error") {
    return `Часть данных не синхронизирована, обмен повторится${last ? `. ${last}` : ""}`;
  }
  return `Нет связи с сервером, обмен повторится сам${last ? `. ${last}` : ""}`;
}
