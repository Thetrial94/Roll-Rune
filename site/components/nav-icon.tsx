"use client";

import {
  Backpack,
  BookOpen,
  Dices,
  Globe,
  House,
  LayoutDashboard,
  Library,
  Map as MapIcon,
  Menu,
  NotebookText,
  ScrollText,
  Search,
  Skull,
  Sparkles,
  Swords,
  TrendingUp,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

/**
 * Значки разделов по имени: сам список разделов лежит в `lib/nav-model.ts` и
 * ничего не знает о React, поэтому значок подставляется здесь.
 */
const ICONS: Record<string, LucideIcon> = {
  Backpack,
  BookOpen,
  Dices,
  Globe,
  House,
  LayoutDashboard,
  Library,
  Map: MapIcon,
  Menu,
  NotebookText,
  ScrollText,
  Search,
  Skull,
  Sparkles,
  Swords,
  TrendingUp,
  User,
  Users,
};

export function NavIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon className={className} />;
}

export function navIconFor(name: string): LucideIcon {
  return ICONS[name] ?? Sparkles;
}
