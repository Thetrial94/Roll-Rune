"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { NotebookPen, ChevronDown, ChevronUp, Pin, Search } from "lucide-react";
import { useGm } from "@/components/gm-provider";
import {
  NOTE_KIND_LABEL,
  appendSessionLog,
  filterNotes,
  sessionLogFor,
  sortedNotes,
} from "@/lib/gm-store";
import type { CampaignNote } from "@/lib/gm-store";

/**
 * Заметки прямо в трекере — в обе стороны.
 *
 * Записать мастер мог и раньше: строка уходит в журнал сессии за сегодняшний
 * день с номером раунда. А вот прочитать заготовленное — зацепку, реплику NPC,
 * тактику — было негде: записи кампании живут в отдельном разделе, и во время
 * боя мастер до них не дотягивался, не уйдя с трекера. Ровно то, ради чего их и
 * пишут, оказывалось недоступно в единственный нужный момент.
 *
 * Теперь сверху — подготовленные записи кампании с поиском (закреплённые
 * первыми, разворачиваются по нажатию), снизу — сегодняшний журнал и поле
 * ввода. Журнальные записи в верхний список не попадают: это и есть нижняя
 * половина панели.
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
  const [query, setQuery] = useState("");
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);

  const campaign = campaignId
    ? (state.campaigns.find((c) => c.id === campaignId) ?? null)
    : null;

  // Список считается до всякого раннего возврата: хук нельзя звать под
  // условием, иначе React потеряет порядок хуков при первой же отрисовке
  // без кампании.
  const prepared = useMemo(() => {
    if (!campaign) return [];
    return filterNotes(
      sortedNotes(campaign).filter((n) => n.kind !== "session"),
      { query }
    );
  }, [campaign, query]);

  if (!ready) return null;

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
        <div className="space-y-3 border-t border-border px-3 py-3">
          {/* Заготовленное: то, ради чего заметки и пишут до игры. */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Найти запись кампании"
                aria-label="Поиск по записям кампании"
                className="min-w-0 flex-1 bg-transparent t-caption outline-none"
              />
            </label>
            {prepared.length === 0 ? (
              <p className="t-caption text-muted-foreground">
                {query
                  ? "Ничего не нашлось."
                  : "Записей кампании пока нет — они появятся здесь, как только вы их заведёте в разделе «Записи»."}
              </p>
            ) : (
              <ul className="max-h-56 space-y-1 overflow-y-auto">
                {prepared.map((note) => (
                  <NoteRow
                    key={note.id}
                    note={note}
                    open={openNoteId === note.id}
                    onToggle={() =>
                      setOpenNoteId((id) => (id === note.id ? null : note.id))
                    }
                  />
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2 border-t border-border pt-3">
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
        </div>
      ) : null}
    </div>
  );
}

/** Одна подготовленная запись: заголовок всегда, текст — по нажатию. */
function NoteRow({
  note,
  open,
  onToggle,
}: {
  note: CampaignNote;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-baseline gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-primary/5"
      >
        {note.pinned && (
          <Pin className="h-3 w-3 shrink-0 translate-y-0.5 text-accent" />
        )}
        <span className="min-w-0 flex-1 truncate t-caption font-medium">
          {note.title || "Без заголовка"}
        </span>
        <span className="shrink-0 rounded-full bg-primary/10 px-1.5 t-caption text-muted-foreground">
          {NOTE_KIND_LABEL[note.kind]}
        </span>
      </button>
      {open && note.body ? (
        <p className="whitespace-pre-wrap px-2 pb-2 t-caption text-muted-foreground">
          {note.body}
        </p>
      ) : null}
    </li>
  );
}
