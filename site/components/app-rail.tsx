"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, Swords } from "lucide-react";

import { NavIcon } from "@/components/nav-icon";
import {
  GROUP_LABEL,
  isNavActive,
  navFor,
  type NavItem,
} from "@/lib/nav-model";

/**
 * Боковая навигация: одна на планшет и компьютер, в двух плотностях.
 *
 * До 640px её нет вовсе — там нижние вкладки. От 640 до 1023px полоса узкая,
 * только значки: на планшете в портрете подписи съедают ширину, которая нужна
 * листу персонажа. От 1024px появляются подписи и группировка по разделам.
 *
 * Раньше вместо неё была горизонтальная шапка с одиннадцатью ссылками, где
 * подписи включались только на 1024px, а до того одиннадцать значков стояли
 * в ряд без единой подписи — угадать, что где, было нельзя.
 */
export function AppRail({
  mode,
  open = true,
}: {
  mode: "player" | "gm";
  /**
   * Свёрнутая полоса убирается целиком, а не ужимается до значков: половина
   * ширины, отданная навигации «на всякий случай», — это та же половина,
   * которой не хватает карте боя. Вернуть её можно кнопкой в верхней полосе.
   */
  open?: boolean;
}) {
  const pathname = usePathname();
  const items = navFor(mode);

  const groups = items.reduce<Record<string, NavItem[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  const renderItem = (item: NavItem) => {
    const active = isNavActive(item.href, pathname);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        title={item.label}
        className={`tap-target group flex rounded-xl transition-colors max-lg:flex-col max-lg:items-center max-lg:justify-center max-lg:gap-0.5 max-lg:px-1 max-lg:py-1.5 lg:items-center lg:gap-3 lg:px-3 ${
          active
            ? "bg-primary/12 text-primary hover:bg-primary/20"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
        {/* Подпись есть и на узкой полосе — иначе между 640 и 1024 пикселями
            в интерфейсе не остаётся ни одного слова, и раздел приходится
            угадывать по значку. */}
        <span className="max-lg:w-full max-lg:text-center max-lg:t-caption max-lg:font-semibold max-lg:leading-tight lg:t-body lg:truncate font-medium">
          {item.label}
        </span>
      </Link>
    );
  };

  // Не <aside>: боковая полоса — это навигация, а не «дополнительное
  // содержимое», и внутри у неё уже есть <nav>. Заодно экраны, у которых свой
  // <aside> (список записей мастера), перестают с ней путаться.
  return (
    <div
      data-testid="app-rail"
      hidden={!open}
      className="max-sm:hidden sticky top-0 z-40 flex h-dvh w-[92px] shrink-0 flex-col border-r bg-background/95 backdrop-blur-md lg:w-[232px]"
    >
      <Link
        href={mode === "gm" ? "/gm" : "/"}
        className="press flex h-14 shrink-0 items-center gap-2 px-3 transition-colors hover:bg-muted/60 max-lg:justify-center"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          {mode === "gm" ? (
            <Swords className="h-[18px] w-[18px]" />
          ) : (
            <Sparkles className="h-[18px] w-[18px]" />
          )}
        </span>
        <span className="max-lg:hidden min-w-0">
          <span className="block truncate t-card-title">Roll &amp; Rune</span>
          <span className="block t-caption text-muted-foreground">
            {mode === "gm" ? "режим мастера" : "режим игрока"}
          </span>
        </span>
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-1.5 pb-3 lg:px-2">
        {(["play", "character", "reference", "system"] as const).map((group) => {
          const list = groups[group];
          if (!list || list.length === 0) return null;
          return (
            <div key={group} className="pb-1">
              <div className="t-rubric max-lg:hidden px-3 pb-1 pt-3 text-muted-foreground">
                {GROUP_LABEL[group]}
              </div>
              <div
                className="lg:hidden mx-2 my-2 h-px bg-border"
                aria-hidden="true"
              />
              <div className="max-lg:pt-2 space-y-0.5">
                {list.map(renderItem)}
              </div>
            </div>
          );
        })}
      </nav>
    </div>
  );
}
