"use client";

import Link from "next/link";
import { ChevronsUpDown } from "lucide-react";
import { useActiveCharacter } from "@/components/character-provider";

/**
 * Чип активного персонажа в шапке экрана.
 *
 * Заменяет строку-подпись, которая раньше висела над нижней навигацией
 * («Персонаж: Ксандр (Человек-Следопыт, 3 ур.)»): она занимала высоту,
 * не была похожа на элемент управления и обрезалась на узких экранах.
 *
 * compact — вариант для экранов, где на месте чипа только аватар
 * (боевой режим, лист персонажа).
 */

export function CharacterChip({ compact = false }: { compact?: boolean }) {
  const { activeCharacter } = useActiveCharacter();

  if (!activeCharacter) {
    return (
      <Link
        href="/more"
        className="tap-target flex items-center gap-2 rounded-full border border-border bg-card px-4 t-body font-semibold text-primary"
      >
        Выбрать персонажа
      </Link>
    );
  }

  const initial = activeCharacter.name.charAt(0).toUpperCase();
  const subtitle = `${activeCharacter.characterClass} · ${activeCharacter.level} ур.`;

  if (compact) {
    return (
      <Link
        href="/more"
        aria-label={`Активный персонаж: ${activeCharacter.name}. Сменить`}
        className="tap-target flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
      >
        {initial}
      </Link>
    );
  }

  return (
    <Link
      href="/more"
      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-border bg-card p-1.5 pr-3.5 transition-colors hover:bg-muted"
    >
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
        {initial}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate t-card-title">
          {activeCharacter.name}
        </span>
        <span className="block truncate t-caption text-muted-foreground">
          {subtitle}
        </span>
      </span>
      <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
