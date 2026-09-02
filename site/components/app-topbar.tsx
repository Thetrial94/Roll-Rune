"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, Search } from "lucide-react";

import { AuthButtons } from "@/components/auth-buttons";
import { CharacterChip } from "@/components/character-chip";
import { ModeSwitcher } from "@/components/mode-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { navFor, titleForPath } from "@/lib/nav-model";

/**
 * Верхняя полоса: где я сейчас и кем играю.
 *
 * Одна на все ширины — этим она и отличается от прежней шапки, которая на
 * телефоне пряталась целиком, и на телефоне не оставалось ни названия экрана,
 * ни переключателя персонажа, ни выхода из учётной записи.
 *
 * Слева — название текущего раздела (а на вложенных экранах ещё и «назад»),
 * справа — активный персонаж, поиск и служебные кнопки. На узких экранах
 * служебные кнопки уезжают: там их место на экране «Ещё».
 */
export function AppTopBar({ mode }: { mode: "player" | "gm" }) {
  const pathname = usePathname();
  const router = useRouter();
  const items = navFor(mode);
  const title = titleForPath(mode, pathname);
  const isSection = items.some((i) => i.href === pathname);
  // Боевой экран не наследует тему: он всегда тёмно-зелёный. Верхняя полоса
  // должна уйти в тот же цвет, иначе над тёмным экраном висит светлая
  // плашка — ровно тот шов, ради отсутствия которого бою и заведена своя
  // поверхность.
  const inCombat = pathname.startsWith("/combat");

  return (
    <header
      className={`sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b px-3 backdrop-blur-md sm:px-4 ${
        inCombat ? "combat-nav text-white" : "bg-background/92"
      }`}
    >
      {!isSection && (
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Назад"
          className="tap-target -ml-2 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      <div className="min-w-0 flex-1">
        <span className="block truncate t-card-title">
          {title}
        </span>
      </div>

      <Link
        href="/search"
        aria-label="Поиск"
        className="tap-target flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
      >
        <Search className="h-5 w-5" />
      </Link>

      {mode === "player" && <CharacterChip compact />}

      <div className="max-sm:hidden flex items-center gap-1">
        <ModeSwitcher />
        <AuthButtons />
        <ThemeToggle />
      </div>
    </header>
  );
}
