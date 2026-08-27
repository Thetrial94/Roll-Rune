"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/**
 * Сворачиваемая секция листа персонажа.
 *
 * Порядок секций в листе не меняется — он стандартный для PF2e. Меняется
 * подача: заголовок несёт сводку справа, поэтому дерево целиком видно
 * без прокрутки, а разворачивается только нужное.
 *
 * summary — короткая выжимка содержимого («ЛОВ +4», «+7 / +9 / +7»),
 * она читается в свёрнутом виде и заменяет собой необходимость открывать.
 */

export interface CollapsibleSectionProps {
  title: string;
  icon?: ReactNode;
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function CollapsibleSection({
  title,
  icon,
  summary,
  defaultOpen = false,
  children,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="tap-target flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40"
      >
        {icon ? (
          <span className="shrink-0 text-primary" aria-hidden>
            {icon}
          </span>
        ) : null}
        <span className="t-card-title flex-1">{title}</span>
        {summary ? (
          <span className="t-caption shrink-0 text-muted-foreground">
            {summary}
          </span>
        ) : null}
        {open ? (
          <ChevronUp className="h-[19px] w-[19px] shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-[19px] w-[19px] shrink-0 text-muted-foreground" />
        )}
      </button>

      {open ? <div className="px-3.5 pb-3.5">{children}</div> : null}
    </section>
  );
}
