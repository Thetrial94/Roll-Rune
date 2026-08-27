import type { EquipmentState, EquipmentSlot, InventoryItem } from "./models";

export interface EquipmentBonuses {
  ac: number;
  fortitude: number;
  reflex: number;
  will: number;
  meleeAttack: number;
  rangedAttack: number;
  meleeDamage: number;
  rangedDamage: number;
  /** Ключ стихийной руны оружия (fire/cold/electricity/acid/sound) или null. */
  meleeElement?: string | null;
  rangedElement?: string | null;
}

export function parseRuneBonuses(
  equipment: EquipmentState | null,
  items: InventoryItem[]
): EquipmentBonuses {
  const result: EquipmentBonuses = {
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
  };

  if (!equipment) return result;

  const itemMap = new Map(items.map((i) => [i.id, i]));

  // --- Руны брони: бонус к КД и спасброскам ---
  for (const entry of Object.entries(equipment.slots)) {
    const slotKey = entry[0] as EquipmentSlot;
    const itemId = entry[1] as string | null;
    if (!itemId) continue;
    const item = itemMap.get(itemId);
    if (!item || item.category !== "armor") continue;
    const runes = equipment.runes[slotKey];
    if (!runes) continue;
    applyArmorRunes(runes, result);
  }

  // --- Руны оружия: считаются отдельно по слотам, а не суммируются между
  // разными видами оружия. Показатели берутся у «основного» оружия слота —
  // того же, что выводится в листе персонажа (первый занятый слот).
  const meleeSlot = pickWeaponSlot(equipment, itemMap, ["melee_1", "melee_2"]);
  if (meleeSlot) {
    const runes = equipment.runes[meleeSlot];
    if (runes) {
      const { attack, extraDice, element } = weaponRuneBonuses(runes);
      result.meleeAttack = attack;
      result.meleeDamage = extraDice;
      result.meleeElement = element;
    }
  }

  const rangedSlot = pickWeaponSlot(equipment, itemMap, ["ranged"]);
  if (rangedSlot) {
    const runes = equipment.runes[rangedSlot];
    if (runes) {
      const { attack, extraDice, element } = weaponRuneBonuses(runes);
      result.rangedAttack = attack;
      result.rangedDamage = extraDice;
      result.rangedElement = element;
    }
  }

  return result;
}

/** Первый слот из списка, в котором надето оружие. */
function pickWeaponSlot(
  equipment: EquipmentState,
  itemMap: Map<string, InventoryItem>,
  slots: EquipmentSlot[]
): EquipmentSlot | null {
  for (const slot of slots) {
    const id = equipment.slots[slot];
    if (!id) continue;
    const item = itemMap.get(id);
    if (item && item.category === "weapon") return slot;
  }
  return null;
}

const ELEMENTS = new Set(["fire", "cold", "electricity", "acid", "sound"]);

/**
 * Бонус атаки (руна точности), число доп. костей урона (руна разящей) и
 * стихийная руна (даёт +1к6 урона своего типа).
 */
function weaponRuneBonuses(runes: Record<string, string>): {
  attack: number;
  extraDice: number;
  element: string | null;
} {
  let attack = 0;
  let extraDice = 0;
  let element: string | null = null;
  for (const [runeKey, runeValue] of Object.entries(runes)) {
    if (runeValue == null) continue;
    if (runeKey === "accuracy") {
      const parsed = parseInt(runeValue.replace(/^\+/, ""), 10);
      if (!isNaN(parsed)) attack = parsed;
    } else if (runeKey === "might") {
      const map: Record<string, number> = {
        striking: 1,
        "greater-striking": 2,
        "major-striking": 3,
      };
      const extra = map[runeValue];
      if (typeof extra === "number") extraDice = extra;
    } else if (runeKey === "elemental" && ELEMENTS.has(runeValue)) {
      element = runeValue;
    }
  }
  return { attack, extraDice, element };
}

/** Руны брони: усиление (protection) → КД, стойкость (resilient) → спасброски. */
function applyArmorRunes(
  runes: Record<string, string>,
  result: EquipmentBonuses
): void {
  for (const [runeKey, runeValue] of Object.entries(runes)) {
    if (runeValue == null) continue;
    if (runeKey === "protection") {
      const match = runeValue.match(/protection\+(\d+)/);
      if (match) result.ac += parseInt(match[1], 10);
    } else if (runeKey === "resilience") {
      const map: Record<string, number> = {
        resilient: 1,
        "greater-resilient": 2,
        "major-resilient": 3,
      };
      const bonus = map[runeValue];
      if (typeof bonus === "number") {
        result.fortitude += bonus;
        result.reflex += bonus;
        result.will += bonus;
      }
    }
  }
}

export async function fetchEquipmentAndComputeBonuses(
  getEquipmentState: () => Promise<EquipmentState | null>,
  getAllInventoryItems: () => Promise<InventoryItem[]>
): Promise<EquipmentBonuses> {
  try {
    const [equipment, items] = await Promise.all([
      getEquipmentState(),
      getAllInventoryItems(),
    ]);
    return parseRuneBonuses(equipment, items);
  } catch {
    return {
      ac: 0,
      fortitude: 0,
      reflex: 0,
      will: 0,
      meleeAttack: 0,
      rangedAttack: 0,
      meleeDamage: 0,
      rangedDamage: 0,
    };
  }
}
