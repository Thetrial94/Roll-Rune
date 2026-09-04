"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/screen";

/**
 * Общая оболочка экранов мастера.
 *
 * Раньше каждый из шести экранов собирал шапку сам: у карт значок стоял в
 * строке с названием, у записей и заготовок значка не было вовсе, у бросков и
 * ширмы — был, но крупнее; ширина содержимого гуляла от `max-w-4xl` до
 * `max-w-6xl` без причины. Здесь одна форма на все — как `Screen` и
 * `ScreenHeader` на игровой половине приложения.
 */
export function GmScreen({
  children,
  width = "wide",
}: {
  children: ReactNode;
  width?: "default" | "wide" | "full";
}) {
  return <Screen width={width}>{children}</Screen>;
}

/** Экран ещё грузится: одна строка вместо мигающей пустоты. */
export function GmLoading({ children }: { children: ReactNode }) {
  return (
    <Screen width="wide">
      <p className="t-body text-muted-foreground">{children}</p>
    </Screen>
  );
}

/**
 * «Нет активной кампании» — один блок вместо пяти почти одинаковых копий,
 * расходившихся подписью кнопки: где-то «К группам», где-то «К кампаниям».
 */
export function GmNoCampaign({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <Screen width="wide">
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-border-strong p-8 text-center">
        <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
        <h1 className="t-card-title">Нет активной кампании</h1>
        <p className="mx-auto mt-2 max-w-md t-body text-muted-foreground">
          {children}
        </p>
        <Button className="mt-4" onClick={() => router.push("/gm/campaigns")}>
          К кампаниям
        </Button>
      </div>
    </Screen>
  );
}
