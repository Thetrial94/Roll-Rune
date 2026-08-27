/**
 * Руны как свойство предмета инвентаря.
 *
 * Раньше руны хранились в слоте экипировки: снял оружие — руны стёрлись, надел
 * другое — слот отдавал ему чужие бонусы. По правилам руна нанесена на сам
 * предмет, поэтому источник истины теперь `InventoryItem.runes`, а слот держит
 * лишь копию для расчёта боевых показателей.
 *
 * Здесь же живёт работа с названием: чтобы набор рун можно было менять сколько
 * угодно раз и название не обрастало хвостами, предмет помнит исходное имя в
 * `baseName`.
 */

import type { InventoryItem, ItemCategory } from "@/lib/models";
import {
  buildRuneName,
  getRuneSlotsForCategory,
  type ShopCategory,
} from "@/lib/data";

export type RuneSet = Record<string, string>;

/** Категория предмета инвентаря в терминах справочника рун. */
export function runeCategoryOf(category: ItemCategory): ShopCategory | null {
  if (category === "weapon") return "weapon";
  if (category === "armor") return "armor";
  return null;
}

/** На предмет этой категории руны наносить можно. */
export function canHaveRunes(item: InventoryItem): boolean {
  const category = runeCategoryOf(item.category);
  return category !== null && getRuneSlotsForCategory(category).length > 0;
}

/** Непустой набор рун предмета. */
export function runesOf(item: InventoryItem): RuneSet {
  return item.runes && Object.keys(item.runes).length > 0 ? item.runes : {};
}

export function hasRunes(item: InventoryItem): boolean {
  return Object.keys(runesOf(item)).length > 0;
}

/**
 * Исходное имя предмета без рунных приписок. Если предмет ещё не знает своего
 * базового имени, им становится текущее — так себя ведут предметы, купленные
 * до появления рун на предметах.
 */
export function baseNameOf(item: InventoryItem): string {
  const stored = item.baseName?.trim();
  return stored && stored.length > 0 ? stored : item.name;
}

/** Имя предмета под заданный набор рун. */
export function nameWithRunes(
  item: InventoryItem,
  runes: RuneSet | null,
): string {
  const category = runeCategoryOf(item.category);
  const base = baseNameOf(item);
  if (!category || !runes || Object.keys(runes).length === 0) return base;
  return buildRuneName(base, runes, category);
}

/** Что записать в предмет при смене набора рун. */
export function applyRunes(
  item: InventoryItem,
  runes: RuneSet | null,
): { name: string; baseName: string; runes: RuneSet } {
  const base = baseNameOf(item);
  return {
    baseName: base,
    runes: runes ?? {},
    name: nameWithRunes(item, runes),
  };
}

/**
 * Перенос всех рун с одного предмета на другой. По правилам руну можно снять и
 * нанести заново, поэтому переносим набор целиком, а на исходном предмете
 * ничего не остаётся. Категории должны совпадать: оружейную руну на броню
 * нанести нельзя.
 */
export function transferRunes(
  from: InventoryItem,
  to: InventoryItem,
): {
  from: ReturnType<typeof applyRunes>;
  to: ReturnType<typeof applyRunes>;
} | null {
  if (from.id === to.id) return null;
  if (!hasRunes(from)) return null;
  const fromCategory = runeCategoryOf(from.category);
  const toCategory = runeCategoryOf(to.category);
  if (!fromCategory || fromCategory !== toCategory) return null;

  return {
    from: applyRunes(from, null),
    to: applyRunes(to, runesOf(from)),
  };
}

/** Предметы, на которые можно перенести руны с этого. */
export function transferTargets(
  source: InventoryItem,
  items: InventoryItem[],
): InventoryItem[] {
  const category = runeCategoryOf(source.category);
  if (!category) return [];
  return items.filter(
    (i) => i.id !== source.id && runeCategoryOf(i.category) === category,
  );
}
