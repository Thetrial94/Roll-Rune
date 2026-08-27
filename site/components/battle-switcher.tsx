"use client";

import { Play, Trash2, Swords } from "lucide-react";
import { battleSummary, type SavedBattle } from "@/lib/battles-store";

/**
 * Список сохранённых боёв: к любому можно вернуться, между ними можно
 * переключаться. Открытый бой помечен и не предлагает кнопку возврата.
 */
export function BattleSwitcher({
  battles,
  currentId,
  onOpen,
  onRemove,
}: {
  battles: SavedBattle[];
  currentId: string | null;
  onOpen: (battle: SavedBattle) => void;
  onRemove: (id: string) => void;
}) {
  if (battles.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center gap-1.5">
        <Swords className="h-4 w-4 text-muted-foreground" />
        <span className="t-caption font-semibold text-muted-foreground">
          Сохранённые бои
        </span>
      </div>

      <ul className="space-y-1.5">
        {battles.map((battle) => {
          const { round, alive, total } = battleSummary(battle);
          const isCurrent = battle.id === currentId;
          return (
            <li
              key={battle.id}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
                isCurrent ? "bg-primary/10" : "bg-muted/40"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate t-body font-semibold">
                  {battle.title}
                  {battle.status === "finished" ? (
                    <span className="ml-1.5 t-caption font-normal text-muted-foreground">
                      завершён
                    </span>
                  ) : null}
                </div>
                <div className="t-caption text-muted-foreground">
                  {isCurrent
                    ? "идёт сейчас"
                    : `Раунд ${round} · ${alive} из ${total} в строю`}
                </div>
              </div>

              {isCurrent ? (
                <span className="t-caption font-semibold text-primary">
                  открыт
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpen(battle)}
                  className="tap-target flex items-center gap-1 rounded-full bg-primary px-3 t-caption font-semibold text-primary-foreground"
                >
                  <Play className="h-3.5 w-3.5" />
                  Вернуться
                </button>
              )}

              <button
                type="button"
                onClick={() => onRemove(battle.id)}
                aria-label={`Удалить бой ${battle.title}`}
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
