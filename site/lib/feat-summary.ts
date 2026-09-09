/**
 * «Что эта черта делает с числами» — единый источник для мастера повышения,
 * листа персонажа и редактирования.
 *
 * Считать эффект черты из её текста нельзя: текст написан для человека, а
 * числа берутся из реестра постоянных эффектов (`feat-mechanics.ts`) и из
 * разбора помеченных тегами полей (`feat-effects.ts`). Здесь эти два источника
 * сводятся в список строк, пригодный для показа.
 *
 * Честность важнее полноты: у большинства черт PF2e постоянного числового
 * эффекта нет вовсе — они работают по ситуации, за действие или по триггеру.
 * Для таких черт возвращается пустой список, и интерфейс говорит об этом прямо,
 * а не выдумывает несуществующую прибавку.
 */

import type { Feat } from "./feats-data";
import { FEAT_EFFECTS } from "./feat-mechanics";
import { CANNY_ACUMEN_FEAT_ID } from "./class-proficiencies";
import { parseFeatEffects } from "./feat-effects";
import type { Pf2eCharacter } from "./models";

export interface FeatNumericLine {
  /** Что меняется: «Хиты», «Скорость», «Навык Запугивание». */
  label: string;
  /** Насколько: «+1 за уровень», «+5 футов», «+2». */
  value: string;
  /**
   * Что это даёт именно этому персонажу: «на 5 уровне это +5 хитов».
   * Есть только когда персонаж передан и пересчёт осмыслен.
   */
  forCharacter?: string;
}

const SAVE_LABELS: Record<string, string> = {
  fortitude: "Спасбросок Стойкости",
  reflex: "Спасбросок Реакции",
  will: "Спасбросок Воли",
};

function plusMinus(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

/**
 * Постоянные числовые эффекты черты. Реестр главнее разбора текста: если черта
 * описана в реестре, её числа выверены руками, а разбор текста — эвристика.
 */
export function featNumericEffects(
  feat: Feat,
  character?: Pick<Pf2eCharacter, "level" | "speed" | "hpMax"> | null
): FeatNumericLine[] {
  const lines: FeatNumericLine[] = [];
  const level = character?.level ?? 0;

  // «Острый ум» описывать реестром нельзя: что именно он поднимает, решает
  // игрок при взятии. Но и молчать о нём нечестно — эксперт даёт +2 сразу.
  if (feat.id === CANNY_ACUMEN_FEAT_ID) {
    lines.push({
      label: "Выбранная защита",
      value: "эксперт, с 17 уровня мастер",
      forCharacter:
        level > 0
          ? level >= 17
            ? "мастер — это +6 к уровню вместо +2"
            : "эксперт — это +4 к уровню вместо +2"
          : undefined,
    });
  }

  for (const effect of FEAT_EFFECTS[feat.id] ?? []) {
    switch (effect.kind) {
      case "hpPerLevel":
        lines.push({
          label: "Хиты",
          value: `${plusMinus(effect.value)} за уровень`,
          forCharacter:
            level > 0
              ? `на ${level} уровне это ${plusMinus(effect.value * level)} к максимуму` +
                (character?.hpMax
                  ? ` (станет ${character.hpMax + effect.value * level})`
                  : "")
              : undefined,
        });
        break;
      case "speedFlat":
        lines.push({
          label: "Скорость",
          value: `${plusMinus(effect.value)} футов`,
          forCharacter: character?.speed
            ? `станет ${character.speed + effect.value} футов`
            : undefined,
        });
        break;
      case "skillFlat":
        lines.push({
          label: `Навык «${effect.skill}»`,
          value: plusMinus(effect.value),
        });
        break;
      case "saveFlat":
        lines.push({
          label: SAVE_LABELS[effect.save] ?? effect.save,
          value: plusMinus(effect.value),
        });
        break;
      case "initiativeFlat":
        lines.push({
          label: "Инициатива",
          value: plusMinus(effect.value),
        });
        break;
      case "ignoreArmorSpeedPenalty":
        lines.push({
          label: "Скорость",
          value: "штраф от носимой брони не действует",
          forCharacter: character?.speed
            ? `в любой броне остаётся ${character.speed} футов`
            : undefined,
        });
        break;
      case "restHealMultiplier":
        lines.push({
          label: "Отдых",
          value: `лечение за ночь ×${effect.value}`,
        });
        break;
      case "untrainedImprovisation":
        lines.push({
          label: "Необученные навыки",
          value: "бонус владения = половина уровня, с 7-го — уровень",
          forCharacter:
            level > 0
              ? `сейчас это ${plusMinus(level >= 7 ? level : Math.floor(level / 2))} вместо 0`
              : undefined,
        });
        break;
    }
  }

  // Разбор помеченных тегами полей: чувства, сопротивления, языки. Эти вещи в
  // реестре не описываются — они не числа на листе, а записи в полях.
  const parsed = parseFeatEffects(feat.effect ?? "", feat.tags ?? []);
  const knownFromRegistry = new Set(lines.map((l) => l.label));

  if (parsed.hpBonus > 0 && !knownFromRegistry.has("Хиты")) {
    lines.push({
      label: "Хиты",
      value: `${plusMinus(parsed.hpBonus)} за уровень`,
      forCharacter:
        level > 0
          ? `на ${level} уровне это ${plusMinus(parsed.hpBonus * level)} к максимуму`
          : undefined,
    });
  }
  if (parsed.speedBonus > 0 && !knownFromRegistry.has("Скорость")) {
    lines.push({
      label: "Скорость",
      value: `${plusMinus(parsed.speedBonus)} футов`,
      forCharacter: character?.speed
        ? `станет ${character.speed + parsed.speedBonus} футов`
        : undefined,
    });
  }
  for (const sense of parsed.senses) {
    lines.push({ label: "Чувства", value: sense });
  }
  for (const res of parsed.resistances) {
    lines.push({ label: "Сопротивление", value: res });
  }
  for (const imm of parsed.immunities) {
    lines.push({ label: "Иммунитет", value: imm });
  }
  for (const lang of parsed.languages) {
    lines.push({ label: "Язык", value: lang });
  }

  return lines;
}

/**
 * Почему у черты нет постоянных чисел. Возвращается вместо пустого списка,
 * чтобы игрок понимал: это не пробел в данных, а свойство самой черты.
 */
export function featWithoutNumbersReason(feat: Feat): string {
  const tags = feat.tags ?? [];
  if (tags.includes("action") || tags.includes("activity")) {
    return "Работает как действие: числа зависят от броска и цели.";
  }
  if (tags.includes("reaction")) {
    return "Срабатывает реакцией по триггеру, постоянной прибавки не даёт.";
  }
  if (tags.includes("situational") || tags.includes("conditional")) {
    return "Действует в определённых обстоятельствах, а не всегда.";
  }
  return "Постоянной прибавки к числам листа не даёт — применяется по ситуации.";
}

/** Есть ли у черты хоть один постоянный числовой эффект. */
export function featHasNumbers(feat: Feat): boolean {
  return featNumericEffects(feat).length > 0;
}
