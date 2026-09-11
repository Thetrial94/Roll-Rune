"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Coins,
  ScrollText,
  Search,
  SearchX,
  Sparkles,
  Skull,
  Star,
  User,
  X,
} from "lucide-react";

/**
 * Сквозной поиск по контенту: заклинания, ритуалы, предметы, черты, бестиарий.
 *
 * Фильтры — чипы в одну прокручиваемую строку, а не выпадающие списки:
 * на телефоне список внутри списка не работает. Счётчики на вкладках
 * пересчитываются от текущего запроса и фильтров, поэтому видно, где
 * искать дальше, не переключаясь.
 *
 * Пустое состояние — не пустота: недавние запросы и подсказки по контексту.
 */

export type SearchKind = "spell" | "ritual" | "item" | "feat" | "foe";

export interface SearchEntry {
  id: string;
  kind: SearchKind;
  name: string;
  meta: string;
  /** Доступно персонажу: свой класс, нужное владение и т.п. */
  mine: boolean;
  /** Цена в зм, 0 для нетоварных записей. */
  cost: number;
  tag?: string;
  href?: string;
}

export interface SearchViewProps {
  entries: SearchEntry[];
  /** Кошель персонажа — для фильтра «по карману». */
  purse?: number;
  recent?: string[];
}

/**
 * Цвет вида записи — из палитры, а не числом на месте. Пять видов стояли
 * литералами, и в тёмной теме фиалка с мохом давали на фоне 2.4: их просто не
 * было видно. Теперь цвет объявлен в `globals.css` и меняется вместе с темой,
 * а подложка получается из него же подмешиванием прозрачного.
 */
function kindTint(kind: SearchKind): [string, string] {
  return [
    `color-mix(in srgb, var(--kind-${kind}) 13%, transparent)`,
    `var(--kind-${kind})`,
  ];
}

const KIND_META: Record<
  SearchKind,
  { title: string; icon: typeof Sparkles; tint: [string, string] }
> = {
  spell: { title: "Заклинания", icon: Sparkles, tint: kindTint("spell") },
  ritual: { title: "Ритуалы", icon: ScrollText, tint: kindTint("ritual") },
  item: { title: "Предметы", icon: Coins, tint: kindTint("item") },
  feat: { title: "Черты", icon: Star, tint: kindTint("feat") },
  foe: { title: "Монстры", icon: Skull, tint: kindTint("foe") },
};

/**
 * Порядок разделов — один на всё: вкладки, счётчики и группы результатов.
 *
 * Раньше он был выписан трижды, и добавленные ритуалы попали во вкладки, но
 * не в группировку: счётчик показывал единицу, а список выходил пустым.
 * Теперь новый вид контента достаточно добавить в KIND_META.
 */
const KIND_ORDER = Object.keys(KIND_META) as SearchKind[];

const TABS: Array<{ key: SearchKind | "all"; label: string }> = [
  { key: "all", label: "Всё" },
  ...KIND_ORDER.map((kind) => ({ key: kind, label: KIND_META[kind].title })),
];

function plural(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "результат";
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return "результата";
  return "результатов";
}

export function SearchView({
  entries,
  purse = 0,
  recent = [],
}: SearchViewProps) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<SearchKind | "all">("all");
  const [onlyMine, setOnlyMine] = useState(true);
  const [onlyAffordable, setOnlyAffordable] = useState(false);

  const pool = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (!q || `${e.name} ${e.meta}`.toLowerCase().includes(q)) &&
        (!onlyMine || e.mine) &&
        (!onlyAffordable || e.cost <= purse)
    );
  }, [entries, query, onlyMine, onlyAffordable, purse]);

  const shown = tab === "all" ? pool : pool.filter((e) => e.kind === tab);
  const searching = query.trim().length > 0 || tab !== "all";
  const filtersOn = onlyMine || onlyAffordable;

  const grouped = KIND_ORDER
    .map((kind) => ({ kind, rows: shown.filter((e) => e.kind === kind) }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="min-h-screen">
      {/* Поле */}
      <header className="flex items-center gap-2.5 px-4 pb-3 pt-1">
        <div className="flex h-[50px] flex-1 items-center gap-2.5 rounded-full border-2 border-primary bg-card px-4">
          <Search className="h-[19px] w-[19px] shrink-0 text-primary" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Заклинание, ритуал, предмет, черта, монстр"
            className="min-w-0 flex-1 bg-transparent t-body outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Очистить"
              className="press flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted"
            >
              <X className="h-[15px] w-[15px] text-muted-foreground" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Типы со счётчиками */}
      <div
        className="flex gap-2 overflow-x-auto px-4 pb-3"
        style={{ scrollbarWidth: "none" }}
      >
        {TABS.map((t) => {
          const count =
            t.key === "all"
              ? pool.length
              : pool.filter((e) => e.kind === t.key).length;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`press flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 t-caption font-semibold ${
                active
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {t.label}
              <span className="opacity-65">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Фильтры */}
      <div
        className="flex gap-2 overflow-x-auto px-4 pb-3.5"
        style={{ scrollbarWidth: "none" }}
      >
        {(
          [
            ["Доступно мне", onlyMine, () => setOnlyMine((v) => !v), User],
            [
              "По карману",
              onlyAffordable,
              () => setOnlyAffordable((v) => !v),
              Coins,
            ],
          ] as const
        ).map(([label, on, toggle, Icon]) => (
          <button
            key={label}
            type="button"
            onClick={toggle}
            aria-pressed={on}
            className={`press flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 t-caption font-semibold ${
              on
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Результаты */}
      {searching && shown.length > 0 ? (
        <div className="flex flex-col gap-2.5 px-4 pb-4">
          <div className="flex items-center gap-2.5 px-0.5">
            <span className="flex-1 t-caption text-muted-foreground">
              {shown.length} {plural(shown.length)}
            </span>
            {filtersOn ? (
              <button
                type="button"
                onClick={() => {
                  setOnlyMine(false);
                  setOnlyAffordable(false);
                }}
                className="press t-caption font-semibold text-primary"
              >
                Сбросить
              </button>
            ) : null}
          </div>

          {grouped.map((group) => {
            const meta = KIND_META[group.kind];
            const Icon = meta.icon;
            return (
              <section key={group.kind}>
                <h2 className="t-rubric mb-2 px-0.5 text-muted-foreground">
                  {meta.title}{" "}
                  <span className="opacity-60">{group.rows.length}</span>
                </h2>
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  {group.rows.map((row, i) => (
                    <Link
                      key={row.id}
                      href={row.href ?? "#"}
                      className="tap-target flex items-center gap-3 px-4 py-3.5"
                      style={{
                        borderTop:
                          i === 0 ? "0" : "1px solid var(--border-light)",
                      }}
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
                        style={{
                          background: meta.tint[0],
                          color: meta.tint[1],
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate t-card-title">
                          {row.name}
                        </span>
                        <span className="mt-0.5 block truncate t-caption text-muted-foreground">
                          {row.meta}
                        </span>
                      </span>
                      {row.tag ? (
                        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 t-caption font-semibold text-muted-foreground">
                          {row.tag}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : null}

      {/* Ничего не нашлось */}
      {searching && shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-4 pb-6 pt-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <SearchX className="h-7 w-7 text-muted-foreground" />
          </span>
          <p className="t-card-title text-[17px]">Ничего не нашлось</p>
          <p className="max-w-[250px] text-center t-body text-pretty text-muted-foreground">
            По запросу «{query}» с текущими фильтрами нет совпадений.
          </p>
          <button
            type="button"
            onClick={() => {
              setOnlyMine(false);
              setOnlyAffordable(false);
            }}
            className="tap-target flex items-center rounded-full bg-primary px-5 t-body font-semibold text-primary-foreground"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : null}

      {/* Пустое состояние */}
      {!searching ? (
        <div className="flex flex-col gap-4 px-4 pb-4">
          {recent.length > 0 ? (
            <section>
              <h2 className="t-rubric mb-2.5 px-0.5 text-muted-foreground">
                Недавнее
              </h2>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setQuery(r)}
                    className="tap-target flex items-center rounded-full border border-border bg-card px-4 t-body"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <h2 className="t-rubric mb-2.5 px-0.5 text-muted-foreground">
              Разделы контента
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {KIND_ORDER.map((kind) => {
                const meta = KIND_META[kind];
                const Icon = meta.icon;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setTab(kind)}
                    className="press flex items-center gap-2.5 rounded-[18px] border border-border bg-card p-3.5"
                  >
                    <Icon
                      className="h-[19px] w-[19px]"
                      style={{ color: meta.tint[1] }}
                    />
                    <span className="t-body font-semibold">{meta.title}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
