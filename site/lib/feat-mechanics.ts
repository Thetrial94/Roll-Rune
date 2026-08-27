/**
 * Постоянные (always-on) эффекты черт, которые должны автоматически влиять на
 * числа листа персонажа при получении черты.
 *
 * Здесь только те черты, чей эффект действует ПОСТОЯННО и без условий. Черты с
 * ситуативными бонусами (к конкретному действию, «против» чего-то, по триггеру,
 * за действие/реакцию, раз в день) сюда НЕ входят — они применяются игроком по
 * ситуации и представлены описанием черты, а не постоянным числом на листе.
 *
 * Классификация выполнена по всем чертам с механическими тегами
 * (skill_bonus, save_bonus, hp_bonus, speed_bonus и т.п.).
 */
import type { Pf2eCharacter } from "./models";

export type FeatEffect =
  | { kind: "hpPerLevel"; value: number }
  | { kind: "speedFlat"; value: number }
  | { kind: "skillFlat"; skill: string; value: number }
  | { kind: "saveFlat"; save: "fortitude" | "reflex" | "will"; value: number }
  | { kind: "untrainedImprovisation" };

/**
 * Реестр постоянных эффектов по id черты. Значения соответствуют текстам черт
 * в приложении (см. lib/feats-data.ts).
 */
export const FEAT_EFFECTS: Record<string, FeatEffect[]> = {
  // Хиты за уровень
  toughness: [{ kind: "hpPerLevel", value: 1 }],
  "greater-toughness": [{ kind: "hpPerLevel", value: 2 }],
  "legendary-vitality": [{ kind: "hpPerLevel", value: 5 }],
  "mountains-stoutness": [
    { kind: "hpPerLevel", value: 2 },
    { kind: "saveFlat", save: "fortitude", value: 1 },
  ],
  // Скорость
  fleet: [{ kind: "speedFlat", value: 5 }],
  // Навыки — постоянный бонус ко всему навыку
  adreadful: [{ kind: "skillFlat", skill: "Запугивание", value: 2 }],
  "craft-mastery": [{ kind: "skillFlat", skill: "Изготовление", value: 2 }],
  virtuoso: [{ kind: "skillFlat", skill: "Спектакль", value: 2 }],
  "bond-with-nature": [{ kind: "skillFlat", skill: "Природа", value: 2 }],
  // Особый случай: необученные навыки получают владение = уровень
  "untrained-improvisation": [{ kind: "untrainedImprovisation" }],
};

export interface DerivedFeatEffects {
  /** Постоянный бонус к целому навыку по имени. */
  skillBonuses: Record<string, number>;
  /** Постоянный бонус к спасброску. */
  saveBonuses: { fortitude: number; reflex: number; will: number };
  /** Есть ли «Импровизация без обучения». */
  untrainedImprovisation: boolean;
  /** Бонус хитов за уровень (обрабатывается через featHpBonus мастера). */
  hpPerLevel: number;
  /** Бонус к скорости в футах (обрабатывается через featSpeedBonus мастера). */
  speedFlat: number;
}

/** Сводит все постоянные эффекты выбранных черт в один объект. */
export function derivePlayerFeatEffects(
  feats: string[] | undefined
): DerivedFeatEffects {
  const out: DerivedFeatEffects = {
    skillBonuses: {},
    saveBonuses: { fortitude: 0, reflex: 0, will: 0 },
    untrainedImprovisation: false,
    hpPerLevel: 0,
    speedFlat: 0,
  };
  for (const id of feats ?? []) {
    const effects = FEAT_EFFECTS[id];
    if (!effects) continue;
    for (const e of effects) {
      switch (e.kind) {
        case "skillFlat":
          out.skillBonuses[e.skill] =
            (out.skillBonuses[e.skill] ?? 0) + e.value;
          break;
        case "saveFlat":
          out.saveBonuses[e.save] += e.value;
          break;
        case "untrainedImprovisation":
          out.untrainedImprovisation = true;
          break;
        case "hpPerLevel":
          out.hpPerLevel += e.value;
          break;
        case "speedFlat":
          out.speedFlat += e.value;
          break;
      }
    }
  }
  return out;
}

/** Удобный помощник: постоянный бонус черт к конкретному навыку. */
export function featSkillBonus(
  character: Pick<Pf2eCharacter, "feats">,
  skillName: string
): number {
  return derivePlayerFeatEffects(character.feats).skillBonuses[skillName] ?? 0;
}
