"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NavIcon } from "@/components/nav-icon";
import { isNavActive, tabsFor } from "@/lib/nav-model";

/**
 * Нижние вкладки телефона: пять пунктов, средний — приподнят.
 *
 * Пункты берутся из общего списка разделов, а не выписываются здесь: раньше
 * таббар знал про четыре раздела, шапка — про одиннадцать, и добавленный
 * раздел попадал в один список, но не в другой.
 */
export function AppTabs({ mode }: { mode: "player" | "gm" }) {
  const pathname = usePathname();
  const tabs = tabsFor(mode);
  const middle = Math.floor(tabs.length / 2);
  const inCombat = pathname.startsWith("/combat");

  return (
    <nav
      className={`sm:hidden fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-md ${
        inCombat ? "combat-nav" : "bg-background/92"
      }`}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      data-testid="app-tabs"
    >
      <div className="flex items-end px-1 pt-1.5 pb-3">
        {tabs.map((item, i) => {
          const active = isNavActive(item.href, pathname);

          // Средняя вкладка — приподнятая кнопка: это то, ради чего
          // приложение открывают за столом.
          if (i === middle) {
            return (
              <div
                key={item.href}
                className="flex w-[76px] shrink-0 justify-center"
              >
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  className={`-mt-6 flex h-[60px] w-[60px] flex-col items-center justify-center gap-0.5 rounded-full text-white shadow-lg transition-transform active:scale-95 ${
                    active ? "bg-accent" : "bg-primary"
                  }`}
                >
                  <NavIcon name={item.icon} className="h-[22px] w-[22px]" />
                  <span className="t-caption font-semibold leading-none">
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`tap-target flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <NavIcon name={item.icon} className="h-[22px] w-[22px] shrink-0" />
              <span className="t-caption font-semibold leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
