/**
 * Связь офлайнового приложения с сервером.
 *
 * Настольная и телефонная версии живут на своей схеме (`app://` и локальные
 * ресурсы), поэтому куку сервера они держать не могут. Вместо неё — токен:
 * приложение один раз входит по почте и паролю, получает его и прикладывает к
 * каждому запросу синхронизации.
 *
 * Адрес сервера и токен лежат в хранилище устройства. Пока их нет, приложение
 * работает как раньше — полностью само по себе.
 */

export const LINK_KEY = "rnr-server";

/**
 * Адрес сервера по умолчанию: с него скачиваются обновления и к нему
 * подключается игрок за столом, если приложение ещё не привязано.
 */
export const DEFAULT_SERVER_URL =
  "https://bba9698p129mamqij2fe.containers.yandexcloud.net";

import { REFRESHED_TOKEN_HEADER, isTokenExpired } from "@/lib/token-refresh";

export interface ServerLink {
  /** Адрес сервера без завершающего слэша. */
  url: string;
  token: string;
  email: string;
  /** Creation time returned by the authenticated server; distinguishes re-created accounts. */
  accountCreatedAt?: string;
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function parseLink(raw: string | null): ServerLink | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<ServerLink>;
    if (!data.url || !data.token) return null;
    return {
      url: normalizeUrl(String(data.url)),
      token: String(data.token),
      email: String(data.email ?? ""),
      ...(typeof data.accountCreatedAt === "string" && data.accountCreatedAt ? { accountCreatedAt: data.accountCreatedAt } : {}),
    };
  } catch {
    return null;
  }
}

export function loadLink(): ServerLink | null {
  try {
    return parseLink(window.localStorage.getItem(LINK_KEY));
  } catch {
    return null;
  }
}

export function saveLink(link: ServerLink | null): void {
  try {
    if (link) {
      window.localStorage.setItem(LINK_KEY, JSON.stringify(link));
    } else {
      window.localStorage.removeItem(LINK_KEY);
    }
  } catch {
    //
  }
  // Оповещение подписчиков — вещь вспомогательная: если среда его не умеет
  // (тесты, серверный проход), связь всё равно уже сохранена, и ронять из-за
  // этого привязку нельзя.
  try {
    window.dispatchEvent(new StorageEvent("storage", { key: LINK_KEY }));
  } catch {
    //
  }
}

/**
 * Сервер отказал по причине входа: токен просрочен или не признан. Отдельный
 * вид ошибки нужен, чтобы экран говорил «войдите заново», а не «нет связи».
 */
export class AuthExpiredError extends Error {
  constructor() {
    super("Сессия истекла");
    this.name = "AuthExpiredError";
  }
}

/** По сроку в самом токене: пора входить заново, не дожидаясь отказа сервера. */
export function linkExpired(link: ServerLink | null, nowMs = Date.now()): boolean {
  return link !== null && isTokenExpired(link.token, Math.floor(nowMs / 1000));
}

/**
 * Сервер на успешный запрос может прислать продлённый токен. Подхватываем его
 * молча: пока приложением пользуются, входить заново не приходится.
 */
export function adoptRefreshedToken(res: Response, requestedLink: ServerLink | null): void {
  const fresh = res.headers.get(REFRESHED_TOKEN_HEADER);
  if (!fresh) return;
  const current = loadLink();
  // A delayed response must not overwrite a subsequent login or logout.
  if (!current || !requestedLink || current.url !== requestedLink.url ||
      current.token !== requestedLink.token || current.token === fresh) return;
  saveLink({ ...current, token: fresh });
}

/**
 * Полный адрес запроса к серверу. Если связь не настроена, возвращается
 * относительный путь — так работает сайт, где сервер свой.
 */
export function apiUrl(path: string, link: ServerLink | null): string {
  return link ? `${link.url}${path}` : path;
}

export function authHeaders(link: ServerLink | null): Record<string, string> {
  return link ? { Authorization: `Bearer ${link.token}` } : {};
}

/** Причина, по которой сорвался запрос, человеческими словами. */
export function describeFetchError(error: unknown): string {
  const message =
    error instanceof Error && error.message ? error.message : String(error);
  return message.slice(0, 120);
}

/**
 * Привязка идёт в два захода, чтобы по ответу было видно, где именно затык.
 *
 * Сначала простой GET на `/api/health`: он не требует предварительного запроса
 * разрешений и падает только при настоящих бедах — нет интернета, не тот
 * адрес, сервер не поднялся, устройство не доверяет его сертификату. Потом
 * POST за токеном: если первый прошёл, а второй сорвался, дело не в сети,
 * а в правах доступа между приложением и сервером.
 *
 * Раньше на любой сбой показывалась одна фраза «Не удалось связаться с
 * сервером» — по ней нельзя было понять, что чинить.
 */
export async function linkToServer(
  url: string,
  email: string,
  password: string,
): Promise<{ ok: true; link: ServerLink } | { ok: false; error: string }> {
  const base = normalizeUrl(url);
  if (!base) return { ok: false, error: "Укажите адрес сервера" };

  try {
    const probe = await fetch(`${base}/api/health`, { cache: "no-store" });
    if (!probe.ok) {
      return {
        ok: false,
        error: `Сервер по адресу ${base} ответил ${probe.status}. Проверьте адрес.`,
      };
    }
  } catch (error) {
    return {
      ok: false,
      error:
        `Сервер ${base} недоступен с этого устройства (${describeFetchError(error)}). ` +
        "Проверьте интернет и адрес: он должен открываться в браузере телефона.",
    };
  }

  try {
    const res = await fetch(`${base}/api/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 401) {
      return { ok: false, error: "Неверная почта или пароль" };
    }
    if (res.status === 404) {
      return {
        ok: false,
        error:
          "Сервер отвечает, но не знает про вход с устройства. " +
          "Похоже, на нём старая версия — выложите её заново (workflow deploy).",
      };
    }
    if (!res.ok) {
      if (res.status === 409 || res.status === 403) {
        const detail = await res.json().catch(() => null) as { error?: unknown } | null;
        if (typeof detail?.error === "string" && detail.error) return { ok: false, error: detail.error.slice(0, 300) };
      }
      return { ok: false, error: `Сервер ответил ${res.status}` };
    }
    const data = (await res.json()) as { token?: string; user?: { createdAt?: unknown } };
    if (!data.token) return { ok: false, error: "Сервер не выдал токен" };
    const link: ServerLink = { url: base, token: data.token, email,
      ...(typeof data.user?.createdAt === "string" && data.user.createdAt ? { accountCreatedAt: data.user.createdAt } : {}),
    };
    saveLink(link);
    return { ok: true, link };
  } catch (error) {
    return {
      ok: false,
      error:
        `Сервер отвечает, но вход не прошёл (${describeFetchError(error)}). ` +
        "Это похоже на запрет обмена между приложением и сервером.",
    };
  }
}
