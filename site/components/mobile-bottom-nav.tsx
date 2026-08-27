"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, User, Swords, Backpack, Menu } from "lucide-react";

/**
 * Нижняя навигация: четыре раздела плюс центральная кнопка «Игра».
 *
 * Было восемь пунктов — на 390px каждая цель получалась около 44px в ширину,
 * подписи обрезались («Личный ка…»). Разделы, ушедшие из таббара (Мир,
 * Магазин, Развитие, Заметки, История, Личный кабинет), собраны во вкладке
 * «Ещё» и остаются доступны по прямым ссылкам.
 *
 * Строка с активным персонажем убрана: её роль берёт чип-переключатель
 * в шапке экранов (см. CharacterChip).
 */

const navLinks = [
  { label: "Главная", icon: House, href: "/" },
  { label: "Лист", icon: User, href: "/character" },
  { label: "Сумка", icon: Backpack, href: "/inventory" },
  { label: "Ещё", icon: Menu, href: "/more" },
] as const;

const COMBAT_HREF = "/combat";

export function MobileBottomNav() {
  const pathname = usePathname();
  const inCombat =
    pathname === COMBAT_HREF || pathname.startsWith(COMBAT_HREF + "/");

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  // Первые два пункта слева от центральной кнопки, остальные справа.
  const left = navLinks.slice(0, 2);
  const right = navLinks.slice(2);

  const renderLink = (link: (typeof navLinks)[number]) => {
    const Icon = link.icon;
    const active = isActive(link.href);

    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? "page" : undefined}
        className={`tap-target flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
          active
            ? "text-primary"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Icon className="h-[22px] w-[22px] shrink-0" />
        <span className="t-caption font-semibold leading-none">
          {link.label}
        </span>
      </Link>
    );
  };

  return (
    <nav
      className={`md:hidden fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-md ${
        inCombat ? "combat-nav" : "bg-background/92"
      }`}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="flex items-end px-1 pt-1.5 pb-3">
        {left.map(renderLink)}

        <div className="flex w-[76px] shrink-0 justify-center">
          <Link
            href={COMBAT_HREF}
            aria-current={inCombat ? "page" : undefined}
            aria-label="Боевой режим"
            className={`-mt-6 flex h-[60px] w-[60px] flex-col items-center justify-center gap-0.5 rounded-full text-white shadow-lg transition-transform active:scale-95 ${
              inCombat ? "bg-accent" : "bg-primary"
            }`}
          >
            <Swords className="h-[22px] w-[22px]" />
            <span className="text-[10px] font-semibold leading-none">
              {inCombat ? "Бой" : "Игра"}
            </span>
          </Link>
        </div>

        {right.map(renderLink)}
      </div>
    </nav>
  );
}
