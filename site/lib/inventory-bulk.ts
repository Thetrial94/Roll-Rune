/**
 * Мост между инвентарём приложения (InventoryItem) и арифметикой Груза
 * (lib/bulk.ts).
 *
 * Исторически у предметов хранился вес в килограммах. Груз — это не масса, а
 * «громоздкость», но для уже заведённых предметов нужен разумный перевод.
 * В PF2e 1 Груз соответствует примерно 4,5 кг (10 фунтов), поэтому легаси-вес
 * пересчитывается по этому курсу, а всё, что легче половины Груза, но не
 * невесомо, считается лёгким (L).
 *
 * Как только у предмета появляется явное поле `bulkTenths`, легаси-вес больше
 * не используется.
 */

import type { InventoryItem } from "@/lib/models";
import {
  computeEncumbrance,
  formatBulk,
  itemBulkTenths,
  type BulkItem,
  type EncumbranceResult,
  type ItemState,
  type ContainerKind,
} from "@/lib/bulk";

/** Килограммов в одном Грузе (10 фунтов ≈ 4,5 кг). */
export const KG_PER_BULK = 4.5;

/** Перевод легаси-веса в десятые доли Груза. */
export function kgToBulkTenths(kg: number): number {
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  const tenths = Math.round((kg / KG_PER_BULK) * 10);
  // Всё, что хоть что-то весит, но не дотягивает до 1 L, считаем лёгким.
  return Math.max(1, tenths);
}

/** Груз предмета в десятых: явное поле, иначе перевод из килограммов. */
export function bulkTenthsOf(item: InventoryItem): number {
  if (typeof item.bulkTenths === "number" && Number.isFinite(item.bulkTenths)) {
    return Math.max(0, Math.round(item.bulkTenths));
  }
  return kgToBulkTenths(item.weight);
}

/** Монеты определяются либо явным флагом, либо по названию/иконке. */
export function isCoinItem(item: InventoryItem): boolean {
  if (typeof item.isCoins === "boolean") return item.isCoins;
  return (
    item.name.toLowerCase().includes("монет") ||
    (item.category === "other" && item.icon === "Coins")
  );
}

/** Состояние предмета: явное поле, иначе выводится из слота экипировки. */
export function itemStateOf(item: InventoryItem): ItemState {
  if (
    item.state === "WORN" ||
    item.state === "HELD" ||
    item.state === "STOWED"
  ) {
    return item.state;
  }
  if (!item.equipSlot) return "STOWED";
  if (item.equipSlot === "melee" || item.equipSlot === "ranged") {
    return "HELD";
  }
  return "WORN";
}

/** Преобразование предмета инвентаря в единицу расчёта Груза. */
export function toBulkItem(item: InventoryItem): BulkItem {
  const coins = isCoinItem(item);
  return {
    id: item.id,
    bulkTenths: coins ? 0 : bulkTenthsOf(item),
    quantity: Math.max(0, item.quantity),
    state: itemStateOf(item),
    containerId: item.containerId ?? null,
    isContainer: item.isContainer === true,
    containerKind: (item.containerKind ?? null) as ContainerKind,
    isCoins: coins,
    isArmor: item.category === "armor",
    perLight: item.perLight,
    invested: item.invested === true,
  };
}

export function toBulkItems(items: InventoryItem[]): BulkItem[] {
  return items.map(toBulkItem);
}

/** Нагрузка персонажа по всему инвентарю. */
export function inventoryEncumbrance(
  items: InventoryItem[],
  strMod: number,
  extraBulk = 0,
): EncumbranceResult {
  return computeEncumbrance(toBulkItems(items), strMod, extraBulk);
}

export const encumbranceLabels: Record<EncumbranceResult["status"], string> = {
  NORMAL: "Норма",
  ENCUMBERED: "Перегружен",
  OVERLOADED: "Не поднять",
};

/** Подпись под индикатором нагрузки: что именно накладывается по правилам. */
export function encumbranceHint(result: EncumbranceResult): string {
  if (result.status === "OVERLOADED") {
    return "Превышен максимум переноски — двигаться нельзя, пока не сбросить лишнее";
  }
  if (result.status === "ENCUMBERED") {
    return "Неуклюжий 1 и −10 футов к скорости";
  }
  return "Штрафов нет";
}

/** Отображение Груза одного предмета с учётом количества. */
export function formatItemBulk(item: InventoryItem): string {
  return formatBulk(itemBulkTenths(toBulkItem(item)));
}

export const itemStateLabels: Record<ItemState, string> = {
  WORN: "Надет",
  HELD: "В руках",
  STOWED: "В сумке",
};
