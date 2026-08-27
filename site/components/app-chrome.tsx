"use client";

import { useAppMode } from "@/components/mode-provider";
import { SiteHeader } from "@/components/site-header";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { GmHeader } from "@/components/gm-header";
import { ModePicker } from "@/components/mode-picker";

/**
 * Обвязка приложения: в режиме игрока — привычные шапка и нижняя навигация,
 * в режиме мастера — мастерская шапка на всю ширину (режим только для ПК,
 * поэтому нижний таббар там не нужен).
 */
export function AppChrome({ children }: { children: React.ReactNode }) {
  const { mode, ready } = useAppMode();
  const gm = ready && mode === "gm";

  return (
    <>
      {gm ? <GmHeader /> : <SiteHeader />}
      <main className={gm ? "flex-1" : "flex-1 pb-16 md:pb-0"}>{children}</main>
      {!gm && <MobileBottomNav />}
      <ModePicker />
    </>
  );
}
