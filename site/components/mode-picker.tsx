"use client";

import { useAppMode } from "@/components/mode-provider";
import { Swords, User } from "lucide-react";

/**
 * Выбор режима при первом запуске настольной версии. Показывается ровно один
 * раз — дальше режим меняется переключателем в шапке.
 */
export function ModePicker() {
  const { ready, chosen, gmAvailable, setMode } = useAppMode();

  if (!ready || chosen || !gmAvailable) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 backdrop-blur-sm p-6">
      <div className="w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Roll &amp; Rune</h1>
          <p className="text-muted-foreground">
            Как вы будете пользоваться программой? Режим можно переключить в
            любой момент.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode("player")}
            className="group rounded-2xl border-2 border-border bg-card p-6 text-left transition-colors hover:border-primary hover:bg-accent/40"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <User className="h-6 w-6" />
            </div>
            <div className="text-lg font-semibold">Я игрок</div>
            <p className="mt-2 text-sm text-muted-foreground">
              Лист персонажа, инвентарь, заклинания, повышение уровня и
              справочники. То же, что в мобильном приложении.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("gm")}
            className="group rounded-2xl border-2 border-border bg-card p-6 text-left transition-colors hover:border-primary hover:bg-accent/40"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Swords className="h-6 w-6" />
            </div>
            <div className="text-lg font-semibold">Я мастер</div>
            <p className="mt-2 text-sm text-muted-foreground">
              Подготовка к играм, генератор столкновений, трекер инициативы,
              заметки по кампаниям и несколько групп параллельно.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
