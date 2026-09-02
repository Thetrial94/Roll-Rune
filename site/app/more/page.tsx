"use client";

import Link from "next/link";
import { formatAncestry } from "@/lib/ancestries";
import {
  AlertTriangle,
  BookOpen,
  ChevronRight,
  Globe,
  KeyRound,
  Moon,
  NotebookText,
  Plus,
  Map as MapIcon,
  Radio,
  ScrollText,
  Search,
  ShoppingBag,
  Sparkles,
  Swords,
  TrendingUp,
  Users,
  CloudUpload,
} from "lucide-react";
import { useActiveCharacter } from "@/components/character-provider";
import { CharacterPortrait } from "@/components/character-portrait";

/**
 * «Ещё» — пятая вкладка.
 *
 * Собирает всё, что не поместилось в таббар после сокращения с восьми
 * пунктов до четырёх: переключение персонажа, разделы контента и аккаунт.
 * Ни один раздел не потерян — прямые ссылки продолжают работать.
 */

const SECTIONS = [
  { href: "/search", label: "Поиск по контенту", icon: Search },
  { href: "/magic", label: "Магия", icon: Sparkles },
  { href: "/rituals", label: "Ритуалы", icon: ScrollText },
  { href: "/encounter", label: "Генератор столкновений", icon: Swords },
  { href: "/development", label: "Развитие", icon: TrendingUp },
  { href: "/shop", label: "Магазин", icon: ShoppingBag },
  { href: "/world", label: "Мир и бестиарий", icon: Globe },
  { href: "/notes", label: "Заметки", icon: NotebookText },
  { href: "/history", label: "История", icon: BookOpen },
] as const;

export default function MorePage() {
  const { activeCharacter } = useActiveCharacter();

  return (
    <div className="pb-tabbar min-h-screen">
      <header className="px-4 pb-4 pt-1">
        <h1 className="t-screen-title">Ещё</h1>
      </header>

      {/* Персонажи */}
      <section className="px-4 pb-4">
        <h2 className="t-rubric mb-2.5 text-muted-foreground">Персонажи</h2>

        {activeCharacter ? (
          <Link
            href="/character"
            className="mb-2.5 flex items-center gap-3 rounded-[22px] border-2 border-primary bg-card p-4"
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
            <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-[11.5px] font-semibold text-primary-foreground">
              Играю
            </span>
          </Link>
        ) : null}

        <div className="flex gap-2.5">
          <Link
            href="/characters"
            className="tap-target flex flex-1 items-center justify-center gap-2 rounded-full bg-muted t-body font-semibold text-foreground"
          >
            <Users className="h-[17px] w-[17px]" />
            Все персонажи
          </Link>
          <Link
            href="/characters"
            className="tap-target flex flex-1 items-center justify-center gap-2 rounded-full bg-primary t-body font-semibold text-primary-foreground"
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
          {SECTIONS.map(({ href, label, icon: Icon }, i) => (
            <Link
              key={href}
              href={href}
              className="tap-target flex items-center gap-3 px-4 py-3.5"
              style={{ borderTop: i === 0 ? "0" : "1px solid var(--border-light)" }}
            >
              <Icon className="h-5 w-5 text-primary" />
              <span className="flex-1 t-body">{label}</span>
              <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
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
            className="tap-target flex items-center gap-3 px-4 py-3.5"
          >
            <Radio className="h-5 w-5 text-primary" />
            <span className="flex-1 t-body">Синхронизация стола</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/table"
            className="tap-target flex items-center gap-3 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <MapIcon className="h-5 w-5 text-primary" />
            <span className="flex-1 t-body">Стол: карта мастера</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/settings"
            className="tap-target flex items-center gap-3 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <Moon className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Тема</span>
            <span className="t-caption text-muted-foreground">
              Как в системе
            </span>
          </Link>
          <Link
            href="/settings/server"
            className="tap-target flex items-center gap-3 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <CloudUpload className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Аккаунт и синхронизация</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/settings/change-password"
            className="tap-target flex items-center gap-3 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <KeyRound className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Сменить пароль</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/licenses"
            className="tap-target flex items-center gap-3 border-t border-[var(--border-light)] px-4 py-3.5"
          >
            <BookOpen className="h-5 w-5 text-muted-foreground" />
            <span className="flex-1 t-body">Лицензии</span>
            <ChevronRight className="h-[18px] w-[18px] text-muted-foreground" />
          </Link>
          <Link
            href="/characters"
            className="tap-target flex items-center gap-3 border-t border-[var(--border-light)] px-4 py-3.5"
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
