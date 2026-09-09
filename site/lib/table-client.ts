/**
 * Стол на стороне устройства: мастер выкладывает карту, игрок её читает.
 *
 * Обе стороны ходят на сервер напрямую — по адресу привязки, а не через
 * относительный путь: настольное приложение живёт на своей схеме, и запрос
 * к «/api/...» у него перехватило бы офлайновое хранилище.
 *
 * Игроку вход не нужен: код приглашения и есть пропуск. Поэтому у гостя
 * хранится только адрес сервера и код, а токена нет.
 */

import {
  DEFAULT_SERVER_URL,
  loadLink,
  normalizeUrl,
  describeFetchError,
} from "@/lib/server-link";
import {
  isTableCode,
  normalizeTableCode,
  parseSnapshot,
  playerSnapshot,
  type TableArea,
  type TableBattle,
  type TableSnapshot,
} from "@/lib/table-share";
import type { TableMove, TableMoveKind } from "@/lib/table-moves";
import type { BattleMap } from "@/lib/map-store";

export const HOST_KEY = "rnr-table-host";
export const GUEST_KEY = "rnr-table-guest";

/** Стол, который ведёт мастер на этом устройстве. */
export interface TableHost {
  code: string;
  /** Карта, которую показываем. Сменил карту — игроки увидят новую. */
  mapId: string | null;
  /** Когда выложили в последний раз. */
  at: string | null;
}

/** Стол, к которому подключился игрок. */
export interface TableGuest {
  url: string;
  code: string;
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    //
  }
}

function parseHost(raw: string | null): TableHost | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<TableHost>;
    if (!data.code || !isTableCode(String(data.code))) return null;
    return {
      code: normalizeTableCode(String(data.code)),
      mapId: data.mapId ? String(data.mapId) : null,
      at: data.at ? String(data.at) : null,
    };
  } catch {
    return null;
  }
}

export function loadHost(): TableHost | null {
  return parseHost(read(HOST_KEY));
}

/** Событие о том, что стол открыли или закрыли в этой же вкладке. */
export const HOST_EVENT = "rnr-table-host-change";

export function saveHost(host: TableHost | null): void {
  write(HOST_KEY, host ? JSON.stringify(host) : null);
  try {
    window.dispatchEvent(new CustomEvent(HOST_EVENT));
  } catch {
    // Не браузер — подписчиков всё равно нет.
  }
}

/*
 * Чтение стола для экрана. Разобранная запись кэшируется: React спрашивает
 * снимок на каждой отрисовке и сравнивает его по ссылке, а новый объект при
 * каждом вызове означал бы бесконечную перерисовку.
 */
let hostCache: { raw: string | null; value: TableHost | null } = {
  raw: "\u0000",
  value: null,
};

export function hostSnapshot(): TableHost | null {
  const raw = read(HOST_KEY);
  if (raw !== hostCache.raw) hostCache = { raw, value: parseHost(raw) };
  return hostCache.value;
}

/** На сервере при предварительной отрисовке стола ещё нет. */
export function hostServerSnapshot(): TableHost | null {
  return null;
}

export function subscribeHost(listener: () => void): () => void {
  window.addEventListener(HOST_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(HOST_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function parseGuest(raw: string | null): TableGuest | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<TableGuest>;
    if (!data.code || !isTableCode(String(data.code))) return null;
    return {
      url: normalizeUrl(String(data.url ?? "")) || guestDefaultUrl(),
      code: normalizeTableCode(String(data.code)),
    };
  } catch {
    return null;
  }
}

export function loadGuest(): TableGuest | null {
  return parseGuest(read(GUEST_KEY));
}

/** Событие о том, что игрок подсел к столу или ушёл из-за него в этой вкладке. */
export const GUEST_EVENT = "rnr-table-guest-change";

export function saveGuest(guest: TableGuest | null): void {
  write(GUEST_KEY, guest ? JSON.stringify(guest) : null);
  try {
    window.dispatchEvent(new CustomEvent(GUEST_EVENT));
  } catch {
    // Не браузер — подписчиков всё равно нет.
  }
}

/*
 * Чтение места игрока за столом — тем же способом, что и стол мастера выше.
 * Разобранная запись кэшируется: React спрашивает снимок на каждой отрисовке и
 * сравнивает его по ссылке, а новый объект при каждом вызове означал бы
 * бесконечную перерисовку.
 */
let guestCache: { raw: string | null; value: TableGuest | null } = {
  raw: "\u0000",
  value: null,
};

export function guestSnapshot(): TableGuest | null {
  const raw = read(GUEST_KEY);
  if (raw !== guestCache.raw) guestCache = { raw, value: parseGuest(raw) };
  return guestCache.value;
}

/** На сервере при предварительной отрисовке за столом ещё никого нет. */
export function guestServerSnapshot(): TableGuest | null {
  return null;
}

export function subscribeGuest(listener: () => void): () => void {
  window.addEventListener(GUEST_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(GUEST_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Адрес сервера для игрока. Если приложение уже привязано к серверу, берём
 * его: скорее всего мастер и игрок живут на одном. Иначе — общий адрес.
 */
export function guestDefaultUrl(): string {
  return loadLink()?.url || DEFAULT_SERVER_URL;
}

/* ------------------------------------------------------------------ */
/* Сколько ждать между отправками                                      */
/* ------------------------------------------------------------------ */

/**
 * Карта меняется на каждом шаге фишки, а слать её каждый раз незачем: игроки
 * не заметят разницы в секунду, а сервер получит поток запросов. Поэтому между
 * отправками выдерживается пауза, и внутри неё правки копятся.
 */
export const PUBLISH_GAP_MS = 3000;

/** Через сколько миллисекунд отправлять накопившиеся правки. */
export function publishDelay(
  lastAt: number | null,
  now: number,
  gap = PUBLISH_GAP_MS,
): number {
  if (lastAt === null) return 0;
  return Math.max(0, gap - (now - lastAt));
}

/** Как часто игрок спрашивает сервер о новой версии карты. */
export const POLL_MS = 3000;

/* ------------------------------------------------------------------ */
/* Сеть                                                                */
/* ------------------------------------------------------------------ */

export type TableResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Выложить карту игрокам. Требует привязки к серверу: подписываемся токеном. */
export async function publishTable(
  code: string,
  map: BattleMap,
  title?: string,
  /** Ход боя: очередь и раунд уезжают игрокам вместе с картой. */
  battle?: TableBattle,
  /** Область заклинания, поставленная мастером. */
  area?: TableArea,
): Promise<TableResult<{ version: number; at: string }>> {
  const link = loadLink();
  if (!link) {
    return {
      ok: false,
      error: "Стол работает через сервер: привяжите приложение в «Ещё → Сервер»",
    };
  }
  const snapshot = playerSnapshot(
    map,
    new Date().toISOString(),
    title,
    battle,
    area,
  );
  try {
    const res = await fetch(`${link.url}/api/table`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${link.token}`,
      },
      body: JSON.stringify({ code, value: JSON.stringify(snapshot) }),
    });
    if (res.status === 409) {
      return { ok: false, error: "Этот код занят другим мастером — смените код" };
    }
    if (res.status === 404) {
      return {
        ok: false,
        error: "Сервер не знает про стол: выложите на него свежую версию (workflow deploy)",
      };
    }
    if (!res.ok) return { ok: false, error: `Сервер ответил ${res.status}` };
    const data = (await res.json()) as { version?: number; updatedAt?: string };
    return {
      ok: true,
      data: { version: data.version ?? 0, at: data.updatedAt ?? snapshot.at },
    };
  } catch (error) {
    return { ok: false, error: describeFetchError(error) };
  }
}

/** Убрать карту со стола. */
export async function closeTable(code: string): Promise<TableResult<true>> {
  const link = loadLink();
  if (!link) return { ok: false, error: "Приложение не привязано к серверу" };
  try {
    const res = await fetch(`${link.url}/api/table?code=${encodeURIComponent(code)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${link.token}` },
    });
    if (!res.ok && res.status !== 404) {
      return { ok: false, error: `Сервер ответил ${res.status}` };
    }
    return { ok: true, data: true };
  } catch (error) {
    return { ok: false, error: describeFetchError(error) };
  }
}

/**
 * Забрать карту стола. Версия нужна, чтобы не перерисовывать поле, когда у
 * мастера ничего не менялось.
 */
export async function fetchTable(
  url: string,
  code: string,
  /**
   * Версия, которая уже есть у игрока. Если у мастера с тех пор ничего не
   * менялось, сервер не присылает карту заново — приходит короткий ответ, и
   * поле не перерисовывается. Опрос идёт каждые три секунды, а карта меняется
   * куда реже, поэтому почти все ответы будут именно такими.
   */
  since?: number,
): Promise<
  TableResult<{ snapshot: TableSnapshot | null; version: number; unchanged: boolean }>
> {
  if (!isTableCode(code)) return { ok: false, error: "Неверный код стола" };
  const base = normalizeUrl(url) || guestDefaultUrl();
  try {
    const sinceParam =
      typeof since === "number" && Number.isFinite(since) && since > 0
        ? `&since=${since}`
        : "";
    const res = await fetch(
      `${base}/api/table?code=${encodeURIComponent(normalizeTableCode(code))}${sinceParam}`,
      { cache: "no-store" },
    );
    if (res.status === 404) {
      return { ok: false, error: "Стол не найден: проверьте код или попросите мастера открыть его" };
    }
    if (!res.ok) return { ok: false, error: `Сервер ответил ${res.status}` };
    const data = (await res.json()) as {
      value?: string;
      version?: number;
      unchanged?: boolean;
    };
    if (data.unchanged) {
      return {
        ok: true,
        data: { snapshot: null, version: data.version ?? 0, unchanged: true },
      };
    }
    const snapshot = data.value ? parseSnapshot(data.value) : null;
    if (!snapshot) return { ok: false, error: "Сервер прислал непонятную карту" };
    return {
      ok: true,
      data: { snapshot, version: data.version ?? 0, unchanged: false },
    };
  } catch (error) {
    return { ok: false, error: describeFetchError(error) };
  }
}

/* ------------------------------------------------------------------ */
/* Шаги игроков                                                        */
/* ------------------------------------------------------------------ */

/**
 * Игрок двигает свою фишку. Уезжают три числа и имя: какую фишку, в какую
 * клетку и кто ходил. Вход не нужен — пропуск тот же код стола.
 */
export async function sendTableMove(
  url: string,
  code: string,
  token: string,
  x: number,
  y: number,
  by?: string,
  kind: TableMoveKind = "move",
): Promise<TableResult<{ version: number }>> {
  if (!isTableCode(code)) return { ok: false, error: "Неверный код стола" };
  const base = normalizeUrl(url) || guestDefaultUrl();
  try {
    const res = await fetch(`${base}/api/table/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: normalizeTableCode(code),
        token,
        x,
        y,
        ...(by ? { by } : {}),
        ...(kind === "ping" ? { kind } : {}),
      }),
    });
    if (res.status === 404) {
      return { ok: false, error: "Мастер закрыл стол" };
    }
    if (!res.ok) return { ok: false, error: `Сервер ответил ${res.status}` };
    const data = (await res.json()) as { version?: number };
    return { ok: true, data: { version: data.version ?? 0 } };
  } catch (error) {
    return { ok: false, error: describeFetchError(error) };
  }
}

/**
 * Мастер забирает шаги игроков. Версия — та же уловка, что и с картой: пока
 * никто не ходил, приходит короткий ответ.
 */
export async function fetchTableMoves(
  url: string,
  code: string,
  since?: number,
): Promise<TableResult<{ moves: TableMove[]; version: number; unchanged: boolean }>> {
  if (!isTableCode(code)) return { ok: false, error: "Неверный код стола" };
  const base = normalizeUrl(url) || guestDefaultUrl();
  const sinceParam =
    typeof since === "number" && Number.isFinite(since) && since > 0
      ? `&since=${since}`
      : "";
  try {
    const res = await fetch(
      `${base}/api/table/move?code=${encodeURIComponent(normalizeTableCode(code))}${sinceParam}`,
      { cache: "no-store" },
    );
    if (!res.ok) return { ok: false, error: `Сервер ответил ${res.status}` };
    const data = (await res.json()) as {
      moves?: TableMove[];
      version?: number;
      unchanged?: boolean;
    };
    return {
      ok: true,
      data: {
        moves: Array.isArray(data.moves) ? data.moves : [],
        version: data.version ?? 0,
        unchanged: !!data.unchanged,
      },
    };
  } catch (error) {
    return { ok: false, error: describeFetchError(error) };
  }
}
