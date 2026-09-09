/**
 * Таблица брони Second Edition (Core Rulebook): категория, бонус к КД, предел
 * Ловкости (Dex cap), штраф проверки, штраф скорости, требуемая Сила и Bulk.
 *
 * Поиск по названию предмета регистронезависимый, с индексом ключевых слов по
 * убыванию длины, поэтому «полулаты» не матчатся как «латы», а «клёпаная кожа»
 * — как «кожаный».
 */

export type ArmorCategory = "без брони" | "лёгкая" | "средняя" | "тяжёлая";

export interface Pf2eArmor {
  key: string;
  name: string;
  category: ArmorCategory;
  /** Бонус предмета к КД. */
  acBonus: number;
  /** Предел Ловкости к КД. null — предела нет (без брони). */
  dexCap: number | null;
  /** Штраф проверки (положительное число — модуль штрафа). */
  checkPenalty: number;
  /** Штраф скорости в футах (положительное число). */
  speedPenalty: number;
  /** Требуемая Сила, при которой штрафы смягчаются. */
  strength: number;
  /** Bulk; "L" — лёгкий. */
  bulk: number | "L";
}

const ARMORS: Pf2eArmor[] = [
  // --- Без брони ---
  // Костюм исследователя — единственная одежда, которая в правилах считается
  // бронёй: категория «без брони», бонус к КД +0, но предел Ловкости +5. Его в
  // таблице не было, и носящий его считался вовсе без предела.
  { key: "костюм исследователя", name: "Костюм исследователя", category: "без брони", acBonus: 0, dexCap: 5, checkPenalty: 0, speedPenalty: 0, strength: 0, bulk: "L" },

  // --- Лёгкая ---
  { key: "стёган", name: "Стёганый доспех", category: "лёгкая", acBonus: 1, dexCap: 3, checkPenalty: 0, speedPenalty: 0, strength: 10, bulk: "L" },
  { key: "клёпаная кожа", name: "Клёпаная кожа", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1 },
  { key: "кольчужная рубаха", name: "Кольчужная рубаха", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1 },
  // Эльфийской кольчуги и полосатого доспеха в Second Edition нет — это броня
  // первой редакции. Из магазина они убраны, но в таблице остались: у кого они
  // уже лежат в инвентаре, тот не должен внезапно остаться без КД и штрафов.
  { key: "эльфийская кольчуга", name: "Эльфийская кольчуга", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1 },
  { key: "усиленный кожаный", name: "Усиленный кожаный доспех", category: "лёгкая", acBonus: 2, dexCap: 3, checkPenalty: 1, speedPenalty: 0, strength: 12, bulk: 1 },
  { key: "кожан", name: "Кожаный доспех", category: "лёгкая", acBonus: 1, dexCap: 4, checkPenalty: 1, speedPenalty: 0, strength: 10, bulk: 1 },

  // --- Средняя ---
  { key: "шкур", name: "Доспех из шкуры", category: "средняя", acBonus: 3, dexCap: 2, checkPenalty: 2, speedPenalty: 5, strength: 14, bulk: 2 },
  { key: "кольчат", name: "Кольчатый доспех", category: "средняя", acBonus: 4, dexCap: 1, checkPenalty: 2, speedPenalty: 5, strength: 16, bulk: 2 },
  { key: "чешуйчат", name: "Чешуйчатый доспех", category: "средняя", acBonus: 3, dexCap: 2, checkPenalty: 2, speedPenalty: 5, strength: 14, bulk: 2 },
  { key: "кольчужный доспех", name: "Кольчужный доспех", category: "средняя", acBonus: 4, dexCap: 1, checkPenalty: 2, speedPenalty: 5, strength: 16, bulk: 2 },
  { key: "нагрудник", name: "Нагрудник", category: "средняя", acBonus: 4, dexCap: 1, checkPenalty: 2, speedPenalty: 5, strength: 16, bulk: 2 },

  // --- Тяжёлая ---
  { key: "наборный", name: "Наборный доспех", category: "тяжёлая", acBonus: 5, dexCap: 1, checkPenalty: 3, speedPenalty: 10, strength: 16, bulk: 3 },
  { key: "полосат", name: "Полосатый доспех", category: "тяжёлая", acBonus: 5, dexCap: 1, checkPenalty: 3, speedPenalty: 10, strength: 16, bulk: 3 }, // см. примечание выше
  { key: "полулат", name: "Полулатный доспех", category: "тяжёлая", acBonus: 5, dexCap: 1, checkPenalty: 3, speedPenalty: 10, strength: 16, bulk: 3 },
  { key: "латный доспех", name: "Латный доспех", category: "тяжёлая", acBonus: 6, dexCap: 0, checkPenalty: 3, speedPenalty: 10, strength: 18, bulk: 4 },
  { key: "латы", name: "Латы", category: "тяжёлая", acBonus: 6, dexCap: 0, checkPenalty: 3, speedPenalty: 10, strength: 18, bulk: 4 },
];

const ARMOR_INDEX = [...ARMORS].sort((a, b) => b.key.length - a.key.length);

/**
 * Находит запись брони по названию предмета.
 *
 * Побеждает совпадение, начавшееся раньше, а при равном начале — более
 * длинное. Одной длины ключа мало: «полулатный доспех» содержит и «полулат»
 * (с начала), и «латный доспех» (с четвёртого знака), причём второй ключ
 * длиннее — и полулаты считались полным латным доспехом, то есть на единицу
 * больше КД, с нулевым пределом Ловкости и требуемой Силой 18.
 */
export function findArmor(itemName: string): Pf2eArmor | null {
  const n = (itemName ?? "").toLowerCase();
  if (!n) return null;
  let best: Pf2eArmor | null = null;
  let bestAt = Number.MAX_SAFE_INTEGER;
  for (const a of ARMOR_INDEX) {
    const at = n.indexOf(a.key);
    if (at < 0) continue;
    if (at < bestAt) {
      best = a;
      bestAt = at;
    }
  }
  return best;
}

/** Категория брони по названию предмета; «без брони», если предмет не найден. */
export function armorCategoryOf(itemName: string): ArmorCategory {
  return findArmor(itemName)?.category ?? "без брони";
}

/** Базовый бонус доспеха к КД (без учёта рун усиления). */
export function armorAcBonus(itemName: string): number {
  const a = findArmor(itemName);
  if (a) return a.acBonus;
  // Резерв для незнакомых лёгких доспехов из старых данных.
  return /кожан/.test((itemName ?? "").toLowerCase()) ? 1 : 0;
}

/** Предел Ловкости брони; null — предела нет (без брони/неизвестно). */
export function armorDexCap(itemName: string): number | null {
  const a = findArmor(itemName);
  return a ? a.dexCap : null;
}

/**
 * Штрафы проверки и скорости с учётом Силы персонажа: при Силе не ниже
 * требования доспеха штраф проверки обнуляется, а штраф скорости смягчается
 * на 5 футов.
 */
export function getArmorCheckPenaltyFor(
  itemName: string,
  strength: number
): { checkPenalty: number; speedPenalty: number } {
  const a = findArmor(itemName);
  if (!a) return { checkPenalty: 0, speedPenalty: 0 };
  if (strength >= a.strength) {
    return {
      checkPenalty: 0,
      speedPenalty: Math.max(0, a.speedPenalty - 5),
    };
  }
  return { checkPenalty: a.checkPenalty, speedPenalty: a.speedPenalty };
}

/**
 * Штраф проверки, который реально действует на персонажа: выводится из надетой
 * брони и Силы, а не хранится вручную.
 *
 * Если броня есть в таблице, ручное поле игнорируется — источником правды
 * становится книга. Для брони вне таблицы (самодельные записи игрока) остаётся
 * ручное значение, иначе такой персонаж молча лишился бы штрафа.
 */
export function effectiveArmorCheckPenalty(
  armorType: string,
  strength: number,
  manualPenalty = 0
): number {
  const armor = findArmor(armorType ?? "");
  if (!armor) return Math.max(0, Math.abs(manualPenalty));
  return getArmorCheckPenaltyFor(armorType, strength).checkPenalty;
}

/**
 * Штраф скорости от надетой брони, в футах (положительное число).
 *
 * Средняя броня отнимает 5 футов, тяжёлая — 10. При Силе не ниже требования
 * доспеха штраф смягчается на 5 футов, поэтому сильный воин в латах теряет
 * 5 футов, а не 10, а в средней броне не теряет ничего.
 */
export function armorSpeedPenalty(
  itemName: string,
  strength: number,
): number {
  return getArmorCheckPenaltyFor(itemName ?? "", strength).speedPenalty;
}
