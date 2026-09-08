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
 * Внимание по правилам: Мудрость + владение по классу и уровню + предмет.
 *
 * Предметного поля в модели нет, поэтому за предметный бонус принимается
 * превышение вписанного числа над книжной основой: игрок, вписавший «+14» на
 * пятом уровне с экспертным владением и Мудростью 16, получил его от вещи, и
 * отнимать его нельзя. А вот вниз лист не опускается: вписанный ноль при
 * экспертном владении — это не «Внимание 0», это просто незаполненное поле, и
 * раньше расшифровка честно показывала строку «Корректировки −12», объясняя
 * игроку ошибку вместо того, чтобы её не делать.
 */
export function perceptionItemBonus(character: Pf2eCharacter): number {
  const wisMod = abilityMod(character.wisdom);
  const prof = getProficiencyBonus(
    character.level,
    getPerceptionProficiency(character)
  );
  return Math.max(0, character.perception - wisMod - prof);
}

/** Итог внимания: то, что лист показывает и чем бросают. */
export function perceptionTotal(character: Pf2eCharacter): number {
  return (
    abilityMod(character.wisdom) +
    getProficiencyBonus(
      character.level,
      getPerceptionProficiency(character)
    ) +
    perceptionItemBonus(character)
  );
}

/** Расшифровка внимания: строки всегда сходятся с итогом. */
export function getPerceptionBreakdown(
  character: Pf2eCharacter
): PerceptionBreakdown {
  const wisMod = abilityMod(character.wisdom);
  const rank = getPerceptionProficiency(character);
  const prof = getProficiencyBonus(character.level, rank);
  const item = perceptionItemBonus(character);

  const lines: PerceptionBreakdownLine[] = [
    { label: `Мудрость (${signed(wisMod)})`, value: signed(wisMod) },
    {
      label: `Владение (${RANK_LABEL[rank] ?? rank})`,
      value: signed(prof),
    },
    { label: "Предмет", value: signed(item) },
  ];

  return {
    formula: "Мудрость + владение + предмет",
    lines,
    total: String(wisMod + prof + item),
  };
}
