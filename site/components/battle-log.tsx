"use client";

import { useState } from "react";
import { toast } from "sonner";
import { NotebookPen, ChevronDown, ChevronUp } from "lucide-react";
import { useGm } from "@/components/gm-provider";
import { appendSessionLog, sessionLogFor } from "@/lib/gm-store";

/**
 * Заметки по ходу игры прямо в трекере: строка уходит в журнал сессии текущей
 * кампании за сегодняшний день, помеченная номером раунда.
 */
export function BattleLog({
  campaignId,
  round,
}: {
  campaignId: string | null;
  round: number;
}) {
  const { state, update, ready } = useGm();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  if (!ready) return null;

  const campaign = campaignId
    ? (state.campaigns.find((c) => c.id === campaignId) ?? null)
    : null;

  const today = new Date().toISOString().slice(0, 10);
  const log = campaign ? sessionLogFor(campaign, today) : null;
  const lines = log?.body ? log.body.split("\n").filter(Boolean) : [];
  const lastLines = lines.slice(-4);

  const write = () => {
    if (!campaign) return;
    const line = text.trim();
    if (!line) return;
    update((prev) => appendSessionLog(prev, campaign.id, line, { round }));
    setText("");
    toast.success("Записано в журнал сессии");
  };

  if (!campaign) {
    return null;
  }

  return (
    <div className="mx-3 mt-2 rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
      >
        <NotebookPen className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 t-caption font-semibold">
          Заметки по игре
          {lines.length > 0 ? (
            <span className="ml-1.5 font-normal text-muted-foreground">
              · {lines.length} за сегодня
            </span>
          ) : null}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {open ? (
        <div className="space-y-2 border-t border-border px-3 py-3">
          {lastLines.length > 0 ? (
            <ul className="space-y-1">
              {lastLines.map((line, i) => (
                <li key={i} className="t-caption text-muted-foreground">
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <p className="t-caption text-muted-foreground">
              Записи попадут в журнал сессии кампании «{campaign.name}».
            </p>
          )}

          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") write();
              }}
              placeholder="Что произошло…"
              aria-label="Заметка по ходу игры"
              className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 t-body outline-none"
            />
            <button
              type="button"
              onClick={write}
              className="tap-target shrink-0 rounded-lg bg-primary px-4 t-caption font-semibold text-primary-foreground"
            >
              Записать
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
