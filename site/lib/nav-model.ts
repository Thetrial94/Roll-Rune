/**
 * Разделы приложения: один список на все три формы навигации.
 *
 * Раньше их было три независимых: одиннадцать ссылок в шапке для ПК, четыре
 * вкладки в таббаре телефона и ещё один список на экране «Ещё». Они разошлись
 * — «Ритуалы» и «Магия» жили только в одном из них, — и раздел, добавленный
 * в одно место, из других был недостижим.
 *
 * Теперь список один. Форма навигации выбирается по ширине окна: до 640px —
 * нижние вкладки (первые пять пунктов), 640–1023px — узкая полоса значками,
 * от 1024px — полоса с подписями. Порядок пунктов всюду один и тот же:
 * человек, привыкший к телефону, находит то же самое на своём месте на ПК.
 */

export interface NavItem {
  href: string;
  label: string;
  /** Имя значка из lucide-react — сам компонент подставляется в оболочке. */
  icon: string;
  /** Короткое пояснение для экрана «Ещё» и подсказок. */
  hint?: string;
  /** Показывать ли пункт в нижних вкладках телефона. */
  tab?: boolean;
  /** Раздел для группировки в боковой полосе и на экране «Ещё». */
  group: "play" | "character" | "reference" | "system";
}

/** Разделы игрока. Первые пять с `tab: true` — это нижние вкладки. */
export const PLAYER_NAV: NavItem[] = [
  {
    href: "/",
    label: "Главная",
    icon: "House",
    hint: "Что делать сейчас",
    tab: true,
    group: "play",
  },
  {
    href: "/character",
    label: "Лист",
    icon: "User",
    hint: "Лист персонажа целиком",
    tab: true,
    group: "character",
  },
  {
    href: "/combat",
    label: "Игра",
    icon: "Swords",
    hint: "Боевой режим: броски, состояния, ход",
    tab: true,
    group: "play",
  },
  {
    href: "/inventory",
    label: "Сумка",
    icon: "Backpack",
    hint: "Инвентарь, экипировка, руны",
    tab: true,
    group: "character",
  },
  {
    href: "/magic",
    label: "Магия",
    icon: "Sparkles",
    hint: "Ячейки, подготовка, фокусы",
    group: "character",
  },
  {
    href: "/notes",
    label: "Заметки",
    icon: "NotebookText",
    hint: "Записи по игре с тегами",
    group: "play",
  },
  {
    href: "/history",
    label: "История",
    icon: "BookOpen",
    hint: "Биография, прошлое, квесты",
    group: "character",
  },
  {
    href: "/development",
    label: "Развитие",
    icon: "TrendingUp",
    hint: "Черты и что взять на следующем уровне",
    group: "character",
  },
  {
    href: "/shop",
    label: "Магазин",
    icon: "ShoppingBag",
    hint: "Снаряжение, зелья, руны",
    group: "reference",
  },
  {
    href: "/world",
    label: "Мир",
    icon: "Globe",
    hint: "Народы, классы, боги, бестиарий",
    group: "reference",
  },
  {
    href: "/rituals",
    label: "Ритуалы",
    icon: "ScrollText",
    hint: "Воскрешение, призыв, освящение",
    group: "reference",
  },
  {
    href: "/table",
    label: "Стол",
    icon: "Map",
    hint: "Карта мастера на общем экране",
    group: "play",
  },
  {
    href: "/search",
    label: "Поиск",
    icon: "Search",
    hint: "Сквозной поиск по содержимому",
    group: "reference",
  },
  {
    href: "/more",
    label: "Ещё",
    icon: "Menu",
    hint: "Персонажи, настройки, сервер",
    tab: true,
    group: "system",
  },
];

/** Разделы мастера. Тот же порядок логики: сначала игра, потом заготовки. */
export const GM_NAV: NavItem[] = [
  {
    href: "/gm",
    label: "Обзор",
    icon: "LayoutDashboard",
    hint: "Что готово к игре",
    tab: true,
    group: "play",
  },
  {
    href: "/encounter/run",
    label: "Трекер",
    icon: "Skull",
    hint: "Ход боя: инициатива, хиты, состояния",
    tab: true,
    group: "play",
  },
  {
    href: "/gm/maps",
    label: "Карты",
    icon: "Map",
    hint: "Карты, туман войны, фишки",
    tab: true,
    group: "play",
  },
  {
    href: "/gm/campaigns",
    label: "Группы",
    icon: "Users",
    hint: "Кампании и их участники",
    tab: true,
    group: "play",
  },
  {
    href: "/gm/encounters",
    label: "Заготовки",
    icon: "Library",
    hint: "Сохранённые столкновения",
    group: "play",
  },
  {
    href: "/encounter",
    label: "Генератор",
    icon: "Swords",
    hint: "Собрать столкновение по бюджету",
    group: "play",
  },
  {
    href: "/gm/notes",
    label: "Записи",
    icon: "NotebookText",
    hint: "Заметки мастера",
    group: "play",
  },
  {
    href: "/gm/rolls",
    label: "Броски",
    icon: "Dices",
    hint: "Скрытые броски за игроков",
    group: "play",
  },
  {
    href: "/gm/reference",
    label: "Ширма",
    icon: "BookOpen",
    hint: "Правила под рукой",
    group: "reference",
  },
  {
    href: "/world",
    label: "Мир",
    icon: "Globe",
    hint: "Народы, классы, боги, бестиарий",
    group: "reference",
  },
  {
    href: "/rituals",
    label: "Ритуалы",
    icon: "ScrollText",
    hint: "Воскрешение, призыв, освящение",
    group: "reference",
  },
  {
    href: "/search",
    label: "Поиск",
    icon: "Search",
    hint: "Сквозной поиск по содержимому",
    group: "reference",
  },
  {
    href: "/more",
    label: "Ещё",
    icon: "Menu",
    hint: "Настройки и учётная запись",
    tab: true,
    group: "system",
  },
];

export const GROUP_LABEL: Record<NavItem["group"], string> = {
  play: "Игра",
  character: "Персонаж",
  reference: "Справочники",
  system: "Прочее",
};

export function navFor(mode: "player" | "gm"): NavItem[] {
  return mode === "gm" ? GM_NAV : PLAYER_NAV;
}

/** Пункты нижних вкладок телефона. */
export function tabsFor(mode: "player" | "gm"): NavItem[] {
  return navFor(mode).filter((i) => i.tab);
}

/** Единая форма пути для подсветки, заголовков и кнопки «назад». */
export function normalizePathname(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0] || "/";
  if (path === "/") return path;
  return path.replace(/\/+$/, "") || "/";
}

/** Активен ли пункт при текущем адресе. */
export function isNavActive(href: string, pathname: string): boolean {
  const target = normalizePathname(href);
  const current = normalizePathname(pathname);
  if (target === "/" || target === "/gm") return current === target;
  return current === target || current.startsWith(target + "/");
}

/**
 * Пункт, к которому относится текущий адрес: по самому длинному совпадению,
 * иначе «Стол» перебивал бы «Столкновение».
 */
export function activeNavItem(
  items: NavItem[],
  pathname: string,
): NavItem | undefined {
  return items
    .filter((i) => isNavActive(i.href, pathname))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/**
 * Экраны, которых нет в списке разделов: личный кабинет, настройки, карточки
 * справочников. Верхней полосе всё равно нужно название — иначе на телефоне
 * над личным кабинетом стоит «Roll & Rune», и понять, где ты, нельзя.
 *
 * Порядок важен: сначала более длинные пути.
 */
const SECONDARY_TITLES: Array<[string, string]> = [
  ["/character/edit", "Редактирование"],
  ["/characters", "Персонажи"],
  ["/settings/change-password", "Смена пароля"],
  ["/settings/server", "Аккаунт и синхронизация"],
  ["/table", "Стол"],
  ["/settings", "Настройки"],
  ["/licenses", "Лицензии"],
  ["/login", "Вход"],
  ["/register", "Регистрация"],
  ["/forgot-password", "Восстановление пароля"],
  ["/reset-password", "Новый пароль"],
  ["/encounter/run", "Трекер боя"],
  ["/encounter", "Генератор столкновений"],
  ["/world", "Мир"],
  ["/shop", "Магазин"],
  ["/gm", "Мастер"],
];

/**
 * Название текущего экрана для верхней полосы: побеждает более точное
 * совпадение. `/character/edit` — «Редактирование», а не «Лист», хотя лежит
 * внутри раздела «Лист».
 */
export function titleForPath(mode: "player" | "gm", pathname: string): string {
  const current = normalizePathname(pathname);
  const item = activeNavItem(navFor(mode), current);
  const secondary = SECONDARY_TITLES.filter(
    ([prefix]) => current === prefix || current.startsWith(prefix + "/"),
  ).sort((a, b) => b[0].length - a[0].length)[0];

  if (item && secondary) {
    return item.href.length >= secondary[0].length ? item.label : secondary[1];
  }
  if (item) return item.label;
  return secondary ? secondary[1] : "Roll & Rune";
}
