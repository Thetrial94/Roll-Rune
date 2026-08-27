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

export interface ServerLink {
  /** Адрес сервера без завершающего слэша. */
  url: string;
  token: string;
  email: string;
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
  window.dispatchEvent(new StorageEvent("storage", { key: LINK_KEY }));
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

/** Вход в аккаунт с устройства: обмениваем почту и пароль на токен. */
export async function linkToServer(
  url: string,
  email: string,
  password: string,
): Promise<{ ok: true; link: ServerLink } | { ok: false; error: string }> {
  const base = normalizeUrl(url);
  if (!base) return { ok: false, error: "Укажите адрес сервера" };

  try {
    const res = await fetch(`${base}/api/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 401) {
      return { ok: false, error: "Неверная почта или пароль" };
    }
    if (!res.ok) {
      return { ok: false, error: `Сервер ответил ${res.status}` };
    }
    const data = (await res.json()) as { token?: string };
    if (!data.token) return { ok: false, error: "Сервер не выдал токен" };
    const link: ServerLink = { url: base, token: data.token, email };
    saveLink(link);
    return { ok: true, link };
  } catch {
    return { ok: false, error: "Не удалось связаться с сервером" };
  }
}
