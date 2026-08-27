"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pin, PinOff, Trash2, NotebookText, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useGm } from "@/components/gm-provider";
import {
  NOTE_KINDS,
  NOTE_KIND_LABEL,
  addNote,
  deleteNote,
  filterNotes,
  getActiveCampaign,
  newId,
  sortedNotes,
  toggleNotePin,
  updateNote,
  type CampaignNote,
  type NoteKind,
} from "@/lib/gm-store";

export function GmNotes() {
  const { state, update, ready } = useGm();
  const router = useRouter();
  const campaign = getActiveCampaign(state);

  const [picked, setPicked] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<NoteKind | null>(null);
  const [query, setQuery] = useState("");

  if (!ready) {
    return (
      <div className="container mx-auto px-4 py-8 text-sm text-muted-foreground">
        Загружаю записи…
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl rounded-xl border border-dashed p-8 text-center">
          <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          <h1 className="text-lg font-semibold">Нет активной кампании</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Записи привязаны к кампании — так заметки по разным столам не
            смешиваются. Создайте кампанию или выберите активную.
          </p>
          <Button className="mt-4" onClick={() => router.push("/gm/campaigns")}>
            К кампаниям
          </Button>
        </div>
      </div>
    );
  }

  const all = sortedNotes(campaign);
  const visible = filterNotes(all, { kind: kindFilter, query });
  const selected =
    (picked ? campaign.notes.find((n) => n.id === picked) : undefined) ??
    visible[0] ??
    null;

  const create = (kind: NoteKind) => {
    const id = newId();
    const today = new Date().toISOString().slice(0, 10);
    update((prev) =>
      addNote(
        prev,
        campaign.id,
        {
          kind,
          title: kind === "session" ? `Сессия от ${today}` : "",
          date: kind === "session" ? today : "",
        },
        { id }
      )
    );
    setPicked(id);
    setKindFilter(null);
    setQuery("");
  };

  const patch = (noteId: string, value: Partial<CampaignNote>) =>
    update((prev) => updateNote(prev, campaign.id, noteId, value));

  const remove = (note: CampaignNote) => {
    toast(`Удалить запись «${note.title || "без названия"}»?`, {
      action: {
        label: "Удалить",
        onClick: () => {
          update((prev) => deleteNote(prev, campaign.id, note.id));
          setPicked(null);
          toast.success("Запись удалена");
        },
      },
      cancel: { label: "Отмена", onClick: () => {} },
    });
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-5 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Записи по кампании
          </h1>
          <p className="text-sm text-muted-foreground">
            «{campaign.name}» · {campaign.notes.length} запис(ей). NPC, локации,
            сюжет, планы и журнал сессий — всё внутри этого стола.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(260px,340px)_1fr]">
          <aside className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {NOTE_KINDS.map((kind) => (
                <Button
                  key={kind}
                  size="sm"
                  variant="outline"
                  onClick={() => create(kind)}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  {NOTE_KIND_LABEL[kind]}
                </Button>
              ))}
            </div>

            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по записям"
              aria-label="Поиск по записям"
            />

            <div className="flex flex-wrap gap-1.5">
              <FilterChip
                active={kindFilter === null}
                onClick={() => setKindFilter(null)}
              >
                Все
              </FilterChip>
              {NOTE_KINDS.map((kind) => (
                <FilterChip
                  key={kind}
                  active={kindFilter === kind}
                  onClick={() => setKindFilter(kind)}
                >
                  {NOTE_KIND_LABEL[kind]}
                </FilterChip>
              ))}
            </div>

            {visible.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center">
                <NotebookText className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm text-muted-foreground">
                  {all.length === 0
                    ? "Записей пока нет. Кнопки сверху создают запись нужного вида."
                    : "Ничего не нашлось по этому фильтру."}
                </p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {visible.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(note.id)}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        note.id === selected?.id
                          ? "border-primary bg-accent/40"
                          : "hover:bg-accent/20"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {note.pinned && (
                          <Pin className="h-3.5 w-3.5 shrink-0 fill-primary text-primary" />
                        )}
                        <span className="truncate font-medium">
                          {note.title || "Без названия"}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-muted-foreground">
                        {NOTE_KIND_LABEL[note.kind]}
                        {note.date ? ` · ${note.date}` : ""}
                        {note.body ? ` · ${note.body.slice(0, 40)}` : ""}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          {selected ? (
            <section className="space-y-4 rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selected.kind}
                  onChange={(e) =>
                    patch(selected.id, { kind: e.target.value as NoteKind })
                  }
                  aria-label="Вид записи"
                  className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                >
                  {NOTE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {NOTE_KIND_LABEL[kind]}
                    </option>
                  ))}
                </select>

                {selected.kind === "session" && (
                  <Input
                    type="date"
                    className="h-9 w-40"
                    value={selected.date}
                    aria-label="Дата игры"
                    onChange={(e) =>
                      patch(selected.id, { date: e.target.value })
                    }
                  />
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    update((prev) =>
                      toggleNotePin(prev, campaign.id, selected.id)
                    )
                  }
                >
                  {selected.pinned ? (
                    <>
                      <PinOff className="mr-1.5 h-3.5 w-3.5" />
                      Открепить
                    </>
                  ) : (
                    <>
                      <Pin className="mr-1.5 h-3.5 w-3.5" />
                      Закрепить
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto text-destructive"
                  onClick={() => remove(selected)}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Удалить
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="note-title">Заголовок</Label>
                <Input
                  id="note-title"
                  value={selected.title}
                  placeholder="Например: Староста Гарен"
                  onChange={(e) => patch(selected.id, { title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="note-body">Текст</Label>
                <Textarea
                  id="note-body"
                  rows={16}
                  value={selected.body}
                  placeholder="Что важно помнить об этом за столом…"
                  onChange={(e) => patch(selected.id, { body: e.target.value })}
                />
              </div>
            </section>
          ) : (
            <div className="flex items-center justify-center rounded-xl border border-dashed p-12 text-sm text-muted-foreground">
              Выберите запись слева или создайте новую.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:bg-accent"
      }`}
    >
      {children}
    </button>
  );
}
