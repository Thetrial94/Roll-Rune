"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Search, ChevronDown, Sparkles } from "lucide-react";

import { Input } from "@/components/ui/input";
import { FeatDetails } from "@/components/feat-details";
import {
  allFeats,
  getFeatsByIds,
  featTypeLabels,
  type Feat,
  type FeatType,
} from "@/lib/feats-data";
import { featNumericEffects } from "@/lib/feat-summary";
import { featKeysFor } from "@/lib/ancestries";
import { heritageToRaceName } from "@/lib/feats-data";
import type { Pf2eCharacter } from "@/lib/models";

const TYPE_FILTERS: { key: FeatType | "all"; label: string }[] = [
  { key: "all", label: "Все" },
  { key: "class", label: "Классовые" },
  { key: "race", label: "Расовые" },
  { key: "general", label: "Общие" },
  { key: "skill", label: "Навыков" },
];

/**
 * Правка списка черт персонажа: удаление взятых и добавление новых.
 *
 * Мастер повышения выдаёт черты по правилам, а здесь список правится руками —
 * это нужно, когда мастер игры выдал черту вне обычного порядка или когда в
 * прошлом выбрали не то. Поэтому ограничений по уровню и классу тут нет, но
 * подсказка о несоответствии показывается: молча выдать воину черту волшебника
 * можно, не заметив этого — нельзя.
 */
export function FeatEditor({
  character,
  onAdd,
  onRemove,
}: {
  character: Pf2eCharacter;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FeatType | "all">("all");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const owned = getFeatsByIds(character.feats ?? []);
  const ownedIds = useMemo(
    () => new Set(character.feats ?? []),
    [character.feats],
  );

  const className = (character.characterClass ?? "").toLowerCase();
  // У черты народ записан ключом набора во множественном числе («люди»), а в
  // персонаже он лежит в единственном («Человек»). Сравнивать их напрямую
  // нельзя: не совпадало никогда, поэтому свои расовые черты не поднимались
  // наверх, а главное — каждая из них получала ложную пометку «не по правилам».
  // Наследие открывает второй набор, он тоже считается своим.
  const raceKeys = useMemo(
    () => new Set(featKeysFor(character, heritageToRaceName)),
    [character],
  );

  const candidates = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allFeats
      .filter((f) => !ownedIds.has(f.id))
      .filter((f) => typeFilter === "all" || f.type === typeFilter)
      .filter(
        (f) =>
          query.length === 0 ||
          f.name.toLowerCase().includes(query) ||
          (f.englishName ?? "").toLowerCase().includes(query),
      )
      .sort((a, b) => {
        // Подходящие персонажу — выше: своя раса и свой класс, затем по уровню.
        const fit = (f: Feat) =>
          (f.className && f.className.toLowerCase() === className) ||
          (f.raceName && raceKeys.has(f.raceName.toLowerCase()))
            ? 0
            : 1;
        const byFit = fit(a) - fit(b);
        if (byFit !== 0) return byFit;
        if (a.level !== b.level) return a.level - b.level;
        return a.name.localeCompare(b.name, "ru");
      })
      .slice(0, 60);
  }, [search, typeFilter, ownedIds, className, raceKeys]);

  /** Почему черта персонажу не подходит — или null, если подходит. */
  function mismatch(feat: Feat): string | null {
    if (feat.level > character.level) {
      return `черта ${feat.level} уровня, персонаж ${character.level}`;
    }
    if (feat.className && feat.className.toLowerCase() !== className) {
      return `черта класса «${feat.className}»`;
    }
    if (feat.raceName && !raceKeys.has(feat.raceName.toLowerCase())) {
      return `черта народа «${feat.raceName}»`;
    }
    return null;
  }

  return (
    <div className="space-y-3">
      {owned.length === 0 ? (
        <p className="t-caption text-muted-foreground">
          Черт пока нет. Обычно их выдаёт мастер повышения уровня.
        </p>
      ) : (
        <div className="space-y-1">
          {owned.map((feat) => {
            const numbers = featNumericEffects(feat, character);
            const open = openId === feat.id;
            return (
              <div
                key={feat.id}
                className="rounded border bg-card/50 transition-colors hover:border-accent"
              >
                <div className="flex items-center gap-1.5 p-1.5 t-caption">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : feat.id)}
                    className="press flex min-w-0 flex-1 items-center gap-1.5 text-left max-sm:min-h-[32px]"
                    aria-expanded={open}
                  >
                    <Sparkles className="h-3 w-3 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1 truncate">{feat.name}</span>
                    {numbers.length > 0 && (
                      <span
                        className="shrink-0 rounded bg-accent/15 px-1 t-caption font-medium text-accent"
                        title="Меняет числа на листе"
                      >
                        {numbers.length}
                      </span>
                    )}
                    <span className="shrink-0 t-caption text-muted-foreground">
                      {featTypeLabels[feat.type]} · ур. {feat.level}
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 shrink-0 text-muted-foreground transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRemove(feat.id);
                      if (open) setOpenId(null);
                    }}
                    aria-label={`Удалить черту «${feat.name}»`}
                    className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive max-sm:min-h-[32px] max-sm:min-w-[32px] max-sm:justify-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {open && (
                  <div className="border-t border-border/60 px-2 pb-2 pt-1.5">
                    <FeatDetails feat={feat} character={character} compact />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!adding ? (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-input px-3 py-1.5 t-caption text-muted-foreground transition-colors hover:border-accent hover:text-accent max-sm:min-h-[44px]"
        >
          <Plus className="h-3.5 w-3.5" />
          Добавить черту
        </button>
      ) : (
        <div className="space-y-2 rounded-lg border border-input p-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск черты по названию..."
              className="h-8 pl-8 t-caption"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTypeFilter(t.key)}
                className={`rounded-full px-2 py-0.5 t-caption transition-colors ${
                  typeFilter === t.key
                    ? "bg-accent text-white"
                    : "border border-input text-muted-foreground hover:border-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="max-h-72 space-y-1 overflow-y-auto">
            {candidates.length === 0 ? (
              <p className="p-2 t-caption text-muted-foreground">
                Ничего не найдено
              </p>
            ) : (
              candidates.map((feat) => {
                const why = mismatch(feat);
                return (
                  <div
                    key={feat.id}
                    className="rounded border border-input bg-card/50 p-1.5 t-caption"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate">
                        {feat.name}
                        {feat.englishName && (
                          <span className="ml-1 t-caption text-muted-foreground">
                            ({feat.englishName})
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 t-caption text-muted-foreground">
                        {featTypeLabels[feat.type]} · ур. {feat.level}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdd(feat.id)}
                        aria-label={`Добавить черту «${feat.name}»`}
                        className="shrink-0 rounded p-1 text-accent transition-colors hover:bg-accent/10"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {why && (
                      <p className="mt-0.5 t-caption text-accent">
                        Не по правилам для этого персонажа: {why}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setSearch("");
            }}
            className="t-caption text-muted-foreground underline-offset-2 hover:underline"
          >
            Свернуть
          </button>
        </div>
      )}
    </div>
  );
}
