/**
 * Срок жизни токена устройства и его тихое продление.
 *
 * Настольная и телефонная версии входят по почте и паролю один раз и дальше
 * держат токен. Раньше он жил неделю и не продлевался, так что раз в неделю
 * обмен молча умирал: сервер отвечал «не авторизован», а экран говорил «нет
 * связи». Теперь токен живёт долго и продлевается при каждом обмене: пока
 * приложением пользуются, входить заново не нужно.
 *
 * Здесь только арифметика без сети и без подписи, чтобы её можно было
 * проверить тестами. Подпись и выдача — в `lib/auth.ts`.
 */

/** На сколько дней выдаётся токен устройства. */
export const DEVICE_TOKEN_DAYS = 90;

/** Не чаще раза в сутки менять токен: чтобы не подписывать на каждый запрос. */
export const REFRESH_AFTER_SECONDS = 24 * 60 * 60;

/** Название заголовка, которым сервер присылает продлённый токен. */
export const REFRESHED_TOKEN_HEADER = "X-Refreshed-Token";

/** Пора ли выдать новый токен вместо этого. `iat` — когда выдан, в секундах. */
export function needsRefresh(
  iat: number | undefined,
  nowSeconds: number,
): boolean {
  if (typeof iat !== "number" || !Number.isFinite(iat)) return true;
  return nowSeconds - iat >= REFRESH_AFTER_SECONDS;
}

/**
 * Когда истекает токен, по его собственным данным. Подпись не проверяется:
 * это нужно только экрану, чтобы заранее сказать «войдите заново», а решает
 * всё равно сервер. Не токен или без срока — null.
 */
export function tokenExpiry(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json =
      typeof atob === "function"
        ? decodeURIComponent(
            Array.from(atob(padded), (c) =>
              `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`,
            ).join(""),
          )
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

/** Токен уже просрочен (по его собственному сроку). */
export function isTokenExpired(token: string, nowSeconds: number): boolean {
  const exp = tokenExpiry(token);
  return exp !== null && exp <= nowSeconds;
}
