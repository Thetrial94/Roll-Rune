"use client";

import { useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  ACTION_RULES,
  CONDITIONS,
  COVER_RULES,
  DC_ADJUSTMENTS,
  DEGREES_OF_SUCCESS,
  SIMPLE_DCS,
  levelDcTable,
  type ReferenceEntry,
} from "@/lib/gm-reference";

function matches(entry: ReferenceEntry, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    entry.name.toLowerCase().includes(q) || entry.text.toLowerCase().includes(q)
  );
}

/** Ширма мастера: справка, за которой чаще всего лезут в книгу. */
export function GmReference() {
  const [query, setQuery] = useState("");
  const conditions = CONDITIONS.filter((c) => matches(c, query));
  const rows = levelDcTable();

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <BookOpen className="h-6 w-6 text-primary" />
            Ширма мастера
          </h1>
          <p className="text-sm text-muted-foreground">
            Выжимка того, что обычно ищут посреди игры: сложности, степени
            успеха, действия и состояния.
          </p>
        </header>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-card p-5">
            <h2 className="mb-3 font-semibold">Сложности по уровню</h2>
            <div className="max-h-[320px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="pb-1 font-medium">Уровень</th>
                    <th className="pb-1 font-medium">КС</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.level} className="border-t border-border/50">
                      <td className="py-1">{row.level}</td>
                      <td className="py-1 font-medium">{row.dc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-5">
              <h2 className="mb-3 font-semibold">Простые сложности</h2>
              <ul className="space-y-1 text-sm">
                {SIMPLE_DCS.map((row) => (
                  <li key={row.rank} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">{row.rank}</span>
                    <span className="font-medium">{row.dc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border bg-card p-5">
              <h2 className="mb-3 font-semibold">Поправки к сложности</h2>
              <ul className="space-y-1 text-sm">
                {DC_ADJUSTMENTS.map((row) => (
                  <li key={row.label} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="font-medium">
                      {row.value > 0 ? `+${row.value}` : row.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <RuleCard title="Степени успеха" entries={DEGREES_OF_SUCCESS} />
          <RuleCard title="Ход и действия" entries={ACTION_RULES} />
          <RuleCard title="Укрытие и падение" entries={COVER_RULES} />
        </section>

        <section className="rounded-xl border bg-card p-5">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">Состояния</h2>
            <div className="relative ml-auto w-full max-w-xs">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-9 pl-8"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по состояниям"
                aria-label="Поиск по состояниям"
              />
            </div>
          </div>

          {conditions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ничего не нашлось.
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {conditions.map((entry) => (
                <li key={entry.name} className="rounded-lg bg-muted/40 p-3">
                  <div className="text-sm font-semibold">{entry.name}</div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {entry.text}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function RuleCard({
  title,
  entries,
}: {
  title: string;
  entries: ReferenceEntry[];
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <ul className="space-y-2.5">
        {entries.map((entry) => (
          <li key={entry.name}>
            <div className="text-sm font-medium">{entry.name}</div>
            <p className="mt-0.5 text-sm text-muted-foreground">{entry.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Компактная шпаргалка по состояниям — для панели в трекере. */
export function ConditionsCheatSheet() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-3 mt-2 rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
      >
        <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 t-caption font-semibold">
          Ширма: состояния
        </span>
        <span className="t-caption text-muted-foreground">
          {open ? "скрыть" : "показать"}
        </span>
      </button>

      {open ? (
        <ul className="max-h-64 space-y-1.5 overflow-y-auto border-t border-border px-3 py-3">
          {CONDITIONS.map((entry) => (
            <li key={entry.name}>
              <span className="t-body font-semibold">{entry.name}</span>
              <span className="t-caption text-muted-foreground">
                {" "}
                — {entry.text}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
