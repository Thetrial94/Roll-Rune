import type { Pf2eSkill } from "./models";

export type AbilityKey =
  | "strength"
  | "dexterity"
  | "constitution"
  | "intelligence"
  | "wisdom"
  | "charisma";

interface SkillDef {
  name: string;
  abilityKey: AbilityKey;
}

const ALL_SKILL_DEFS: SkillDef[] = [
  { name: "Акробатика", abilityKey: "dexterity" },
  { name: "Аркана", abilityKey: "intelligence" },
  { name: "Атлетика", abilityKey: "strength" },
  { name: "Дипломатия", abilityKey: "charisma" },
  { name: "Запугивание", abilityKey: "charisma" },
  { name: "Знание", abilityKey: "intelligence" },
  { name: "Изготовление", abilityKey: "intelligence" },
  { name: "Ловкость рук", abilityKey: "dexterity" },
  { name: "Оккультизм", abilityKey: "intelligence" },
  { name: "Медицина", abilityKey: "wisdom" },
  { name: "Обман", abilityKey: "charisma" },
  { name: "Общество", abilityKey: "intelligence" },
  { name: "Природа", abilityKey: "wisdom" },
  { name: "Религия", abilityKey: "wisdom" },
  { name: "Скрытность", abilityKey: "dexterity" },
  { name: "Спектакль", abilityKey: "charisma" },
  { name: "Выживание", abilityKey: "wisdom" },
];

/** Характеристика, по которой бросается навык. */
export function skillAbility(name: string): AbilityKey | null {
  return ALL_SKILL_DEFS.find((d) => d.name === name)?.abilityKey ?? null;
}

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

export function getDefaultSkills(abilities: {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}): Pf2eSkill[] {
  const mods: Record<string, number> = {
    strength: abilityMod(abilities.strength),
    dexterity: abilityMod(abilities.dexterity),
    constitution: abilityMod(abilities.constitution),
    intelligence: abilityMod(abilities.intelligence),
    wisdom: abilityMod(abilities.wisdom),
    charisma: abilityMod(abilities.charisma),
  };

  return ALL_SKILL_DEFS.map((def) => ({
    name: def.name,
    total: mods[def.abilityKey],
    proficiencyLevel: "untrained" as const,
    ability: mods[def.abilityKey],
    item: 0,
    temp: 0,
  }));
}
