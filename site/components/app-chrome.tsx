"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

import { useAppMode } from "@/components/mode-provider";
import { AppRail } from "@/components/app-rail";
import { AppTabs } from "@/components/app-tabs";
import { AppTopBar } from "@/components/app-topbar";
import { ModePicker } from "@/components/mode-picker";
import { isGmRoute } from "@/lib/app-mode";
import { titleForPath } from "@/lib/nav-model";
import {
  getRailServerSnapshot,
  getRailSnapshot,
  isBattleRoute,
  railOpen,
  saveRail,
  subscribeRail,
  withRailOpen,
} from "@/lib/rail-prefs";

/**
 * Оболочка приложения: одна на телефон, планшет, сайт и настольную программу.
 *
 * Форма навигации меняется по ширине окна, набор разделов — нет:
 *   до 640px  — нижние вкладки и верхняя полоса;
 *   640–1023  — узкая боковая полоса значками;
 *   от 1024px — боковая полоса с подписями и группами.
 *
 * Режим мастера отличается только списком разделов и цветом подписи в углу:
 * раньше у него была своя шапка на всю ширину и никакой навигации на узком
 * окне — на ноутбуке с открытой картой мастер терял половину ссылок.
 */
export function AppChrome({ children }: { children: React.ReactNode }) {
  const { mode, ready, setMode } = useAppMode();

  // Боковую полосу можно свернуть, и запоминается это отдельно для боя и для
  // остальных экранов: в бою главное — карта, и полоса там по умолчанию
  // закрыта, а на листе персонажа остаётся открытой.
  const pathname = usePathname();
  const forcedGm = isGmRoute(pathname);
  const current: "player" | "gm" =
    forcedGm || (ready && mode === "gm") ? "gm" : "player";

  useEffect(() => {
    if (ready && forcedGm && mode !== "gm") setMode("gm");
  }, [forcedGm, mode, ready, setMode]);

  useEffect(() => {
    const title = titleForPath(current, pathname);
    document.title = title === "Roll & Rune" ? title : `${title} — Roll & Rune`;
  }, [current, pathname]);
  const battle = isBattleRoute(pathname);
  const rail = useSyncExternalStore(
    subscribeRail,
    getRailSnapshot,
    getRailServerSnapshot,
  );
  const open = railOpen(rail, battle);
  const toggleRail = () => saveRail(withRailOpen(rail, battle, !open));

  return (
    <div className="flex min-h-dvh w-full">
      <AppRail mode={current} open={open} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar mode={current} railOpen={open} onToggleRail={toggleRail} />
        {/* На телефоне снизу висит панель вкладок, а на листе персонажа — ещё
            и кнопка бросков. Без запаса последняя строка экрана уезжала под
            них: у листа под панелью пропадала первая плитка характеристик. */}
        <main className="flex-1 pb-28 sm:pb-0">{children}</main>
      </div>
      <AppTabs mode={current} />
      {!forcedGm && <ModePicker />}
    </div>
  );
}
