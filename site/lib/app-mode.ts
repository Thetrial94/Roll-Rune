/**
 * Два режима приложения: игрок и мастер.
 *
 * Режим мастера рассчитан на большой экран (две панели, плотные таблицы),
 * поэтому включается только в настольной версии. Настольная сборка отдаёт
 * страницы по собственной схеме app://, по ней её и определяем — никакого
 * моста в основной процесс для этого не нужно.
 */

export type AppMode = "player" | "gm";

export const MODE_KEY = "rnr-app-mode";

/** Событие, по которому подписчики узнают о смене режима в этой же вкладке. */
export const MODE_EVENT = "rnr-app-mode-change";

/** Настольная версия: страницы отдаются по схеме app://roll-and-rune. */
export function isDesktopApp(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.protocol === "app:";
}

/** Режим мастера доступен только там, где для него есть место на экране. */
export function isGmModeAvailable(): boolean {
  return isDesktopApp();
}

/**
 * Экран, на котором помещается карта: настольная версия или широкое окно.
 *
 * Карта нужна тем, кто играет за компьютером — и мастеру, и игрокам. На
 * телефоне ей делать нечего: поле тридцать на двадцать в ладони не читается,
 * а игроку там нужны лист персонажа и свой ход в бою.
 */
export function isTableAvailable(): boolean {
  if (typeof window === "undefined") return false;
  if (isDesktopApp()) return true;
  try {
    return window.matchMedia("(min-width: 1024px)").matches;
  } catch {
    return false;
  }
}

export function readMode(): AppMode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MODE_KEY);
    return raw === "gm" || raw === "player" ? raw : null;
  } catch {
    return null;
  }
}

export function writeMode(mode: AppMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* не критично: режим просто не запомнится */
  }
  window.dispatchEvent(new CustomEvent(MODE_EVENT, { detail: mode }));
}

/**
 * Итоговый режим с учётом платформы: если режим мастера сохранён, но
 * приложение открыто не на ПК, показываем игроцкий интерфейс.
 */
export function effectiveMode(stored: AppMode | null): AppMode {
  if (stored === "gm" && isGmModeAvailable()) return "gm";
  return "player";
}

/** Разделы, которые в режиме мастера открываются в мастерской оболочке. */
export const GM_ROUTE_PREFIX = "/gm";

export function isGmRoute(pathname: string): boolean {
  return pathname === GM_ROUTE_PREFIX || pathname.startsWith(GM_ROUTE_PREFIX + "/");
}
