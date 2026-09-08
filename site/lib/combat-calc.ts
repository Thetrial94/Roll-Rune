import { findShield } from "@/lib/pf2e-shields";
import type { Pf2eCharacter } from "./models";
import { getProficiencyBonus } from "./models";
import { getClassSaveProficiencies } from "./class-proficiencies";
import { getArmorProficienciesForClass } from "./armor-proficiencies";
import { armorAcBonus, armorCategoryOf, armorDexCap } from "./pf2e-armor";
import type { EquipmentBonuses } from "./combat-stats";
import { derivePlayerFeatEffects } from "./feat-mechanics";

export function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

/** Название трассы владения по категории надетой брони. */
function armorTrackName(armorType: string): string {
  switch (armorCategoryOf(armorType)) {
    case "лёгкая":
      return "Лёгкая броня";
    case "средняя":
      return "Средняя броня";
    case "тяжёлая":
      return "Тяжёлая броня";
    default:
      return "Без брони";
  }
}

/** Ранг конкретной трассы: сохранённый у персонажа либо из таблицы класса. */
function rankForTrack(character: Pf2eCharacter, trackName: string): string {
  const saved =
    character.armorProficiencies && character.armorProficiencies.length > 0
      ? character.armorProficiencies.find((p) => p.name === trackName)
      : undefined;
  if (saved) return saved.proficiencyLevel;
  const table = getArmorProficienciesForClass(
    character.characterClass,
    character.level,
    character.classChoices,
  );
  return (
    table.find((p) => p.name === trackName)?.proficiencyLevel ?? "untrained"
  );
}

/**
 * Ранг владения защитой, применимый к надетой броне: для доспеха — его
 * категория (лёгкая/средняя/тяжёлая), без доспеха — трасса «Без брони».
 */
export function getArmorProficiencyRank(character: Pf2eCharacter): string {
  return rankForTrack(character, armorTrackName(character.armorType ?? ""));
}

/** Бонус владения бронёй = бонус владения для ранга и уровня персонажа. */
export function getArmorProficiencyBonus(character: Pf2eCharacter): number {
  return getProficiencyBonus(
    character.level,
    getArmorProficiencyRank(character)
  );
}

/**
 * Базовый бонус предмета к КД от самого доспеха (без учёта рун усиления),
 * берётся из таблицы брони Core Rulebook (см. pf2e-armor.ts).
 */
export function getArmorBaseItemBonus(armorType: string): number {
  return armorAcBonus(armorType ?? "");
}

/**
 * Вклад Ловкости в КД с учётом предела Ловкости брони (Dex cap): берётся
 * меньшее из модификатора Ловкости и предела доспеха. Без доспеха предела нет.
 */
export function getDexAcContribution(character: Pf2eCharacter): number {
  const dexMod = abilityMod(character.dexterity);
  const cap = armorDexCap(character.armorType ?? "");
  return cap === null ? dexMod : Math.min(dexMod, cap);
}

/**
 * Итоговый КД по правилам PF2e:
 * 10 (база) + бонус владения бронёй + Ловкость (с учётом предела брони) + щит +
 * бонусы предмета (включая базовый бонус доспеха и руны усиления). runeBonus —
 * бонус рун усиления к КД (положительное число).
 */
/**
 * Вклад щита в КД. Сломанный щит бонуса не даёт — это прямое правило, а не
 * трактовка: щит с ОЗ на пороге поломки и ниже перестаёт работать, пока его не
 * починят.
 */
export function shieldAcContribution(character: Pf2eCharacter): number {
  const bonus = character.acShield ?? 0;
  if (bonus === 0) return 0;
  // Щит защищает только поднятым: это действие «Поднять щит», и держится оно
  // до начала следующего хода. Раньше бонус входил в КД всегда — щит за
  // спиной прикрывал не хуже поднятого.
  if (!character.shieldRaised) return 0;
  const shield = findShield(character.shield);
  if (!shield) return bonus;
  const hp = character.shieldHp ?? shield.hp;
  return hp <= shield.brokenThreshold ? 0 : bonus;
}

/**
 * Вклад укрытия в КД.
 *
 * «Укрыться» — действие: прижаться к стене или нырнуть за препятствие. Обычное
 * укрытие даёт +2 обстоятельственных к КД. Башенный щит для того и нужен: с
 * поднятым башенным щитом укрытие становится большим, и бонус растёт до +4.
 * Сломанный щит не в счёт — он и обычного бонуса к КД не даёт.
 */
export function coverAcContribution(character: Pf2eCharacter): number {
  if (!character.takingCover) return 0;
  const shield = findShield(character.shield);
  if (!shield?.coverAcBonus) return 2;
  if (!character.shieldRaised) return 2;
  const hp = character.shieldHp ?? shield.hp;
  if (hp <= shield.brokenThreshold) return 2;
  return shield.coverAcBonus;
}

export function computeAc(character: Pf2eCharacter, runeBonus: number): number {
  return (
    10 +
    getArmorProficiencyBonus(character) +
    getDexAcContribution(character) +
    shieldAcContribution(character) +
    coverAcContribution(character) +
    (character.acBonus ?? 0) +
    getArmorBaseItemBonus(character.armorType ?? "") +
    (runeBonus ?? 0)
  );
}

/** Ранг владения восприятием по классу и уровню. */
export function getPerceptionRank(character: Pf2eCharacter): string {
  return getClassSaveProficiencies(
    character.characterClass,
    character.level,
    character.classChoices,
  ).perception;
}

/** Внимание (Perception) = модификатор Мудрости + бонус владения + предмет. */
export function computePerception(
  character: Pf2eCharacter,
  itemBonus = 0
): number {
  return (
    abilityMod(character.wisdom) +
    getProficiencyBonus(character.level, getPerceptionRank(character)) +
    itemBonus
  );
}

/** Ранг владения спасброском по классу и уровню. */
export function getSaveRank(
  character: Pf2eCharacter,
  key: "fortitude" | "reflex" | "will"
): string {
  return getClassSaveProficiencies(
    character.characterClass,
    character.level,
    character.classChoices,
  )[key];
}

const SAVE_ABILITY: Record<
  "fortitude" | "reflex" | "will",
  keyof Pf2eCharacter
> = {
  fortitude: "constitution",
  reflex: "dexterity",
  will: "wisdom",
};

/** Слагаемые спасброска — те же, что показывает подсказка на листе. */
export interface SaveBreakdown {
  /** Модификатор характеристики: Тел, Лвк или Мдр. */
  ability: number;
  /** Ранг владения по классу и уровню. */
  rank: string;
  /** Бонус владения: ранг плюс уровень. */
  proficiency: number;
  /** Предметный бонус с листа. */
  item: number;
  /** Временный бонус с листа. */
  temp: number;
  /** Руны надетой брони. */
  rune: number;
  /** Постоянные бонусы черт. */
  feat: number;
  total: number;
}

/**
 * Спасбросок целиком: модификатор характеристики, владение по классу и
 * уровню, предметный и временный бонусы с листа, руны брони и постоянные
 * бонусы черт.
 *
 * Раньше итог хранился на листе полем `fortitude` и складывался вручную при
 * редактировании, а `computeSave` был написан и не вызывался ниоткуда. Из-за
 * этого одно и то же число расходилось по четырём местам: лист нового
 * персонажа показывал «Стойкость 0» при экспертном владении, бонусы черт
 * учитывались только в просмотре, а выгрузка в PDF и карточка на главной не
 * знали и о них. Считает теперь одна эта функция, и все её зовут.
 */
export function saveBreakdown(
  character: Pf2eCharacter,
  key: "fortitude" | "reflex" | "will",
  bonuses?: EquipmentBonuses
): SaveBreakdown {
  const rank = getSaveRank(character, key);
  const parts = {
    ability: abilityMod(character[SAVE_ABILITY[key]] as number),
    rank,
    proficiency: getProficiencyBonus(character.level, rank),
    item: (character[`${key}Item` as keyof Pf2eCharacter] as number) ?? 0,
    temp: (character[`${key}Temp` as keyof Pf2eCharacter] as number) ?? 0,
    rune: bonuses?.[key] ?? 0,
    feat: derivePlayerFeatEffects(character.feats).saveBonuses[key],
  };
  return {
    ...parts,
    total:
      parts.ability +
      parts.proficiency +
      parts.item +
      parts.temp +
      parts.rune +
      parts.feat,
  };
}

/** Итог спасброска. Слагаемые — в `saveBreakdown`. */
export function computeSave(
  character: Pf2eCharacter,
  key: "fortitude" | "reflex" | "will",
  bonuses?: EquipmentBonuses
): number {
  return saveBreakdown(character, key, bonuses).total;
}
