"use client";

import Link from "next/link";
import { formatAncestry } from "@/lib/ancestries";
import {
  AlertTriangle,
  BookOpen,
  ChevronRight,
  CloudUpload,
  KeyRound,
  MapIcon,
  Moon,
  Plus,
  Radio,
  Users,
} from "lucide-react";
import { useActiveCharacter } from "@/components/character-provider";
import { useAppMode } from "@/components/mode-provider";
import { NavIcon } from "@/components/nav-icon";
import { navFor } from "@/lib/nav-model";
import { CharacterPortrait } from "@/components/character-portrait";

/**
 * «Ещё» — пятая вкладка.
 *
 * Собирает всё, что не поместилось в таббар после сокращения с восьми
 * пунктов до четырёх: переключение персонажа, разделы контента и аккаунт.
 * Ни один раздел не потерян — прямые ссылки продолжают работать.
 */

/**
 * Разделы берутся из общего списка (`lib/nav-model.ts`), а не выписываются
 * здесь: раньше этот экран, боковая навигация и таббар знали разное, и
 * добавленный раздел попадал в один список, но не в другой.
 *
 * Показываем всё, кроме того, что и так лежит вкладками внизу.
 */
function sectionsFor(mode: "player" | "gm") {
  return navFor(mode).filter((i) => !i.tab);
}

export default function MorePage() {
  const { activeCharacter } = useActiveCharacter();
  const { mode, ready } = useAppMode();
  // На узком экране это единственный путь к разделам, не попавшим во вкладки,
  // — и у мастера они свои. Раньше здесь всегда лежал игроцкий список, и
  // мастер на ноутбуке в узком окне терял «Заготовки» и «Генератор».
  const sections = sectionsFor(ready && mode === "gm" ? "gm" : "player");

  return (
    <div className="min-h-full">

      {/* Персонажи */}
      <section className="px-4 pb-4">
        <h2 className="t-rubric mb-2.5 text-muted-foreground">Персонажи</h2>

        {activeCharacter ? (
          <Link
            href="/character"
            className="press mb-2.5 flex items-center gap-3 rounded-[22px] border-2 border-primary bg-card p-4 transition-colors hover:bg-muted/40"
          >
            <CharacterPortrait character={activeCharacter} size={48} rounded="square" />
            <span className="min-w-0 flex-1">
              <span className="block truncate t-card-title text-[17px]">
                {activeCharacter.name}
              </span>
              <span className="mt-0.5 block truncate t-caption text-muted-foreground">
                {formatAncestry(activeCharacter)}, {activeCharacter.characterClass} ·{" "}
                {activeCharacter.level} ур.
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground">
              Играю
            </span>
          </Link>
        ) : null}

        <div className="flex gap-2.5">
          <Link
            href="/characters"
            className="press tap-target flex flex-1 items-center justify-center gap-2 rounded-full bg-muted t-body font-semibold text-foreground"
          >
            <Users className="h-[17px] w-[17px]" />
            Все персонажи
          </Link>
          <Link
            href="/characters"
            className="press tap-target flex flex-1 items-center justify-center gap-2 rounded-full bg-primary t-body font-semibold text-primary-foreground"
          >
            <Plus className="h-[17px] w-[17px]" />
            Создать
          </Link>
        </div>
      </section>

      {/* Разделы */}
      <section className="px-4 pb-4">
        <h2 className="t-rubric mb-2.5 text-muted-foreground">Разделы</h2>
        <div className="overflow-hidden rounded-[22px] border border-border bg-card">
          {sections.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 px-4 py-3.5"
              style={{ borderTop: i === 0 ? "0" : "1px solid var(--border-light)" }}
            >
              <NavIcon name={item.icon} className="h-5 w-5 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block t-body">{item.label}</span>
                {item.hint && (
                  <span className="block truncate t-caption text-muted-foreground">
                    {item.hint}
                  </span>
                )}
              </span>
              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>

      {/* Стол и аккаунт */}
      <section className="px-4 pb-4">
        <h2 className="t-rubric mb-2.5 text-muted-foreground">
          Стол и аккаунт
        </h2>
        <div className="overflow-hidden rounded-[22px] border border-border bg-card">
          <Link
            href="/combat"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 px-4 py-3.5"
          >
            <Radio className="h-5 w-5 text-primary" />
            <span className="flex-1 t-body">Синхронизация стола</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/table"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <MapIcon className="h-5 w-5 text-primary" />
            <span className="flex-1 t-body">Стол: карта мастера</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/settings"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <Moon className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Тема</span>
            <span className="t-caption text-muted-foreground">
              Как в системе
            </span>
          </Link>
          <Link
            href="/settings/server"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <CloudUpload className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Аккаунт и синхронизация</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/settings/change-password"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <KeyRound className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Сменить пароль</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/licenses"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <BookOpen className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Лицензии</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/characters"
            className="press tap-target flex items-center gap-3 transition-colors hover:bg-muted/50 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span className="flex-1 t-body text-destructive">
              Удалить аккаунт
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
