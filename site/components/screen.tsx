import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Экран и его заголовок — одна форма на всё приложение.
 *
 * Раньше заголовков было три вида: большой градиентный герой с иконкой в
 * плитке (мир, магазин, развитие, ритуалы), средний градиентный без иконки
 * (лист, инвентарь, заметки, история) и компактная строка (магия, стол, ещё).
 * Одна и та же надпись выглядела по-разному в зависимости от того, в каком
 * году был написан экран, а сам градиент был выписан литералом в двенадцати
 * файлах.
 *
 * Теперь размер задаётся `size`, а не переписыванием разметки:
 *   hero    — витрина раздела, куда заходят осмотреться (справочники);
 *   default — рабочий экран (лист, инвентарь, заметки);
 *   compact — экран, где важен каждый пиксель высоты (бой, стол, магия).
 */

export type ScreenWidth = "narrow" | "default" | "wide" | "full";

const WIDTH_CLASS: Record<ScreenWidth, string> = {
  narrow: "max-w-2xl",
  default: "max-w-4xl",
  wide: "max-w-6xl",
  full: "max-w-none",
};

export function Screen({
  children,
  width = "default",
  ambient = false,
  className = "",
}: {
  children: ReactNode;
  width?: ScreenWidth;
  /** Тёплая подсветка «Таверны» на фоне — для витрин и главной. */
  ambient?: boolean;
  className?: string;
}) {
  return (
    <div className={`${ambient ? "tavern-ambient" : ""} min-h-full`}>
      <div className={`screen-pad mx-auto w-full ${WIDTH_CLASS[width]} ${className}`}>
        {children}
      </div>
    </div>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  icon: Icon,
  size = "default",
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  size?: "hero" | "default" | "compact";
  actions?: ReactNode;
}) {
  if (size === "hero") {
    return (
      // На телефоне витрина ужимается: название раздела уже стоит в верхней
      // полосе, и полноразмерная шапка со значком отодвигала первый ряд
      // карточек за нижний край экрана.
      <header className="mb-4 text-center sm:mb-8">
        {Icon && (
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 sm:mb-3 sm:h-14 sm:w-14">
            <Icon className="h-5 w-5 sm:h-7 sm:w-7" />
          </div>
        )}
        <h1 className="t-hero-title text-tavern">{title}</h1>
        {subtitle && (
          <p className="mx-auto mt-1.5 max-w-xl t-caption text-muted-foreground sm:mt-2 sm:t-body">
            {subtitle}
          </p>
        )}
        {actions && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {actions}
          </div>
        )}
      </header>
    );
  }

  return (
    <header
      className={`flex items-start gap-3 ${size === "compact" ? "mb-3" : "mb-5"}`}
    >
      {Icon && size !== "compact" && (
        // Значок прячется вместе с заголовком: на телефоне он один остался бы
        // висеть рядом с подзаголовком без всякой связи.
        <div className="max-sm:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {/* На телефоне название раздела уже стоит в верхней полосе, и второй
            раз подряд оно выглядит опечаткой. Для чтения с экрана заголовок
            остаётся на месте — прячется только визуально. */}
        <h1 className="t-screen-title max-sm:sr-only">{title}</h1>
        {subtitle && (
          <p className="mt-0.5 t-caption text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </header>
  );
}

/** Карточка-раздел внутри экрана: одна рамка, один отступ, один заголовок. */
export function Section({
  title,
  icon: Icon,
  right,
  children,
  className = "",
}: {
  title?: string;
  icon?: LucideIcon;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-border bg-card p-4 ${className}`}
    >
      {(title || right) && (
        <div className="mb-3 flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 shrink-0 text-primary" />}
          {title && <h2 className="t-card-title flex-1">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}
