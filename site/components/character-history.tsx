"use client";

import { useEffect, useState, useCallback } from "react";
import { Save, BookOpen, BookMarked, Compass, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { CharacterHistory } from "@/lib/models";

const SECTIONS = [
  {
    key: "biography",
    title: "Биография",
    icon: BookOpen,
    color: "from-accent to-accent",
    placeholder: "Расскажите историю своего персонажа...",
  },
  {
    key: "past",
    title: "Прошлое",
    icon: BookMarked,
    color: "from-accent to-chart-5",
    placeholder: "Что случилось с вашим персонажем раньше?...",
  },
  {
    key: "plans",
    title: "Планы",
    icon: Compass,
    color: "from-accent to-accent",
    placeholder: "Какие цели стоят перед персонажем?...",
  },
  {
    key: "quests",
    title: "Текущие квесты",
    icon: ScrollText,
    color: "from-accent to-accent",
    placeholder: "Какие задания выполняются сейчас?...",
  },
] as const;

export function CharacterHistoryView() {
  const [history, setHistory] = useState<CharacterHistory | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/character-history")
      .then((r) => r.json())
      .then((data) => {
        setHistory(data);
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
  }, []);

  const updateField = useCallback(
    (key: keyof CharacterHistory, value: string) => {
      setHistory((prev) => {
        if (!prev) return prev;
        return { ...prev, [key]: value };
      });
    },
    []
  );

  const handleSave = useCallback(async () => {
    if (!history) return;
    setSaving(true);
    const id = toast.loading("Сохраняем...");

    try {
      const res = await fetch("/api/character-history", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          biography: history.biography,
          past: history.past,
          plans: history.plans,
          quests: history.quests,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка сохранения");
      }

      const updated = await res.json();
      setHistory(updated);
      toast.success("Сохранено", { id });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка сохранения", { id });
    } finally {
      setSaving(false);
    }
  }, [history]);

  if (!loaded) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-8">
              <div className="h-6 bg-muted rounded animate-pulse mb-4" />
              <div className="h-32 bg-muted rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!history) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          Не удалось загрузить данные истории
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {SECTIONS.map((section) => {
        const Icon = section.icon;
        const value = history[section.key as keyof CharacterHistory] as string;
        return (
          <Card
            key={section.key}
            className="ring-1 ring-border overflow-hidden"
          >
            <CardHeader>
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${section.color} shadow-sm`}
                >
                  <Icon className="h-4.5 w-4.5 text-white" />
                </div>
                <CardTitle className="text-lg">{section.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={value}
                onChange={(e) =>
                  updateField(
                    section.key as keyof CharacterHistory,
                    e.target.value
                  )
                }
                placeholder={section.placeholder}
                className="min-h-[120px] resize-y text-base leading-relaxed"
              />
            </CardContent>
          </Card>
        );
      })}

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="max-sm:w-full"
        >
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Сохранение..." : "Сохранить"}
        </Button>
      </div>
    </div>
  );
}
