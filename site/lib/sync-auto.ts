/**
 * Когда обмениваться с сервером без напоминаний.
 *
 * Кнопка «Синхронизировать» осталась, но полагаться на неё нельзя: её забывают
 * нажать, а забытый обмен на двух устройствах сразу — это расхождение, которое
 * потом придётся разбирать руками. Поэтому обмен идёт сам.
 *
 * Правил всего три, и каждое отвечает на свой вопрос.
 *
 * Правки должны отлежаться. Мастер, двигающий фишку, за минуту меняет карту
 * десятки раз; отправлять её на каждое движение — значит воевать с самим собой
 * за версию документа. Ждём, пока правки перестанут поступать.
 *
 * Обмен нужен и без правок. На другом устройстве могло измениться что угодно,
 * и узнать об этом можно только спросив. Отсюда редкий плановый обмен.
 *
 * Уход со страницы — последний шанс. Закрывают окно или сворачивают
 * приложение: если не отправить сейчас, правки останутся на этом устройстве
 * до следующего запуска.
 *
 * Решение отделено от таймеров и сети, поэтому проверяется тестами.
 */

/** Сколько ждать тишины после последней правки. */
export const QUIET_MS = 20_000;

/** Как часто спрашивать сервер, даже когда у нас ничего не менялось. */
export const PERIOD_MS = 5 * 60_000;

export interface AutoSyncState {
  /** Когда последний раз завершился обмен. */
  lastAt: number;
  /** Когда появилась последняя неотправленная правка; null — правок нет. */
  dirtyAt: number | null;
  /** Обмен уже идёт: второй запускать нельзя. */
  busy: boolean;
  /** Устройство привязано к серверу. */
  linked: boolean;
  /** Unchanged conflicts wait for a decision; retain dirty data without rapid retries. */
  retryAt?: number;
}

export type SyncReason = "правки" | "плановый" | "уход";

export interface AutoSyncPlan {
  run: boolean;
  reason?: SyncReason;
}

export interface AutoSyncOptions {
  quietMs?: number;
  periodMs?: number;
  /** Страница закрывается или уходит в фон. */
  leaving?: boolean;
}

/** Пора ли обмениваться прямо сейчас. */
export function planSync(
  state: AutoSyncState,
  now: number,
  options: AutoSyncOptions = {},
): AutoSyncPlan {
  const quiet = options.quietMs ?? QUIET_MS;
  const period = options.periodMs ?? PERIOD_MS;

  if (!state.linked || state.busy) return { run: false };
  if (state.retryAt !== undefined && now < state.retryAt) return { run: false };

  // Уходя, отправляем нажитое немедленно: ждать тишины уже некогда.
  if (options.leaving) {
    return state.dirtyAt !== null ? { run: true, reason: "уход" } : { run: false };
  }

  if (state.dirtyAt !== null && now - state.dirtyAt >= quiet) {
    return { run: true, reason: "правки" };
  }

  if (now - state.lastAt >= period) return { run: true, reason: "плановый" };

  return { run: false };
}

/** Через сколько имеет смысл проверить снова. */
export function nextCheckMs(
  state: AutoSyncState,
  now: number,
  options: AutoSyncOptions = {},
): number {
  const quiet = options.quietMs ?? QUIET_MS;
  const period = options.periodMs ?? PERIOD_MS;
  if (!state.linked) return period;
  if (state.retryAt !== undefined && now < state.retryAt) return state.retryAt - now;
  const untilQuiet =
    state.dirtyAt === null ? Infinity : Math.max(0, state.dirtyAt + quiet - now);
  const untilPeriod = Math.max(0, state.lastAt + period - now);
  return Math.min(untilQuiet, untilPeriod);
}

/** A completed request cannot acknowledge edits made after it started. */
export function settleSync(
  state: AutoSyncState,
  startedRevision: number,
  currentRevision: number,
  failed: boolean,
  now: number,
  pendingOnly = false,
): AutoSyncState {
  return {
    ...state,
    busy: false,
    lastAt: now,
    // Retry failures after a quiet interval, including failed initial pulls.
    dirtyAt: failed ? now : startedRevision === currentRevision ? null : state.dirtyAt,
    retryAt: pendingOnly && startedRevision === currentRevision ? now + PERIOD_MS : undefined,
  };
}
