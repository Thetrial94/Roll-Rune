"use client";

import { useEffect, useState } from "react";
import { SearchView, type SearchEntry } from "@/components/search-view";
import { useActiveCharacter } from "@/components/character-provider";

/**
 * Экран поиска.
 *
 * Индекс собирается из уже существующих наборов данных: заклинания
 * (lib/spells-data.ts), черты (lib/feats-data-extended.ts), предметы и
 * бестиарий (lib/data.ts). Здесь они приводятся к общей форме SearchEntry —
 * одна карточка результата на все типы.
 *
 * Загрузка вынесена в /api/search: собирать весь каталог на клиенте
 * дорого, а сортировка по релевантности всё равно нужна на сервере.
 * До появления эндпоинта можно импортировать наборы напрямую — форма
 * SearchEntry от этого не меняется.
 */

export default function SearchPage() {
  const { activeCharacter } = useActiveCharacter();
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [purse, setPurse] = useState(0);

  useEffect(() => {
    const params = activeCharacter
      ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
      : "";

    fetch(`/api/search${params}`)
      .then((r) => r.json())
      .then((data) => {
        setEntries(data.entries ?? []);
        setPurse(data.purse ?? 0);
      })
      .catch(() => setEntries([]));
  }, [activeCharacter]);

  return (
    <SearchView
      entries={entries}
      purse={purse}
      recent={["лечение", "гоблин", "зелье"]}
    />
  );
}
