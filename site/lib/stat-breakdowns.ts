import { effectiveSpeed, monkSpeedBonus, type Pf2eCharacter } from "./models";
import { armorSpeedPenalty } from "./pf2e-armor";
import { derivePlayerFeatEffects } from "./feat-mechanics";
import { getCharacterProficiencies } from "./class-proficiencies";
import {
  computeAc,
  shieldAcContribution,
  coverAcContribution,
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
  // Щит попадает в расшифровку только поднятым — иначе строка обещала бы
  // бонус, которого в итоге нет.
  const shield = shieldAcContribution(character);
  // Укрытие показывается строкой, только когда персонаж укрылся: пустая строка
  // «Укрытие +0» в расшифровке лишняя.
  const cover = coverAcContribution(character);
  const otherBonus = character.acBonus ?? 0;
  const armorItem = getArmorBaseItemBonus(character.armorType ?? "");

  const lines: BreakdownLine[] = [
    { label: "База", value: "10" },
    { label: "Владение бронёй", value: signed(armorProf) },
    { label: "Ловкость", value: signed(dexMod) },
    {
      label: character.shieldRaised ? "Щит (поднят)" : "Щит (не поднят)",
      value: signed(shield),
    },
    ...(cover
      ? [{ label: "Укрытие", value: signed(cover) } as BreakdownLine]
      : []),
    {
      label: "Предмет / руны",
      value: signed(otherBonus + armorItem + runeBonus),
    },
  ];

  return {
    formula: cover
      ? "10 + владение бронёй + Ловкость + щит + укрытие + предмет/руны"
      : "10 + владение бронёй + Ловкость + щит + предмет/руны",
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
  const rank = getCharacterProficiencies(character).classDc;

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
  const ignoreArmor = derivePlayerFeatEffects(
    character.feats,
  ).ignoreArmorSpeedPenalty;
  const armorPenalty = ignoreArmor
    ? 0
    : armorSpeedPenalty(character.armorType ?? "", character.strength);
  const monkBonus = monkSpeedBonus(
    character.characterClass,
    character.level,
    character.armorType,
  );
  const total = effectiveSpeed(character);

  const armorWorn = (character.armorType ?? "").trim() !== "";
  const showIgnored = ignoreArmor && armorWorn;

  if (featSpeed === 0 && armorPenalty === 0 && monkBonus === 0 && !showIgnored) {
    return {
      formula: "скорость передвижения (фт)",
      lines: [{ label: "Скорость", value: `${character.speed} фт` }],
      total: `${total} фт`,
    };
  }

  const lines: BreakdownLine[] = [
    { label: "Базовая скорость", value: `${character.speed - featSpeed} фт` },
  ];
  if (featSpeed !== 0) lines.push({ label: "Черты", value: signed(featSpeed) });
  if (monkBonus !== 0) {
    lines.push({
      label: "Невероятное движение",
      value: `${signed(monkBonus)} фт`,
    });
  }
  if (armorPenalty !== 0) {
    lines.push({
      label: `Броня (${character.armorType})`,
      value: `−${armorPenalty} фт`,
    });
  } else if (showIgnored) {
    lines.push({ label: "Необременённое железо", value: "штраф брони снят" });
  }

  return {
    formula:
      armorPenalty === 0
        ? "базовая скорость + бонусы от черт"
        : "базовая скорость + бонусы от черт − штраф брони",
    lines,
    total: `${total} фт`,
  };
}
