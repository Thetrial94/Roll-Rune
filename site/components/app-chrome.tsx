"use client";

import { useAppMode } from "@/components/mode-provider";
import { AppRail } from "@/components/app-rail";
import { AppTabs } from "@/components/app-tabs";
import { AppTopBar } from "@/components/app-topbar";
import { ModePicker } from "@/components/mode-picker";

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
  const { mode, ready } = useAppMode();
  const current: "player" | "gm" = ready && mode === "gm" ? "gm" : "player";

  return (
    <div className="flex min-h-dvh w-full">
      <AppRail mode={current} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar mode={current} />
        {/* На телефоне снизу висит панель вкладок, а на листе персонажа — ещё
            и кнопка бросков. Без запаса последняя строка экрана уезжала под
            них: у листа под панелью пропадала первая плитка характеристик. */}
        <main className="flex-1 pb-28 sm:pb-0">{children}</main>
      </div>
      <AppTabs mode={current} />
      <ModePicker />
    </div>
  );
}
