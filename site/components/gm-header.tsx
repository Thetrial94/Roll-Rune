"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Swords,
  LayoutDashboard,
  Users,
  Skull,
  Library,
  NotebookText,
  Search,
  BookOpen,
  Globe,
  Dices,
  Map as MapIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { ModeSwitcher } from "@/components/mode-switcher";

const gmLinks = [
  { label: "Обзор", icon: LayoutDashboard, href: "/gm" },
  { label: "Группы", icon: Users, href: "/gm/campaigns" },
  { label: "Заготовки", icon: Library, href: "/gm/encounters" },
  { label: "Генератор", icon: Swords, href: "/encounter" },
  { label: "Трекер", icon: Skull, href: "/encounter/run" },
  { label: "Карты", icon: MapIcon, href: "/gm/maps" },
  { label: "Записи", icon: NotebookText, href: "/gm/notes" },
  { label: "Броски", icon: Dices, href: "/gm/rolls" },
  { label: "Ширма", icon: BookOpen, href: "/gm/reference" },
  { label: "Мир", icon: Globe, href: "/world" },
  { label: "Поиск", icon: Search, href: "/search" },
];

/** Шапка режима мастера: свой набор разделов вместо игроцкого. */
export function GmHeader() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/gm"
      ? pathname === "/gm"
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-14 items-center justify-between gap-2 px-4">
        <Link href="/gm" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Swords className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight sm:text-lg">
            Roll &amp; Rune
          </span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            мастер
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          {gmLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden lg:inline">{link.label}</span>
              </Link>
            );
          })}
          <div className="mx-1 h-6 w-px bg-border" />
          <ModeSwitcher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
