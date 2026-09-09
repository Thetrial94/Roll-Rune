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
  | { kind: "initiativeFlat"; value: number }
  | { kind: "ignoreArmorSpeedPenalty" }
  | { kind: "restHealMultiplier"; value: number }
  | { kind: "untrainedImprovisation" };

/**
 * Реестр постоянных эффектов по id черты. Значения соответствуют текстам черт
 * в приложении (см. lib/feats-data.ts).
 */
export const FEAT_EFFECTS: Record<string, FeatEffect[]> = {
  // Хиты за уровень
  toughness: [{ kind: "hpPerLevel", value: 1 }],
  "mountains-stoutness": [
    { kind: "hpPerLevel", value: 2 },
    { kind: "saveFlat", save: "fortitude", value: 1 },
  ],
  // Скорость
  fleet: [{ kind: "speedFlat", value: 5 }],
  // Дварфийское «Необременённое железо»: штраф скорости от брони не действует.
  "unburdened-iron": [{ kind: "ignoreArmorSpeedPenalty" }],
  // Инициатива. Бонус ситуативный, но действует на каждый бросок инициативы,
  // а значит на листе он такой же постоянный, как владение.
  "incredible-initiative": [{ kind: "initiativeFlat", value: 2 }],
  // «Быстрое восстановление»: от отдыха вдвое больше хитов.
  "fast-recovery": [{ kind: "restHealMultiplier", value: 2 }],
  // Особый случай: необученные навыки получают владение = уровень
  "untrained-improvisation": [{ kind: "untrainedImprovisation" }],
};

// Здесь были записи greater-toughness, legendary-vitality, adreadful,
// craft-mastery, virtuoso и bond-with-nature. Самих черт в наборе нет: их
// убрали при сверке общих и навыковых черт с книгой — в PF2e таких черт не
// существует. Записи остались висеть и ни на что не влияли; тест
// «реестр не ссылается на несуществующие черты» больше не даст этому
// повториться.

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
  /** Постоянный бонус к броскам инициативы. */
  initiativeFlat: number;
  /** Штраф скорости от носимой брони не применяется. */
  ignoreArmorSpeedPenalty: boolean;
  /** Во сколько раз больше хитов даёт ночной отдых. */
  restHealMultiplier: number;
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
    initiativeFlat: 0,
    ignoreArmorSpeedPenalty: false,
    restHealMultiplier: 1,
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
        case "initiativeFlat":
          out.initiativeFlat += e.value;
          break;
        case "ignoreArmorSpeedPenalty":
          out.ignoreArmorSpeedPenalty = true;
          break;
        case "restHealMultiplier":
          out.restHealMultiplier = Math.max(out.restHealMultiplier, e.value);
          break;
      }
    }
  }
  return out;
}

// Здесь была featSkillBonus — обёртка в одну строку над
// derivePlayerFeatEffects().skillBonuses. Её не звал никто: лист и мастер
// повышения берут весь набор эффектов разом, а не по одному навыку.
