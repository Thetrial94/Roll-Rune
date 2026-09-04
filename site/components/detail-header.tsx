import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Шапка страницы-карточки справочника: раса, класс, бог, локация, предмет.
 *
 * Раньше каждая такая страница собиралась вручную: свой контейнер с
 * `py-16`, свой значок, бейдж категории над заголовком и краткое описание,
 * поднятое в заголовок карточки — так что на экране оказывалось два
 * заголовка подряд, и второй был крупнее первого. Здесь одна форма:
 * назад — значок — категория — имя — краткое описание.
 */
export function DetailBack({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group tap-mini -ml-1 mb-3 inline-flex items-center gap-1.5 t-caption text-muted-foreground transition-colors hover:text-accent"
    >
      <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
      {children}
    </Link>
  );
}

export function DetailHeader({
  badge,
  title,
  subtitle,
  visual,
}: {
  badge: string;
  title: string;
  subtitle?: string;
  /** Значок или монограмма слева от названия. */
  visual: ReactNode;
}) {
  return (
    <header className="mb-4 flex items-start gap-3">
      <div className="shrink-0">{visual}</div>
      <div className="min-w-0 flex-1">
        <p className="t-rubric text-muted-foreground">{badge}</p>
        <h1 className="mt-1 t-screen-title text-tavern">{title}</h1>
        {subtitle && (
          <p className="mt-1.5 t-body text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </header>
  );
}

/**
 * Ключевые числа карточки — плитками, а не столбцом строк с волосяными линиями.
 *
 * Ширина ограничена: на широком экране три плитки растягивались на всю
 * страницу, и цена в две буквы висела посреди пустого прямоугольника.
 */
export function StatStrip({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 grid grid-cols-3 gap-2 lg:max-w-3xl">{children}</div>
  );
}

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2.5">
      <p className="t-caption text-muted-foreground">{label}</p>
      <p className="mt-0.5 t-stat-sm text-accent">{value}</p>
      {hint && <p className="mt-0.5 t-caption text-muted-foreground">{hint}</p>}
    </div>
  );
}
