import { type Pf2eCharacter } from "@/lib/models";
import { getProficiencyBonus } from "@/lib/models";
import { getCharacterProficiencies } from "@/lib/class-proficiencies";
import { derivePlayerFeatEffects } from "@/lib/feat-mechanics";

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
  return getCharacterProficiencies(character).perception;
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

/**
 * Инициатива по правилам: по умолчанию это бросок Внимания.
 *
 * На листе «Инициатива» была отдельным полем, которое вписывали руками, — и
 * стоило поменять Мудрость или уровень, как число расходилось с Вниманием, по
 * которому на самом деле бросают. «Невероятная инициатива» (+2 к каждому броску
 * инициативы) тоже лежала в наборе черт и никуда не входила.
 *
 * Книга разрешает бросать инициативу и другим навыком — Скрытностью в засаде,
 * Обманом в разговоре, — но это выбор на месте, а не постоянное число листа.
 */
export function initiativeTotal(character: Pf2eCharacter): number {
  return (
    perceptionTotal(character) +
    derivePlayerFeatEffects(character.feats).initiativeFlat
  );
}

/** Расшифровка инициативы: Внимание плюс постоянные бонусы черт. */
export function getInitiativeBreakdown(
  character: Pf2eCharacter,
): PerceptionBreakdown {
  const perception = perceptionTotal(character);
  const feat = derivePlayerFeatEffects(character.feats).initiativeFlat;
  const lines: PerceptionBreakdownLine[] = [
    { label: "Внимание", value: signed(perception) },
  ];
  if (feat !== 0) lines.push({ label: "Черты", value: signed(feat) });
  return {
    formula: feat === 0 ? "бросок Внимания" : "бросок Внимания + черты",
    lines,
    total: String(perception + feat),
  };
}
