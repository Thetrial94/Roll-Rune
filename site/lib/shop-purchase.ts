import {
  type ShopItem,
  type ShopCategory,
  type RuneSelections,
  buildRuneName,
  buildRuneDescription,
} from "@/lib/data";
import type { ItemCategory, EquipSlotType } from "@/lib/models";
import { findWeapon } from "@/lib/pf2e-weapons";
import { KG_PER_BULK } from "@/lib/inventory-bulk";

/**
 * Покупка предмета из магазина: во что он превращается в сумке.
 *
 * Раньше всё это жило внутри кнопки «В инвентарь» и было ей одной доступно.
 * Гнёзда экипировки теперь тоже предлагают купить подходящее — и предлагать
 * они должны по тем же правилам, по которым покупка потом кладёт предмет в
 * гнездо. Иначе гнездо «Сапоги» показывает сапоги, покупка кладёт их без
 * гнезда, и надеть купленное нельзя.
 */

export const shopToInventoryCategory: Record<ShopCategory, ItemCategory> = {
  weapon: "weapon",
  armor: "armor",
  gear: "gear",
  // Яды в сумке лежат с алхимией: перебирают их вместе.
  alchemical: "alchemical",
  poison: "alchemical",
  talisman: "talisman",
  scroll: "scroll",
  potion: "potion",
  "magic-item": "magic_item",
  clothing: "gear",
  artifact: "magic_item",
};

export const shopToInventoryIcon: Record<ShopCategory, string> = {
  weapon: "Sword",
  armor: "Shield",
  gear: "Package",
  alchemical: "FlaskConical",
  poison: "Skull",
  talisman: "Sparkles",
  scroll: "ScrollText",
  potion: "FlaskConical",
  "magic-item": "Sparkles",
  clothing: "Shirt",
  artifact: "Gem",
};

/**
 * Легаси-поле `weight` (килограммы) сохраняем для старых экранов, но считаем
 * его из книжного Груза, а не наоборот: источник истины — bulkTenths.
 */
export function legacyWeightKg(bulkTenths: number): number {
  return Math.round((bulkTenths / 10) * KG_PER_BULK * 100) / 100;
}

export function parsePriceToCopper(price: string): number {
  const match = price.match(/^([\d.]+)\s*(зм|см|мм)$/);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const unit = match[2];
  if (unit === "зм") return Math.round(value * 100);
  if (unit === "см") return Math.round(value * 10);
  return Math.round(value);
}

const RANGED_WEAPON_SLUGS = new Set([
  "composite-longbow",
  "light-crossbow",
  "shortbow",
  "heavy-crossbow",
  "longbow",
]);

// Группы дистанционного оружия PF2e (для выбора слота «дальний бой»).
// Арбалеты в книге входят в группу луков — отдельной группы у них нет.
const RANGED_WEAPON_GROUPS = new Set(["лук", "праща"]);

export function getShopEquipSlot(item: ShopItem): EquipSlotType {
  if (item.category === "weapon") {
    const w = findWeapon(item.name);
    if (w && RANGED_WEAPON_GROUPS.has(w.group)) return "ranged";
    return RANGED_WEAPON_SLUGS.has(item.slug) ? "ranged" : "melee";
  }
  if (item.category === "armor") return "armor";
  // Расходуемое не надевают: у зелья, алхимии, яда, талисмана и свитка
  // гнезда экипировки нет. Артефакт — особый случай: «Святой мститель» это
  // меч, но гнездо ему подбирается по названию ниже, а не по разряду.
  if (
    item.category === "potion" ||
    item.category === "alchemical" ||
    item.category === "poison" ||
    item.category === "talisman" ||
    item.category === "scroll" ||
    item.category === "gear" ||
    item.category === "artifact"
  )
    return null;

  const prefix = item.slug.split("-")[0].toLowerCase();

  // Гнездо угадывается по первому слову ссылки. Список рос вместе с
  // магазином: тапки лезут на ноги, ожерелье и ошейник — в амулет, диадема —
  // на голову. Чего здесь нет, ложится в сумку без гнезда, и это нормально:
  // плащ и подковы носить некуда — гнезда под них у нас не заведено.
  const prefixToSlot: Record<string, EquipSlotType> = {
    boots: "boots",
    slippers: "boots",
    gloves: "gloves",
    belt: "belt",
    hat: "hat",
    headband: "hat",
    circlet: "hat",
    diadem: "hat",
    ring: "ring",
    amulet: "amulet",
    necklace: "amulet",
    collar: "amulet",
    brooch: "amulet",
    phylactery: "amulet",
  };

  return prefixToSlot[prefix] ?? null;
}

function getWeaponDamage(item: ShopItem): {
  damageDice?: string;
  damageBonus?: number;
  damageType?: string;
} {
  if (item.category !== "weapon") return {};
  // Боевые параметры берём из таблицы PF2e (кости и тип урона), а не из
  // текстового описания в терминах First Edition.
  const w = findWeapon(item.name);
  if (w) {
    return {
      damageDice: w.damageDice,
      damageBonus: 0,
      damageType: w.damageType,
    };
  }
  // Резерв для позиций вне таблицы: парсинг из описания.
  const diceMatch = item.description.match(/Урон:\s*(\d+)\s*к\s*(\d+)/i);
  const typeMatch = item.description.match(/Тип:\s*([а-яА-ЯёЁ]+)/i);
  return {
    damageDice: diceMatch ? `${diceMatch[1]}к${diceMatch[2]}` : undefined,
    damageBonus: 0,
    damageType: typeMatch ? typeMatch[1] : undefined,
  };
}

/** Тело запроса на покупку — одно на кнопку магазина и на гнёзда экипировки. */
export function purchasePayload(item: ShopItem, runes?: RuneSelections) {
  const name = runes ? buildRuneName(item.name, runes, item.category) : item.name;
  const description = runes
    ? buildRuneDescription(item.shortDescription, runes, item.category)
    : item.shortDescription;
  return {
    name,
    quantity: 1,
    weight: legacyWeightKg(item.bulkTenths),
    bulkTenths: item.bulkTenths,
    price: parsePriceToCopper(item.price),
    description,
    category: shopToInventoryCategory[item.category],
    icon: shopToInventoryIcon[item.category],
    equipSlot: getShopEquipSlot(item),
    // Руны едут вместе с предметом: купленный «+1 огня» меч сразу даёт
    // свои бонусы, а не только выглядит как рунный.
    baseName: item.name,
    ...(runes && Object.keys(runes).length > 0 ? { runes } : {}),
    ...getWeaponDamage(item),
  };
}
