"use client";

import { useState, useMemo } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import WorldEntryCard from "@/components/world-entry-card";
import {
  getAllEntries,
  sortEntriesAlphabetically,
  type WorldCategory,
} from "@/lib/data";
import { useFavorites } from "@/lib/use-favorites";

const categoryLabels: Record<WorldCategory, string> = {
  races: "Расы",
  classes: "Классы",
  bestiary: "Бестиарий",
  deities: "Боги",
  locations: "Локации",
};

const categoryTabColors: Record<WorldCategory, string> = {
  races: "data-[active=true]:bg-primary data-[active=true]:text-white",
  classes: "data-[active=true]:bg-accent data-[active=true]:text-white",
  bestiary: "data-[active=true]:bg-accent data-[active=true]:text-white",
  deities: "data-[active=true]:bg-primary data-[active=true]:text-white",
  locations: "data-[active=true]:bg-accent data-[active=true]:text-white",
};

const allCategories: WorldCategory[] = [
  "races",
  "classes",
  "bestiary",
  "deities",
  "locations",
];

export default function WorldBrowser() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<WorldCategory | null>(
    null,
  );
  const { isFavorite } = useFavorites();

  const allEntries = useMemo(() => getAllEntries(), []);

  const filtered = useMemo(() => {
    let result = allEntries;
    if (activeCategory) {
      result = result.filter((e) => e.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.shortDescription.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q),
      );
    }

    result = sortEntriesAlphabetically(result);

    result.sort((a, b) => {
      const aFav = isFavorite(`${a.category}/${a.slug}`) ? 0 : 1;
      const bFav = isFavorite(`${b.category}/${b.slug}`) ? 0 : 1;
      return aFav - bFav;
    });

    return result;
  }, [allEntries, activeCategory, search, isFavorite]);

  const totalCount = allEntries.length;
  const filteredCount = filtered.length;

  return (
    <div>
      <div className="mb-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Поиск по всем записям мира..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 pl-9 pr-9 bg-background/80 max-sm:min-h-[44px]"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground mr-1 shrink-0" />
          <button
            data-active={activeCategory === null}
            onClick={() => setActiveCategory(null)}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium press transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все ({totalCount})
          </button>
          {allCategories.map((cat) => (
            <button
              key={cat}
              data-active={activeCategory === cat}
              onClick={() =>
                setActiveCategory(activeCategory === cat ? null : cat)
              }
              className={`rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] ${categoryTabColors[cat]}`}
            >
              {categoryLabels[cat]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Search className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="mt-4 text-base font-medium text-foreground">
            Ничего не найдено
          </p>
          <p className="mt-1 t-body text-muted-foreground">
            Попробуйте изменить поисковый запрос или сбросить фильтры
          </p>
          {(search || activeCategory) && (
            <button
              onClick={() => {
                setSearch("");
                setActiveCategory(null);
              }}
              className="mt-4 t-body text-accent hover:text-accent-hover underline underline-offset-2"
            >
              Сбросить все фильтры
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="mb-4 t-body text-muted-foreground">
            Найдено: {filteredCount} из {totalCount}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((entry, index) => (
              <WorldEntryCard
                key={`${entry.category}-${entry.slug}`}
                entry={entry}
                index={index}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
