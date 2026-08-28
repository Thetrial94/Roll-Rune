"use client";

import Link from "next/link";
import {
  Sparkles,
  Search,
  User,
  Globe,
  Backpack,
  NotebookText,
  BookOpen,
  ShoppingBag,
  TrendingUp,
  Users,
  Menu,
  Map as MapIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthButtons } from "@/components/auth-buttons";
import { ModeSwitcher } from "@/components/mode-switcher";

const navLinks = [
  { label: "Поиск", icon: Search, href: "/search" },
  { label: "Персонаж", icon: User, href: "/character" },
  { label: "Личный кабинет", icon: Users, href: "/characters" },
  { label: "Мир", icon: Globe, href: "/world" },
  { label: "Магазин", icon: ShoppingBag, href: "/shop" },
  { label: "Развитие", icon: TrendingUp, href: "/development" },
  { label: "Инвентарь", icon: Backpack, href: "/inventory" },
  { label: "Заметки", icon: NotebookText, href: "/notes" },
  { label: "История", icon: BookOpen, href: "/history" },
  // Стол — карта, которую показывает мастер. Нужна тем, кто играет за
  // компьютером; на телефоне её нет, поэтому ссылка живёт только в шапке.
  { label: "Стол", icon: MapIcon, href: "/table" },
  // «Ещё» — вход в настройки и во всё, что не поместилось в шапку. На
  // телефоне это пятая вкладка таббара; на ПК таббара нет, и без этой ссылки
  // страница /more оставалась недостижимой — вместе с ней и привязка
  // к серверу.
  { label: "Ещё", icon: Menu, href: "/more" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md max-md:hidden">
      <div className="container mx-auto px-2 sm:px-4 h-14 flex items-center justify-between gap-1">
        <Link href="/" className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="hidden sm:inline text-sm sm:text-lg font-semibold tracking-tight">
            Roll & Rune
          </span>
        </Link>
        <nav className="flex items-center gap-0.5 sm:gap-1 max-sm:flex-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex items-center justify-center gap-1 px-1.5 sm:px-3 py-2 sm:py-1.5 text-xs sm:text-sm font-medium rounded-md hover:bg-accent hover:text-accent-foreground transition-colors max-sm:min-h-[44px] max-sm:min-w-0 max-sm:flex-1"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden lg:inline">{link.label}</span>
              </Link>
            );
          })}
          <ModeSwitcher />
          <AuthButtons />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
