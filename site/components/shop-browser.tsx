"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  X,
  ArrowRight,
  Swords,
  Shield,
  Wand2,
  FlaskConical,
  Package,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Shirt,
  Gem,
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  shopData,
  shopCategoryLabels,
  characterClassLabels,
  type ShopItem,
  type ShopCategory,
  type CharacterClass,
} from "@/lib/data";
import { AddToInventoryButton } from "@/components/add-to-inventory-button";
import { getRuneSlotsForCategory } from "@/lib/data";
import { formatBulk } from "@/lib/bulk";
import { parsePriceToGold } from "@/lib/search-index";
import { useActiveCharacter } from "@/components/character-provider";

const shopCategoryIcons: Record<ShopCategory, typeof Swords> = {
  weapon: Swords,
  armor: Shield,
  "magic-item": Wand2,
  potion: FlaskConical,
  consumable: Package,
  clothing: Shirt,
  artifact: Gem,
};

const categoryTabColors: Record<ShopCategory, string> = {
  weapon: "data-[active=true]:bg-destructive data-[active=true]:text-white",
  armor: "data-[active=true]:bg-chart-3 data-[active=true]:text-white",
  "magic-item": "data-[active=true]:bg-chart-4 data-[active=true]:text-white",
  potion: "data-[active=true]:bg-primary data-[active=true]:text-white",
  consumable: "data-[active=true]:bg-accent data-[active=true]:text-white",
  clothing: "data-[active=true]:bg-chart-1 data-[active=true]:text-white",
  artifact: "data-[active=true]:bg-chart-5 data-[active=true]:text-white",
};

const categoryBgColors: Record<ShopCategory, string> = {
  weapon: "bg-destructive/10 text-destructive",
  armor: "bg-chart-3/10 text-primary",
  "magic-item": "bg-chart-4/10 text-chart-4",
  potion: "bg-primary/10 text-primary",
  consumable: "bg-accent/10 text-accent",
  clothing: "bg-chart-1/10 text-chart-1",
  artifact: "bg-chart-5/10 text-chart-5",
};

const allCategories: ShopCategory[] = [
  "weapon",
  "armor",
  "magic-item",
  "potion",
  "consumable",
  "clothing",
  "artifact",
];

const allClasses: CharacterClass[] = [
  "fighter",
  "ranger",
  "wizard",
  "cleric",
  "rogue",
  "barbarian",
  "champion",
  "druid",
  "bard",
  "sorcerer",
  "monk",
  "inventor",
];

type SortKey = "name" | "price" | "bulk";

/**
 * Цена для сортировки — в золоте, общим разбором.
 *
 * Свой разбор знал только про золото и серебро, а медных цен в наборе не было
 * вовсе: всё походное снаряжение стоило не в той монете. После сверки с книгой
 * медь появилась, и факел за медяк вставал бы в списке рядом с мечом за золотой.
 */
function parseSortPrice(item: ShopItem): number {
  return parsePriceToGold(item.price);
}



function sortItems(
  items: ShopItem[],
  key: SortKey,
  dir: "asc" | "desc"
): ShopItem[] {
  const sorted = [...items];
  sorted.sort((a, b) => {
    let cmp = 0;
    if (key === "name") {
      cmp = a.name.localeCompare(b.name, "ru");
    } else if (key === "price") {
      cmp = parseSortPrice(a) - parseSortPrice(b);
    } else if (key === "bulk") {
      cmp = a.bulkTenths - b.bulkTenths;
    }
    return dir === "asc" ? cmp : -cmp;
  });
  return sorted;
}

const sortOptions: { key: SortKey; label: string }[] = [
  { key: "name", label: "Названию" },
  { key: "price", label: "Цене" },
  { key: "bulk", label: "Груз" },
];

export default function ShopBrowser() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<ShopCategory | null>(
    null
  );
  const [activeClass, setActiveClass] = useState<CharacterClass | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>("name");
  // Фильтр по уровню предмета. Уровень лежит отдельным полем, поэтому магазин
  // может показать только то, что персонажу по силам, — раньше уровень был
  // словами в описании и отфильтровать по нему было нечем.
  const [byLevel, setByLevel] = useState(false);
  const { activeCharacter } = useActiveCharacter();
  const characterLevel = activeCharacter?.level ?? 0;
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const filtered = useMemo(() => {
    let result = shopData;
    if (activeCategory) {
      result = result.filter((e) => e.category === activeCategory);
    }
    if (activeClass) {
      result = result.filter((e) => e.compatibleClasses.includes(activeClass));
    }
    if (byLevel) {
      result = result.filter((e) => e.level <= characterLevel);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.shortDescription.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q)
      );
    }
    return sortItems(result, sortBy, sortDir);
  }, [activeCategory, activeClass, search, sortBy, sortDir, byLevel, characterLevel]);

  const totalCount = shopData.length;
  const filteredCount = filtered.length;

  /**
   * На телефоне три ряда фильтров занимали весь первый экран: пока не
   * прокрутишь, ни одного предмета не видно. Поэтому на узком экране они
   * свёрнуты за кнопку со счётчиком, а с планшета видны всегда.
   */
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount =
    (activeCategory ? 1 : 0) + (activeClass ? 1 : 0) + (byLevel ? 1 : 0);

  function resetFilters() {
    setActiveCategory(null);
    setActiveClass(null);
    setByLevel(false);
  }

  function toggleSort(key: SortKey) {
    if (sortBy === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("asc");
    }
  }

  return (
    <div>
      <div className="mb-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Поиск предметов..."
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

        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className="tap-target inline-flex items-center gap-1.5 rounded-full border border-border px-3 t-caption font-medium text-foreground"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Фильтры
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-accent px-1.5 py-0.5 t-caption text-white">
                {activeFilterCount}
              </span>
            ) : null}
            {filtersOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="tap-target t-caption text-muted-foreground underline underline-offset-2"
            >
              Сбросить
            </button>
          ) : null}
        </div>

        <div
          className={`${filtersOpen ? "space-y-4" : "max-sm:hidden space-y-4"}`}
        >
        <div className="flex flex-wrap items-center gap-2">
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Категория:
          </span>
          <button
            data-active={activeCategory === null}
            onClick={() => setActiveCategory(null)}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все
          </button>
          {allCategories.map((cat) => {
            const Icon = shopCategoryIcons[cat];
            return (
              <button
                key={cat}
                data-active={activeCategory === cat}
                onClick={() =>
                  setActiveCategory(activeCategory === cat ? null : cat)
                }
                className={`rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] inline-flex items-center gap-1 ${categoryTabColors[cat]}`}
              >
                <Icon className="h-3.5 w-3.5" />
                {shopCategoryLabels[cat]}
              </button>
            );
          })}
          {activeCharacter && (
            <button
              type="button"
              onClick={() => setByLevel((v) => !v)}
              data-active={byLevel}
              title={`Показывать только предметы до ${characterLevel} уровня включительно`}
              className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border max-sm:min-h-[44px] inline-flex items-center gap-1 data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground"
            >
              По уровню ({characterLevel})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Класс:
          </span>
          <button
            data-active={activeClass === null}
            onClick={() => setActiveClass(null)}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все
          </button>
          {allClasses.map((cls) => (
            <button
              key={cls}
              data-active={activeClass === cls}
              onClick={() => setActiveClass(activeClass === cls ? null : cls)}
              className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] data-[active=true]:bg-accent data-[active=true]:text-white"
            >
              {characterClassLabels[cls]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Сортировка:
          </span>
          {sortOptions.map((opt) => {
            const active = sortBy === opt.key;
            return (
              <button
                key={opt.key}
                onClick={() => toggleSort(opt.key)}
                data-active={active}
                className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border max-sm:min-h-[44px] inline-flex items-center gap-1 data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground"
              >
                {opt.label}
                {active && sortDir === "asc" ? (
                  <ArrowUp className="h-3 w-3" />
                ) : active && sortDir === "desc" ? (
                  <ArrowDown className="h-3 w-3" />
                ) : (
                  <ArrowUpDown className="h-3 w-3 opacity-50" />
                )}
              </button>
            );
          })}
        </div>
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
            Попробуйте изменить фильтры или поисковый запрос
          </p>
          {(search || activeCategory || activeClass) && (
            <button
              onClick={() => {
                setSearch("");
                setActiveCategory(null);
                setActiveClass(null);
              }}
              className="mt-4 t-body text-accent hover:text-accent underline underline-offset-2"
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
            {filtered.map((item, index) => {
              const Icon = shopCategoryIcons[item.category];
              const runeSlots = getRuneSlotsForCategory(item.category);
              return (
                <Link
                  key={item.slug}
                  href={`/shop/${item.slug}`}
                  className="group block animate-in fade-in slide-in-from-bottom-4 duration-500"
                  style={{ animationDelay: `${(index % 12) * 60}ms` }}
                >
                  {/* Колонка с растущим описанием и прижатым низом: цена и
                      кнопка стоят на одной линии во всём ряду. */}
                  <Card className="card-hover flex h-full flex-col ring-1 ring-border bg-card/95 backdrop-blur-sm overflow-hidden">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={`t-caption ${categoryBgColors[item.category]}`}
                            >
                              <Icon className="h-3 w-3 mr-1" />
                              {shopCategoryLabels[item.category]}
                            </Badge>
                          </div>
                          <CardTitle className="text-base font-semibold text-foreground leading-tight">
                            {item.name}
                          </CardTitle>
                        </div>
                        <ArrowRight className="mt-3 h-4 w-4 shrink-0 text-muted-foreground opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col">
                      <p className="t-caption text-muted-foreground line-clamp-2 mb-3">
                        {item.shortDescription}
                      </p>
                      {/* Выбор рун переехал в карточку предмета: в списке он
                          растягивал соседние карточки на три ряда чипов и
                          заслонял то, ради чего в список приходят — что это за
                          предмет и сколько стоит. Здесь остаётся пометка. */}
                      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 t-caption text-muted-foreground mb-3">
                        <span className="font-semibold text-accent">
                          {item.price}
                        </span>
                        <span>Груз {formatBulk(item.bulkTenths)}</span>
                        {item.level > 0 && <span>Ур. {item.level}</span>}
                        {runeSlots.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <Sparkles className="h-3 w-3" />
                            руны
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {item.compatibleClasses.slice(0, 2).map((cls) => (
                            <span
                              key={cls}
                              className="t-caption px-1.5 py-0.5 rounded bg-accent/10 text-accent"
                            >
                              {characterClassLabels[cls]}
                            </span>
                          ))}
                          {item.compatibleClasses.length > 2 && (
                            <span className="t-caption text-muted-foreground">
                              +{item.compatibleClasses.length - 2}
                            </span>
                          )}
                        </div>
                        <AddToInventoryButton item={item} />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
