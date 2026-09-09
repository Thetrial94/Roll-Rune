/**
 * Арифметика и лимиты Груза (Bulk, Second Edition).
 *
 * Всё хранится в ДЕСЯТЫХ долях Груза целым числом, чтобы не копить ошибку:
 *   1 Груз = 10, 1 лёгкий (л) = 1, незначительный = 0.
 * Округление суммы вниз до целого Груза выполняется ТОЛЬКО на этапе сравнения с
 * лимитами (10 л естественно дают 1 Груз, отдельного правила не нужно).
 */

export type ItemState = "WORN" | "HELD" | "STOWED";

export type ContainerKind = "backpack" | "bagOfHolding" | null;

export interface WeaponRunes {
  /** Руна усиления: 0 (нет), 1, 2 или 3. */
  potency: 0 | 1 | 2 | 3;
  /** Разящая руна: 0 (нет), 1 (striking), 2 (greater), 3 (major). */
  striking: 0 | 1 | 2 | 3;
  /** Руны свойств (flaming, frost, ...). Порядок сохраняется. */
  propertyRunes: string[];
}

export function emptyRunes(): WeaponRunes {
  return { potency: 0, striking: 0, propertyRunes: [] };
}

export interface BulkItem {
  id: string;
  /** Груз одной единицы в десятых долях. */
  bulkTenths: number;
  quantity: number;
  state: ItemState;
  /** id контейнера, в котором лежит предмет (или null — не в контейнере). */
  containerId?: string | null;
  isContainer?: boolean;
  containerKind?: ContainerKind;
  /** Монеты: quantity — число монет (1000 монет = 1 Груз). */
  isCoins?: boolean;
  /** Броня: надетая (WORN) весит на 1 Груз меньше, чем в сумке. */
  isArmor?: boolean;
  /** Боеприпасы: N единиц = 1 L (например, 10 стрел = 1 L → { perLight: 10 }). */
  perLight?: number;
  /** Investment активирован (для лимита 10/день). */
  invested?: boolean;
  runes?: WeaponRunes;
}

/** Тип I «Сумки хранения»: сколько Груза помещается внутрь (свыше — перегруз). */
export const BAG_OF_HOLDING_CAPACITY_BULK = 25;
/** Скидка надетого рюкзака: первые 2 Груза содержимого не считаются. */
export const BACKPACK_FREE_TENTHS = 20;
/** Монет на 1 Груз. */
export const COINS_PER_BULK = 1000;

/** Груз одного предмета-стака в десятых, БЕЗ учёта контейнерных скидок. */
export function itemBulkTenths(item: BulkItem): number {
  if (item.isCoins) {
    // 1000 монет = 1 Груз; округление вниз (частичная тысяча Груза не даёт).
    return Math.floor(item.quantity / COINS_PER_BULK) * 10;
  }
  if (item.perLight && item.perLight > 0) {
    // Боеприпасы: каждые perLight единиц (или их часть) — 1 L (1 десятая).
    return Math.ceil(item.quantity / item.perLight);
  }
  let per = item.bulkTenths;
  if (item.isArmor && item.state === "WORN") {
    // Надетая броня весит на 1 Груз (10 десятых) меньше, минимум 0.
    per = Math.max(0, per - 10);
  }
  return per * Math.max(0, item.quantity);
}

/**
 * Суммарный Груз набора предметов в десятых долях с учётом контейнеров:
 * — надетый рюкзак не считает первые 2 Груза своего содержимого;
 * — «Сумка хранения» игнорирует содержимое (в пределах вместимости) и весит
 *   как сама сумка;
 * — при HELD/STOWED контейнер скидок не даёт.
 */
export function totalBulkTenths(items: BulkItem[]): number {
  const byContainer = new Map<string, BulkItem[]>();
  for (const it of items) {
    if (it.containerId) {
      const arr = byContainer.get(it.containerId) ?? [];
      arr.push(it);
      byContainer.set(it.containerId, arr);
    }
  }

  let total = 0;
  for (const it of items) {
    if (it.containerId) continue; // содержимое учитываем через его контейнер

    if (it.isContainer) {
      const contents = byContainer.get(it.id) ?? [];
      const contentsTenths = contents.reduce(
        (s, c) => s + itemBulkTenths(c),
        0
      );

      if (it.containerKind === "bagOfHolding") {
        // Содержимое (в пределах вместимости) считается нулевым; сама сумка —
        // по своему Грузу.
        total += itemBulkTenths(it);
        // Перегруз сверх вместимости здесь не «весит», но помечается отдельно
        // (см. bagOfHoldingOverfilled).
        continue;
      }

      if (it.containerKind === "backpack" && it.state === "WORN") {
        const discounted = Math.max(0, contentsTenths - BACKPACK_FREE_TENTHS);
        total += itemBulkTenths(it) + discounted;
        continue;
      }

      // Обычный/не-надетый контейнер: считаем и его, и всё содержимое целиком.
      total += itemBulkTenths(it) + contentsTenths;
      continue;
    }

    total += itemBulkTenths(it);
  }
  return total;
}

/** Переполнена ли «Сумка хранения» (содержимое превышает вместимость). */
export function bagOfHoldingOverfilled(
  bag: BulkItem,
  items: BulkItem[]
): boolean {
  if (bag.containerKind !== "bagOfHolding") return false;
  const contentsTenths = items
    .filter((i) => i.containerId === bag.id)
    .reduce((s, c) => s + itemBulkTenths(c), 0);
  return contentsTenths > BAG_OF_HOLDING_CAPACITY_BULK * 10;
}

export type EncumbranceStatus = "NORMAL" | "ENCUMBERED" | "OVERLOADED";

export interface BulkLimits {
  /** Лимит, выше которого наступает Encumbered: 5 + мод. Силы (+ эффекты). */
  encumberedThreshold: number;
  /** Максимум переноски: 10 + мод. Силы (+ эффекты). */
  maxThreshold: number;
}

export function bulkLimits(strMod: number, extraBulk = 0): BulkLimits {
  return {
    encumberedThreshold: 5 + strMod + extraBulk,
    maxThreshold: 10 + strMod + extraBulk,
  };
}

export interface EncumbranceResult {
  totalTenths: number;
  /** Целый переносимый Груз (округление вниз) — для сравнения с лимитами. */
  wholeBulk: number;
  status: EncumbranceStatus;
  /** Штраф к скорости в футах (0 или −10). */
  speedPenalty: number;
  /** Значение состояния «неуклюжий» (clumsy), 0 или 1. */
  clumsy: number;
  limits: BulkLimits;
}

/**
 * Итоговая нагрузка: сравнение целого Груза с лимитами.
 * Encumbered при wholeBulk > 5 + Сила; перегруз при > 10 + Сила.
 */
export function computeEncumbrance(
  items: BulkItem[],
  strMod: number,
  extraBulk = 0
): EncumbranceResult {
  const totalTenths = totalBulkTenths(items);
  const wholeBulk = Math.floor(totalTenths / 10);
  const limits = bulkLimits(strMod, extraBulk);

  let status: EncumbranceStatus = "NORMAL";
  if (wholeBulk > limits.maxThreshold) status = "OVERLOADED";
  else if (wholeBulk > limits.encumberedThreshold) status = "ENCUMBERED";

  const encumbered = status !== "NORMAL";
  return {
    totalTenths,
    wholeBulk,
    status,
    speedPenalty: encumbered ? -10 : 0,
    clumsy: encumbered ? 1 : 0,
    limits,
  };
}

/** Отображение Груза из десятых: «2; 3 л», «1 л», «0», «5». */
export function formatBulk(tenths: number): string {
  const whole = Math.floor(tenths / 10);
  const light = tenths % 10;
  if (whole === 0 && light === 0) return "0";
  if (whole === 0) return `${light} л`;
  if (light === 0) return `${whole}`;
  return `${whole}; ${light} л`;
}

/* ------------------------------------------------------------------ */
/* Investment (не более 10 предметов в день)                          */
/* ------------------------------------------------------------------ */

export const MAX_INVESTED_PER_DAY = 10;

export function investedCount(items: BulkItem[]): number {
  return items.filter((i) => i.invested).length;
}

export function canInvest(items: BulkItem[]): boolean {
  return investedCount(items) < MAX_INVESTED_PER_DAY;
}

/* ------------------------------------------------------------------ */
/* Руны: перенос и сборка итогового имени                             */
/* ------------------------------------------------------------------ */

const STRIKING_WORD: Record<number, string> = {
  1: "striking",
  2: "greater striking",
  3: "major striking",
};

/** Итоговое имя предмета с рунами: «+1 striking flaming Длинный меч». */
export function buildRunedName(baseName: string, runes?: WeaponRunes): string {
  if (!runes) return baseName;
  const parts: string[] = [];
  if (runes.potency > 0) parts.push(`+${runes.potency}`);
  if (runes.striking > 0 && STRIKING_WORD[runes.striking]) {
    parts.push(STRIKING_WORD[runes.striking]);
  }
  for (const p of runes.propertyRunes) parts.push(p);
  parts.push(baseName);
  return parts.join(" ");
}

/**
 * Переносит ВСЕ руны с одного предмета на другой. Груз рун равен 0, поэтому
 * Груз предметов не меняется. Возвращает новые состояния обоих предметов.
 */
export function transferRunes(
  from: BulkItem,
  to: BulkItem
): { from: BulkItem; to: BulkItem } {
  const moved = from.runes ?? emptyRunes();
  return {
    from: { ...from, runes: emptyRunes() },
    to: { ...to, runes: moved },
  };
}
