import { type Pf2eCharacter } from "./models";
import { getClassSaveProficiencies } from "./class-proficiencies";
import {
  computeAc,
  getArmorProficiencyBonus,
  getArmorBaseItemBonus,
  abilityMod,
} from "./combat-calc";

export interface BreakdownLine {
  label: string;
  value: string;
}

export interface Breakdown {
  formula: string;
  lines: BreakdownLine[];
  total: string;
}

const signed = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

/**
 * Расшифровка КД по правилам PF2e: 10 + бонус владения бронёй + Ловкость +
 * щит + бонусы предмета (доспех и руны). Сумма строк всегда сходится с
 * отображаемым итогом computeAc.
 */
export function getAcBreakdown(
  character: Pf2eCharacter,
  runeBonus = 0
): Breakdown {
  const armorProf = getArmorProficiencyBonus(character);
  const dexMod = abilityMod(character.dexterity);
  const shield = character.acShield ?? 0;
  const otherBonus = character.acBonus ?? 0;
  const armorItem = getArmorBaseItemBonus(character.armorType ?? "");

  const lines: BreakdownLine[] = [
    { label: "База", value: "10" },
    { label: "Владение бронёй", value: signed(armorProf) },
    { label: "Ловкость", value: signed(dexMod) },
    { label: "Щит", value: signed(shield) },
    {
      label: "Предмет / руны",
      value: signed(otherBonus + armorItem + runeBonus),
    },
  ];

  return {
    formula: "10 + владение бронёй + Ловкость + щит + предмет/руны",
    lines,
    total: String(computeAc(character, runeBonus)),
  };
}

/**
 * Расшифровка КС класса: 10 (база) + итоговый бонус. Бонус объединяет
 * модификатор ключевой характеристики, владение и бонус предмета.
 */
const RANK_LABEL_CLASS: Record<string, string> = {
  untrained: "нет владения",
  trained: "изучено",
  expert: "эксперт",
  master: "мастер",
  legendary: "легенда",
};

export function getClassDcBreakdown(character: Pf2eCharacter): Breakdown {
  const total = character.classDc;
  const bonus = total - 10;
  const rank = getClassSaveProficiencies(
    character.characterClass,
    character.level
  ).classDc;

  return {
    formula: "10 + модификатор + владение (по таблице класса) + предмет",
    lines: [
      { label: "База", value: "10" },
      {
        label: `Бонус (мод. + владение: ${RANK_LABEL_CLASS[rank] ?? rank} + предмет)`,
        value: signed(bonus),
      },
    ],
    total: String(total),
  };
}

/** Расшифровка скорости передвижения (в футах). */
export function getSpeedBreakdown(character: Pf2eCharacter): Breakdown {
  const featSpeed = character.featSpeedBonus ?? 0;

  if (featSpeed === 0) {
    return {
      formula: "скорость передвижения (фт)",
      lines: [{ label: "Скорость", value: `${character.speed} фт` }],
      total: `${character.speed} фт`,
    };
  }

  const base = character.speed - featSpeed;
  return {
    formula: "базовая скорость + бонусы от черт",
    lines: [
      { label: "Базовая скорость", value: `${base} фт` },
      { label: "Черты", value: signed(featSpeed) },
    ],
    total: `${character.speed} фт`,
  };
}
