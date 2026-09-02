"use client";

import { useState, useEffect } from "react";
import { CharacterChangeEntry } from "@/lib/models";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useActiveCharacter } from "@/components/character-provider";
import {
  History,
  ArrowRight,
  ArrowUp,
  Swords,
  Edit3,
  Clock,
} from "lucide-react";

const CHANGE_ICONS: Record<string, React.ReactNode> = {
  level: <ArrowUp className="h-4 w-4 text-primary" />,
  meleeAttacks: <Swords className="h-4 w-4 text-accent" />,
  rangedAttacks: <Swords className="h-4 w-4 text-accent" />,
};

function getChangeIcon(field: string): React.ReactNode {
  return CHANGE_ICONS[field] ?? <Edit3 className="h-4 w-4 text-chart-3" />;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ChangeEntryCard({ entry }: { entry: CharacterChangeEntry }) {
  return (
    <div className="group relative rounded-lg border border-accent bg-accent/10 p-4 transition-colors hover:border-accent/30">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-accent" />
          <h3 className="font-semibold text-foreground">{entry.summary}</h3>
        </div>
        <time className="flex shrink-0 items-center gap-1 t-caption text-muted-foreground">
          <Clock className="h-3 w-3" />
          {formatDate(entry.timestamp)}
        </time>
      </div>

      <div className="space-y-2">
        {entry.changes.map((change, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 rounded-md bg-white/50 p-2 t-body"
          >
            <div className="mt-0.5 shrink-0">{getChangeIcon(change.field)}</div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-medium text-foreground">{change.label}</div>
              <div className="flex flex-wrap items-center gap-2 t-caption">
                <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-destructive line-through">
                  {change.oldValue}
                </span>
                <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-primary">
                  {change.newValue}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CharacterChangeLog() {
  const [entries, setEntries] = useState<CharacterChangeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { activeCharacter } = useActiveCharacter();

  useEffect(() => {
    let cancelled = false;
    async function fetchLog() {
      setLoading(true);
      try {
        const params = activeCharacter
          ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
          : "";
        const res = await fetch(`/api/character/change-log${params}`);
        const data = await res.json();
        if (cancelled) return;
        setEntries(Array.isArray(data) ? data : []);
      } catch {
        if (cancelled) return;
        setEntries([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchLog();
    return () => {
      cancelled = true;
    };
  }, [activeCharacter]);

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <div className="mb-4 rounded-full bg-muted p-4">
          <History className="h-8 w-8" />
        </div>
        <p className="text-lg font-medium">История изменений пуста</p>
        <p className="mt-1 t-body">
          Изменения появятся после сохранения персонажа
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[600px] max-h-[calc(100vh-20rem)] pr-4">
      <div className="space-y-4">
        {entries.map((entry) => (
          <ChangeEntryCard key={entry.id} entry={entry} />
        ))}
      </div>
    </ScrollArea>
  );
}
