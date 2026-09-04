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
    <div className="screen-pad mx-auto w-full">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="space-y-1">
          <h1 className="flex items-center gap-2 t-screen-title max-sm:sr-only">
            <BookOpen className="h-6 w-6 text-primary" />
            Ширма мастера
          </h1>
          <p className="t-body text-muted-foreground">
            Выжимка того, что обычно ищут посреди игры: сложности, степени
            успеха, действия и состояния.
          </p>
        </header>

        {/* Ширму открывают посреди игры и ищут в ней глазами, поэтому таблицы
            стоят рядом, а не одна под другой: на планшете вся справка по
            сложностям умещается на первом экране. */}
        <section className="grid items-start gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-card p-5">
            <h2 className="mb-3 font-semibold">Сложности по уровню</h2>
            {/* Раньше здесь была таблица со своей полосой прокрутки внутри
                страницы: чтобы увидеть двадцатый уровень, приходилось
                прокручивать окно до карточки, а потом карточку внутри. Теперь
                это плитки — все двадцать два уровня видны сразу. */}
            <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 xl:grid-cols-5">
              {rows.map((row) => (
                <li
                  key={row.level}
                  className="flex items-baseline justify-between gap-1 rounded-lg bg-muted/40 px-2 py-1.5"
                >
                  <span className="t-caption text-muted-foreground">
                    {row.level}
                  </span>
                  <span className="t-body font-semibold">{row.dc}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 t-caption text-muted-foreground">
              Слева уровень, справа сложность.
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-5">
              <h2 className="mb-3 font-semibold">Простые сложности</h2>
              <ul className="space-y-1 t-body">
                {SIMPLE_DCS.map((row) => (
                  <li
                    key={row.rank}
                    className="grid grid-cols-[1fr_auto] items-baseline gap-3 border-b border-border/40 pb-1 last:border-0"
                  >
                    <span className="text-muted-foreground">{row.rank}</span>
                    <span className="font-semibold tabular-nums">{row.dc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border bg-card p-5">
              <h2 className="mb-3 font-semibold">Поправки к сложности</h2>
              <ul className="space-y-1 t-body">
                {DC_ADJUSTMENTS.map((row) => (
                  <li
                    key={row.label}
                    className="grid grid-cols-[1fr_auto] items-baseline gap-3 border-b border-border/40 pb-1 last:border-0"
                  >
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="font-semibold tabular-nums">
                      {row.value > 0 ? `+${row.value}` : row.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
            <p className="t-body text-muted-foreground">
              Ничего не нашлось.
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {conditions.map((entry) => (
                <li key={entry.name} className="rounded-lg bg-muted/40 p-3">
                  <div className="t-body font-semibold">{entry.name}</div>
                  <p className="mt-0.5 t-body text-muted-foreground">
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
            <div className="t-body font-medium">{entry.name}</div>
            <p className="mt-0.5 t-body text-muted-foreground">{entry.text}</p>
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
