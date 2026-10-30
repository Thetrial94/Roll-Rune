"use client";

import Link from "next/link";
import { ChevronsUpDown, UserRoundPlus } from "lucide-react";
import { useActiveCharacter } from "@/components/character-provider";
import { CharacterPortrait } from "@/components/character-portrait";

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
        href="/characters"
        aria-label="Выбрать или создать персонажа"
        className={`tap-target flex items-center justify-center gap-2 rounded-full border border-border bg-card font-semibold text-primary ${compact ? "h-11 w-11 px-0" : "px-4 t-body"}`}
      >
        {compact ? <UserRoundPlus className="h-5 w-5" /> : "Выбрать персонажа"}
      </Link>
    );
  }

  const subtitle = `${activeCharacter.characterClass} · ${activeCharacter.level} ур.`;

  if (compact) {
    return (
      <Link
        href="/characters"
        aria-label={`Активный персонаж: ${activeCharacter.name}. Сменить`}
        className="press tap-target flex h-11 w-11 shrink-0 items-center justify-center"
      >
        <CharacterPortrait character={activeCharacter} size={44} />
      </Link>
    );
  }

  return (
    <Link
      href="/characters"
      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-border bg-card p-1.5 pr-3.5 transition-colors hover:bg-muted"
    >
      <CharacterPortrait character={activeCharacter} size={34} />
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
