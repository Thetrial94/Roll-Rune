"use client";

import { useRouter } from "next/navigation";
import { useAppMode } from "@/components/mode-provider";
import { Swords, User } from "lucide-react";
import type { AppMode } from "@/lib/app-mode";

/** Переключатель «игрок / мастер» в шапке настольной версии. */
export function ModeSwitcher() {
  const { ready, gmAvailable, mode, setMode } = useAppMode();
  const router = useRouter();

  if (!ready || !gmAvailable) return null;

  const switchTo = (next: AppMode) => {
    if (next === mode) return;
    setMode(next);
    router.push(next === "gm" ? "/gm" : "/");
  };

  const item = (value: AppMode, label: string, Icon: typeof User) => {
    const active = mode === value;
    return (
      <button
        key={value}
        type="button"
        onClick={() => switchTo(value)}
        aria-pressed={active}
        title={`Режим: ${label}`}
        className={`press inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 t-caption font-medium transition-colors ${
          active
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {label}
      </button>
    );
  };

  return (
    <div className="flex items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5">
      {item("player", "Игрок", User)}
      {item("gm", "Мастер", Swords)}
    </div>
  );
}
