"use client";

import type { ReactNode } from "react";

/**
 * Плитка с числом: подпись сверху, значение крупно.
 *
 * Заменяет прежние ячейки с кеглем 9-11px. Значение набирается tabular-nums,
 * чтобы не прыгало при изменении хитов, и не опускается ниже 19px.
 *
 * tone: "default" — на поверхности карточки, "filled" — акцентная заливка
 * для главного числа экрана (КД), "muted" — для нулевых и неактивных.
 */

export interface StatTileProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "filled" | "muted";
  size?: "md" | "lg";
  onClick?: () => void;
}

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  size = "md",
  onClick,
}: StatTileProps) {
  const toneClass =
    tone === "filled"
      ? "bg-primary text-primary-foreground"
      : tone === "muted"
        ? "bg-muted text-muted-foreground"
        : "border border-border bg-card";

  const labelClass =
    tone === "filled" ? "text-primary-foreground/75" : "text-muted-foreground";

  const valueClass = size === "lg" ? "t-stat-lg" : "t-stat";

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex-1 rounded-2xl px-2 py-3 text-center transition-transform active:scale-[0.97] ${toneClass}`}
    >
      <div className={`t-caption ${labelClass}`}>{label}</div>
      <div className={`${valueClass} mt-0.5`}>{value}</div>
      {hint ? (
        <div className={`t-caption mt-0.5 ${labelClass}`}>{hint}</div>
      ) : null}
    </Wrapper>
  );
}
