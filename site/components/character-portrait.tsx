"use client";

/**
 * Кружок с лицом персонажа.
 *
 * Одно место на всё приложение: главное меню, личный кабинет, шапка, лист,
 * боевой экран. Пока лица нет — рисуется буква имени, как было раньше, и ни
 * один экран от этого не ломается.
 */

import { characterPortraitUrl, type PortraitSource } from "@/lib/character-portrait";

export function CharacterPortrait({
  character,
  size = 48,
  className = "",
  rounded = "full",
}: {
  character: PortraitSource & { name?: string };
  /** Сторона кружка в точках. */
  size?: number;
  className?: string;
  /** Форма: кружок на аватарках, скруглённый квадрат на плитках. */
  rounded?: "full" | "square";
}) {
  const url = characterPortraitUrl(character);
  const initial = (character.name ?? "").trim().charAt(0).toUpperCase() || "?";
  const shape = rounded === "full" ? "rounded-full" : "rounded-2xl";

  if (!url) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
        className={`flex shrink-0 items-center justify-center bg-primary font-bold text-primary-foreground ${shape} ${className}`}
      >
        {initial}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 border border-border object-cover ${shape} ${className}`}
    />
  );
}
