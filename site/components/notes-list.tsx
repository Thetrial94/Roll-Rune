"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  NotebookText,
  Search,
  Pin,
  PinOff,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Note } from "@/lib/models";
import { noteSchema, noteTags, type NoteTag } from "@/lib/validation";

interface NoteForm {
  title: string;
  content: string;
  tags: NoteTag[];
  pinned: boolean;
}

const defaultForm: NoteForm = {
  title: "",
  content: "",
  tags: [],
  pinned: false,
};

const tagColors: Record<NoteTag, string> = {
  NPC: "bg-chart-3/10 text-primary border-border",
  локации: "bg-primary/10 text-primary border-border",
  сюжет: "bg-chart-4/10 text-chart-4 border-border",
  планы: "bg-accent/10 text-accent border-border",
};

export function NotesList() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<NoteForm>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const searchSeqRef = useRef(0);

  const fetchNotes = useCallback((q?: string) => {
    const seq = ++searchSeqRef.current;
    const params = q ? `?search=${encodeURIComponent(q)}` : "";
    return fetch(`/api/notes${params}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Не удалось загрузить заметки");
        const data = await res.json();
        // A newer search may start while the response body is being read.
        if (seq === searchSeqRef.current) setNotes(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (seq === searchSeqRef.current) toast.error("Не удалось загрузить заметки");
      })
      .finally(() => {
        if (seq === searchSeqRef.current) setLoaded(true);
      });
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleSearch = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const q = e.target.value;
      setSearch(q);
      fetchNotes(q || undefined);
    },
    [fetchNotes]
  );

  const openAdd = useCallback(() => {
    setEditingId(null);
    setForm(defaultForm);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((note: Note) => {
    setEditingId(note.id);
    setForm({
      title: note.title,
      content: note.content,
      tags: note.tags as NoteTag[],
      pinned: note.pinned,
    });
    setDialogOpen(true);
  }, []);

  const toggleTag = useCallback((tag: NoteTag) => {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag)
        ? f.tags.filter((t) => t !== tag)
        : [...f.tags, tag],
    }));
  }, []);

  const sortNotes = useCallback((list: Note[]): Note[] => {
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, []);

  const togglePinned = useCallback(
    (note: Note) => {
      const loadingId = toast.loading("Обновляем...");
      fetch("/api/notes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: note.id,
          title: note.title,
          content: note.content,
          tags: note.tags as NoteTag[],
          pinned: !note.pinned,
        }),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error("Ошибка обновления");
          const updated = await res.json();
          setNotes((prev) =>
            sortNotes(prev.map((n) => (n.id === note.id ? updated : n)))
          );
          toast.success(note.pinned ? "Откреплено" : "Закреплено", {
            id: loadingId,
          });
        })
        .catch(() => {
          toast.error("Ошибка обновления", { id: loadingId });
        });
    },
    [sortNotes]
  );

  const handleSave = useCallback(async () => {
    const parsed = noteSchema.safeParse(form);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      toast.error(first?.message || "Некорректные данные");
      return;
    }

    setSaving(true);
    const id = toast.loading("Сохраняем...");

    try {
      if (editingId) {
        const res = await fetch("/api/notes", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingId, ...parsed.data }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Ошибка сохранения");
        }

        const updated = await res.json();
        setNotes((prev) =>
          sortNotes(prev.map((n) => (n.id === editingId ? updated : n)))
        );
        toast.success("Сохранено", { id });
      } else {
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Ошибка создания");
        }

        const created = await res.json();
        setNotes((prev) => sortNotes([...prev, created]));
        toast.success("Заметка добавлена", { id });
      }

      setDialogOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка сохранения", { id });
    } finally {
      setSaving(false);
    }
  }, [form, editingId, sortNotes]);

  const handleDelete = useCallback((note: Note) => {
    toast(`Удалить «${note.title}»?`, {
      action: {
        label: "Удалить",
        onClick: async () => {
          const loadingId = toast.loading("Удаляем...");
          try {
            const res = await fetch(`/api/notes?id=${note.id}`, {
              method: "DELETE",
            });
            if (!res.ok) throw new Error("Ошибка удаления");
            setNotes((prev) => prev.filter((n) => n.id !== note.id));
            toast.success("Удалено", { id: loadingId });
          } catch {
            toast.error("Ошибка удаления", { id: loadingId });
          }
        },
      },
      cancel: { label: "Отмена", onClick: () => {} },
    });
  }, []);

  if (!loaded) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-8">
            <div className="h-6 bg-muted rounded animate-pulse" />
          </CardContent>
        </Card>
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-20 bg-muted rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-xl font-semibold text-foreground">Все заметки</h2>
        <Button onClick={openAdd} className="max-sm:min-h-[44px]">
          <Plus className="h-4 w-4 mr-2" />
          Новая заметка
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-9 max-sm:min-h-[44px]"
          placeholder="Поиск по заголовку и тексту..."
          value={search}
          onChange={handleSearch}
        />
      </div>

      {notes.length === 0 ? (
        <Card className="ring-1 ring-border">
          <CardContent className="p-12 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
              <NotebookText className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-4">
              {search ? "Ничего не найдено" : "Заметок пока нет"}
            </p>
            <Button variant="outline" onClick={openAdd}>
              <Plus className="h-4 w-4 mr-2" />
              {search ? "Создать заметку" : "Создать первую заметку"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <Card
              key={note.id}
              className={`ring-1 ring-border card-hover ${
                note.pinned ? "ring-2 ring-accent/50" : ""
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {note.pinned && (
                        <Pin className="h-3.5 w-3.5 text-accent shrink-0" />
                      )}
                      <h3 className="font-semibold text-foreground truncate">
                        {note.title}
                      </h3>
                    </div>
                    {note.tags && note.tags.length > 0 && (
                      <div className="flex gap-1.5 mt-1.5 flex-wrap">
                        {note.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className={
                              tagColors[tag as NoteTag] ||
                              "bg-muted text-muted-foreground"
                            }
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {note.content && (
                      <p className="t-body text-muted-foreground mt-1.5 line-clamp-3 whitespace-pre-wrap">
                        {note.content}
                      </p>
                    )}
                    <p className="t-caption text-muted-foreground mt-2">
                      {new Date(note.updatedAt).toLocaleDateString("ru-RU", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => togglePinned(note)}
                      title={note.pinned ? "Открепить" : "Закрепить"}
                      className="max-sm:min-h-[44px] max-sm:min-w-[44px]"
                    >
                      {note.pinned ? (
                        <PinOff className="h-4 w-4 text-accent" />
                      ) : (
                        <Pin className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(note)}
                      aria-label={`Изменить заметку «${note.title}»`}
                      title="Изменить"
                      className="max-sm:min-h-[44px] max-sm:min-w-[44px]"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(note)}
                      aria-label={`Удалить заметку «${note.title}»`}
                      title="Удалить"
                      className="text-destructive hover:text-destructive max-sm:min-h-[44px] max-sm:min-w-[44px]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85dvh] grid-rows-[auto_1fr_auto] p-0 gap-0">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>
              {editingId ? "Редактировать заметку" : "Новая заметка"}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto px-6 py-4 min-h-0">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="title">Заголовок</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="content">Текст</Label>
                <Textarea
                  id="content"
                  value={form.content}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setForm((f) => ({ ...f, content: e.target.value }))
                  }
                  rows={8}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Теги</Label>
                <div className="flex gap-2 flex-wrap">
                  {noteTags.map((tag) => {
                    const selected = form.tags.includes(tag);
                    return (
                      <Badge
                        key={tag}
                        variant="outline"
                        role="button"
                        tabIndex={0}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? tagColors[tag] + " ring-1 ring-accent/40"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                        onClick={() => toggleTag(tag)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleTag(tag);
                          }
                        }}
                      >
                        {selected ? "✓ " : "+ "}
                        {tag}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="px-6 pb-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Сохранение..." : editingId ? "Сохранить" : "Добавить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
