"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShoppingCart, Loader2 } from "lucide-react";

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

const shopToInventoryCategory: Record<ShopCategory, ItemCategory> = {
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

const shopToInventoryIcon: Record<ShopCategory, string> = {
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
function legacyWeightKg(bulkTenths: number): number {
  return Math.round((bulkTenths / 10) * KG_PER_BULK * 100) / 100;
}

function parsePriceToCopper(price: string): number {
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

function getShopEquipSlot(item: ShopItem): EquipSlotType {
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

export function AddToInventoryButton({
  item,
  runes,
}: {
  item: ShopItem;
  runes?: RuneSelections;
}) {
  const [loading, setLoading] = useState(false);

  async function handleAdd(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    setLoading(true);
    try {
      const name = runes
        ? buildRuneName(item.name, runes, item.category)
        : item.name;
      const description = runes
        ? buildRuneDescription(item.shortDescription, runes, item.category)
        : item.shortDescription;

      const res = await fetch("/api/shop/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Ошибка добавления");
      }

      toast.success(`${name} добавлен в инвентарь`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка добавления");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleAdd}
      disabled={loading}
      // Подпись с названием: у кнопки было только слово «В инвентарь», и на
      // экране их столько же, сколько предметов, — ни читалке, ни проверке
      // не отличить одну от другой.
      aria-label={`Добавить в инвентарь: ${item.name}`}
      className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 t-caption font-medium text-white transition-colors hover:bg-accent/90 disabled:opacity-50 max-sm:min-h-[44px]"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <ShoppingCart className="h-3.5 w-3.5" />
      )}
      {loading ? "Добавление..." : "В инвентарь"}
    </button>
  );
}
