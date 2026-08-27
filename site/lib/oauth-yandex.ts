/**
 * Вход через Яндекс ID.
 *
 * Обычный OAuth: уводим игрока на страницу Яндекса, обратно получаем код,
 * меняем его на токен и спрашиваем у Яндекса адрес почты. Пароля у нас при
 * этом не появляется вовсе.
 *
 * Переменные окружения:
 *   YANDEX_CLIENT_ID, YANDEX_CLIENT_SECRET — из приложения в Яндекс ID;
 *   APP_URL — адрес приложения, из него собирается адрес возврата.
 */

export const AUTHORIZE_URL = "https://oauth.yandex.ru/authorize";
export const TOKEN_URL = "https://oauth.yandex.ru/token";
export const INFO_URL = "https://login.yandex.ru/info";

export interface YandexConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function readYandexConfig(): YandexConfig | null {
  const clientId = process.env.YANDEX_CLIENT_ID;
  const clientSecret = process.env.YANDEX_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  const base = (process.env.APP_URL || "").replace(/\/+$/, "");
  return {
    clientId,
    clientSecret,
    redirectUri: `${base}/api/auth/yandex/callback`,
  };
}

export function yandexEnabled(): boolean {
  return typeof window === "undefined" && readYandexConfig() !== null;
}

/**
 * Адрес страницы согласия. `state` возвращается Яндексом обратно — им мы
 * проверяем, что вернулись из своего же запроса, а не по чужой ссылке.
 */
export function authorizeUrl(config: YandexConfig, state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export interface YandexProfile {
  id: string;
  email: string;
  displayName: string;
}

/** Разбор ответа Яндекса о пользователе: адрес обязателен, остальное нет. */
export function parseProfile(raw: unknown): YandexProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const id = typeof data.id === "string" ? data.id : "";
  const email =
    typeof data.default_email === "string"
      ? data.default_email
      : Array.isArray(data.emails) && typeof data.emails[0] === "string"
        ? data.emails[0]
        : "";
  if (!id || !email) return null;
  const displayName =
    (typeof data.real_name === "string" && data.real_name) ||
    (typeof data.display_name === "string" && data.display_name) ||
    (typeof data.login === "string" && data.login) ||
    email;
  return { id, email: email.toLowerCase(), displayName };
}

export async function exchangeCode(
  config: YandexConfig,
  code: string,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  const response = await fetcher(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }).toString(),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { access_token?: unknown };
  return typeof data.access_token === "string" ? data.access_token : null;
}

export async function fetchProfile(
  accessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<YandexProfile | null> {
  const response = await fetcher(`${INFO_URL}?format=json`, {
    headers: { Authorization: `OAuth ${accessToken}` },
  });
  if (!response.ok) return null;
  return parseProfile(await response.json());
}
