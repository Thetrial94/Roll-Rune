import type {
  Pf2eCharacter,
  Pf2eAttack,
  EquipmentState,
  InventoryItem,
  EquipmentSlot,
} from "./models";
import { getProficiencyBonus } from "./models";
import type { EquipmentBonuses } from "./combat-stats";
import {
  weaponUsesFinesse,
  rangedStrengthDamage,
  findWeapon,
} from "./pf2e-weapons";
import { getWeaponProficienciesForClass } from "./weapon-proficiencies";

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

const RANK_INDEX: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

/** Категории владения, применимые к оружию по его названию. */
function weaponTrackNames(weaponName: string): string[] {
  const n = (weaponName ?? "").toLowerCase();
  if (n.includes("кулак") || n.includes("безоруж")) {
    return ["Безоружные атаки", "Простое оружие"];
  }
  const w = findWeapon(weaponName);
  if (!w) return ["Простое оружие"];
  switch (w.category) {
    case "простое":
      return ["Простое оружие"];
    case "воинское":
      // «Ручное оружие» — трасса плута для лёгкого/финтового оружия (рапира и т.п.).
      return ["Воинское оружие", "Ручное оружие"];
    case "продвинутое":
      return ["Продвинутое оружие"];
    default:
      return ["Безоружные атаки", "Простое оружие"];
  }
}

/**
 * Ранг владения конкретным оружием у персонажа: максимум по применимым
 * трассам (категория оружия, для плута — «Ручное оружие») из сохранённых
 * владений персонажа и таблицы класса. Заменяет захардкоженные «мастер»/«эксперт».
 */
export function getWeaponProficiencyRank(
  character: Pick<
    Pf2eCharacter,
    "characterClass" | "level" | "weaponProficiencies"
  >,
  weaponName: string
): "untrained" | "trained" | "expert" | "master" | "legendary" {
  const tracks = weaponTrackNames(weaponName);
  const classProfs = getWeaponProficienciesForClass(
    character.characterClass,
    character.level
  );
  const saved = character.weaponProficiencies ?? [];
  let best: "untrained" | "trained" | "expert" | "master" | "legendary" =
    "untrained";
  for (const track of tracks) {
    const fromClass = classProfs.find((p) => p.name === track)?.proficiencyLevel;
    const fromSaved = saved.find((p) => p.name === track)?.proficiencyLevel;
    for (const rank of [fromClass, fromSaved]) {
      if (rank && RANK_INDEX[rank] > RANK_INDEX[best]) best = rank;
    }
  }
  return best;
}

/**
 * Характеристика для броска атаки ближнего боя: оружие с финтом бьёт по
 * большему из Силы и Ловкости (выбирается автоматически то, что даёт больший
 * бонус); прочее оружие — по Силе. Возвращает значение и подписи для листа.
 */
export function meleeAttackAbility(
  character: Pick<Pf2eCharacter, "strength" | "dexterity" | "meleeAttacks">
): { value: number; label: string; short: string } {
  const name = character.meleeAttacks?.[0]?.name ?? "";
  const strMod = abilityMod(character.strength);
  const dexMod = abilityMod(character.dexterity);
  if (weaponUsesFinesse(name) && dexMod > strMod) {
    return { value: character.dexterity, label: "Ловкость", short: "лов" };
  }
  return { value: character.strength, label: "Сила", short: "сил" };
}

/** Форматирует модификатор урона: "1к6+3", "1к6-1" или "1к6". */
function formatDamage(dice: string, mod: number): string {
  if (mod > 0) return `${dice}+${mod}`;
  if (mod < 0) return `${dice}${mod}`;
  return dice;
}

/**
 * Бонус попадания = модификатор характеристики + бонус владения. Плоский бонус
 * урона предмета (damageBonus) в бросок атаки НЕ входит — только в урон.
 * Оружие со свойством «финт» атакует по большему из Силы и Ловкости, но урон
 * всегда считается по Силе. Бонус руны точности добавляется при отображении.
 */
export function computeMeleeAttack(
  character: Pick<Pf2eCharacter, "strength" | "dexterity" | "level">,
  equipment: EquipmentState | null,
  items: InventoryItem[],
  bonuses: EquipmentBonuses,
  proficiencyRank = "master"
): Pf2eAttack | null {
  const strMod = abilityMod(character.strength);
  const dexMod = abilityMod(character.dexterity);
  const profBonus = getProficiencyBonus(character.level, proficiencyRank);

  if (!equipment) {
    return {
      name: "Кулак",
      bonus: strMod + profBonus,
      damage: formatDamage("1к4", strMod),
      traits: "безоружная",
    };
  }

  const meleeSlots: EquipmentSlot[] = ["melee_1", "melee_2"];
  const itemMap = new Map(items.map((i) => [i.id, i]));

  for (const slot of meleeSlots) {
    const itemId = equipment.slots[slot];
    if (!itemId) continue;
    const item = itemMap.get(itemId);
    if (!item || item.category !== "weapon") continue;

    const name = item.name;
    const damageDice = item.damageDice || "1к4";
    const itemBonus = item.damageBonus || 0;
    const damageType = item.damageType || "";

    const attackAbilityMod = weaponUsesFinesse(name)
      ? Math.max(strMod, dexMod)
      : strMod;
    const totalBonus = attackAbilityMod + profBonus;
    const totalDamageMod = strMod + itemBonus;
    const damage = formatDamage(damageDice, totalDamageMod);

    const traits = damageType
      ? `${damageType}${bonuses.meleeAttack > 0 ? ", руна точности" : ""}`
      : bonuses.meleeAttack > 0
        ? "руна точности"
        : "";

    return { name, bonus: totalBonus, damage, traits };
  }

  return {
    name: "Кулак",
    bonus: strMod + profBonus,
    damage: formatDamage("1к4", strMod),
    traits: "безоружная",
  };
}

export function computeRangedAttack(
  character: Pick<Pf2eCharacter, "strength" | "dexterity" | "level">,
  equipment: EquipmentState | null,
  items: InventoryItem[],
  bonuses: EquipmentBonuses,
  proficiencyRank = "expert"
): Pf2eAttack | null {
  const strMod = abilityMod(character.strength);
  const dexMod = abilityMod(character.dexterity);
  const profBonus = getProficiencyBonus(character.level, proficiencyRank);

  if (!equipment) {
    return {
      name: "Кулак",
      bonus: dexMod + profBonus,
      damage: formatDamage("1к4", strMod),
      traits: "безоружная, метательная",
    };
  }

  const rangedSlots: EquipmentSlot[] = ["ranged"];
  const itemMap = new Map(items.map((i) => [i.id, i]));

  for (const slot of rangedSlots) {
    const itemId = equipment.slots[slot];
    if (!itemId) continue;
    const item = itemMap.get(itemId);
    if (!item || item.category !== "weapon") continue;

    const name = item.name;
    const damageDice = item.damageDice || "1к6";
    const itemBonus = item.damageBonus || 0;
    const damageType = item.damageType || "";

    // Бросок атаки дальнего боя — по Ловкости, без плоского бонуса урона.
    const totalBonus = dexMod + profBonus;
    // Урон: Ловкость к урону не добавляется. Метательное — полная Сила,
    // propulsive — половина Силы, луки и арбалеты — ничего.
    const totalDamageMod = rangedStrengthDamage(name, strMod) + itemBonus;
    const damage = formatDamage(damageDice, totalDamageMod);

    const traits = damageType
      ? `${damageType}${bonuses.rangedAttack > 0 ? ", руна точности" : ""}`
      : bonuses.rangedAttack > 0
        ? "руна точности"
        : "";

    return { name, bonus: totalBonus, damage, traits };
  }

  return {
    name: "Кулак",
    bonus: dexMod + profBonus,
    damage: formatDamage("1к4", strMod),
    traits: "безоружная, метательная",
  };
}
