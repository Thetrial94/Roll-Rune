import { type Pf2eCharacter } from "@/lib/models";
import { getProficiencyBonus } from "@/lib/models";
import { getClassSaveProficiencies } from "@/lib/class-proficiencies";

export interface PerceptionBreakdownLine {
  label: string;
  value: string;
}

export interface PerceptionBreakdown {
  formula: string;
  lines: PerceptionBreakdownLine[];
  total: string;
}

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

const signed = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

const RANK_LABEL: Record<string, string> = {
  untrained: "нет владения",
  trained: "изучено",
  expert: "эксперт",
  master: "мастер",
  legendary: "легенда",
};

export function getPerceptionProficiency(character: Pf2eCharacter): string {
  const cls = character.characterClass.toLowerCase();
  const profs = getClassSaveProficiencies(
    cls,
    character.level,
    character.classChoices,
  );
  return profs.perception;
}

/**
 * Строит расшифровку внимания (perception) так, чтобы сумма строк всегда
 * сходилась с фактическим значением character.perception, а бонус предмета
 * никогда не был отрицательным (если это не штраф от брони, которого в этой
 * модели нет). Приложение не имеет механики бонуса предмета к вниманию, поэтому
 * «Предмет» по умолчанию равен 0; любое расхождение хранимой суммы с
 * (Мудрость + владение) выносится отдельной строкой «Корректировки».
 */
export function getPerceptionBreakdown(
  character: Pf2eCharacter
): PerceptionBreakdown {
  const wisMod = abilityMod(character.wisdom);
  const rank = getPerceptionProficiency(character);
  const prof = getProficiencyBonus(character.level, rank);

  const residual = character.perception - wisMod - prof;
  const item = Math.max(0, residual);

  const lines: PerceptionBreakdownLine[] = [
    { label: `Мудрость (${signed(wisMod)})`, value: signed(wisMod) },
    {
      label: `Владение (${RANK_LABEL[rank] ?? rank})`,
      value: signed(prof),
    },
    { label: "Предмет", value: signed(item) },
  ];

  if (residual < 0) {
    lines.push({ label: "Корректировки", value: signed(residual) });
  }

  return {
    formula: "Мудрость + владение + предмет",
    lines,
    total: String(character.perception),
  };
}
