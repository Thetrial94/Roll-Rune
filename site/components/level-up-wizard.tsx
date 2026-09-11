"use client";

import { useState, useMemo, useCallback } from "react";
import {
  ArrowUp,
  ArrowRight,
  Check,
  Sparkles,
  Zap,
  Sword,
  Loader2,
  Shield,
  Heart,
  Users,
  Search,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { matchesAxis } from "@/lib/alignment";
import { findDeityByName } from "@/lib/deities-data";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import type { Pf2eCharacter, Pf2eSkill } from "@/lib/models";
import {
  classFeatsByClass,
  raceFeatsByRace,
  classFeaturesByClass,
  classHpByClass,
  ancestryHpByHeritage,
  classProficiencies,
  heritageToRaceName,
  generalFeats,
  skillFeats,
  type Feat,
} from "@/lib/feats-data";
import { computeSkillTotal, getProficiencyBonus } from "@/lib/models";
import {
  getWeaponProficienciesForClass,
  WEAPON_PROFICIENCY_FEAT_ID,
  mergeWeaponProficiencies,
} from "@/lib/weapon-proficiencies";
import {
  getArmorProficienciesForClass,
  mergeArmorProficiencies,
} from "@/lib/armor-proficiencies";
import {
  getClassSaveProficiencies,
  ACUMEN_TRACK_LABELS,
  CANNY_ACUMEN_FEAT_ID,
  type AcumenTrack,
} from "@/lib/class-proficiencies";
import { ancestryBoosts } from "@/lib/ancestry-boosts";
import { FeatDetails } from "@/components/feat-details";
import { featKeysFor, splitAncestry } from "@/lib/ancestries";
import { computeAc, computeSave } from "@/lib/combat-calc";
import { perceptionTotal } from "@/lib/perception-breakdown";
import { getWeaponProficiencyRank } from "@/lib/attack-utils";
import { weaponUsesFinesse } from "@/lib/pf2e-weapons";
import {
  abilityLabel,
  choicesForFeatures,
  describeChoice,
  combinedEffects,
  optionById,
  registerClassChoices,
  weaponGroupChoice,
  type ClassChoice,
} from "@/lib/class-choices";
import { ALL_WEAPONS, WEAPON_GROUPS } from "@/lib/pf2e-weapons";
import { isRepeatable, nextFeatId } from "@/lib/repeatable-feats";
import {
  RANK_ORDER,
  TRADITION_SKILL,
  TRADITION_SKILLS,
  featRequirement,
} from "@/lib/feat-prerequisites";

// Группы оружия живут в справочнике оружия, а выбор воина — в справочнике
// выборов; связываем их здесь, чтобы ни один справочник не знал о другом.
registerClassChoices([weaponGroupChoice(WEAPON_GROUPS)]);
import {
  companionTypes,
  familiarTypes,
  companionAc,
  companionAttackLine,
  companionHp,
} from "@/lib/companion-data";
import {
  getSpellsForFeat,
  getFocusSpellsByClass,
  isFocusGrantingFeature,
  getFocusCountForFeature,
  getSpellById,
  getFocusSpellById,
} from "@/lib/spells-data";
import { applyFeatEffects, parseFeatEffects } from "@/lib/feat-effects";
import { getClassPlayTip } from "@/lib/class-tips-data";
import { formatValidationDetails } from "@/lib/validation";
import {
  grantsExtraClassFeat,
  grantsNaturalSkill,
  grantsTerrain,
  TERRAIN_EXPERTISE_FEAT_ID,
  TERRAIN_OPTIONS,
  PREY_OPTIONS,
} from "@/lib/feats-data-extended";

const ABILITIES = [
  { key: "strength", label: "СИЛ", short: "сил" },
  { key: "dexterity", label: "ЛОВ", short: "лов" },
  { key: "constitution", label: "ТЕЛ", short: "тел" },
  { key: "intelligence", label: "ИНТ", short: "инт" },
  { key: "wisdom", label: "МУД", short: "муд" },
  { key: "charisma", label: "ХАР", short: "хар" },
] as const;

const PROFICIENCY_RANK_ORDER = [
  "untrained",
  "trained",
  "expert",
  "master",
  "legendary",
] as const;

type ProficiencyRank = (typeof PROFICIENCY_RANK_ORDER)[number];

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

function getProficiencyRankIndex(rank: string): number {
  return PROFICIENCY_RANK_ORDER.indexOf(rank as ProficiencyRank);
}

const EVEN_LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];

function getAncestryFeatEffects(
  character: Pf2eCharacter,
  ancestryFeatId: string | null,
  availableAncestryFeats: Feat[]
): Pick<
  Pf2eCharacter,
  "senses" | "resistances" | "immunities" | "languages"
> & {
  hpBonus: number;
  speedBonus: number;
} {
  if (!ancestryFeatId) {
    return {
      senses: character.senses,
      resistances: character.resistances,
      immunities: character.immunities,
      languages: character.languages,
      hpBonus: 0,
      speedBonus: 0,
    };
  }
  const feat = availableAncestryFeats.find((f) => f.id === ancestryFeatId);
  if (!feat) {
    return {
      senses: character.senses,
      resistances: character.resistances,
      immunities: character.immunities,
      languages: character.languages,
      hpBonus: 0,
      speedBonus: 0,
    };
  }
  return applyFeatEffects(character, feat.effect, feat.tags);
}

const PROFICIENCY_LABELS: Record<string, string> = {
  untrained: "Неизучено",
  trained: "Изучено",
  expert: "Эксперт",
  master: "Мастер",
  legendary: "Легенда",
};

const ABILITY_BOOST_LEVELS = [1, 5, 10, 15, 20];
const ANCESTRY_FEAT_LEVELS = [1, 5, 9, 13, 17];
const GENERAL_FEAT_LEVELS = [3, 7, 11, 15, 19];

const FIRST_LEVEL_BOOST_STEP_LABELS = [
  "Происхождение",
  "Предыстория",
  "Класс",
  "Свободные повышения",
];

const CLASS_KEY_ABILITY: Record<string, string[]> = {
  следопыт: ["strength", "dexterity"],
  воин: ["strength", "dexterity"],
  монах: ["strength", "dexterity"],
  волшебник: ["intelligence"],
  плут: ["dexterity"],
  жрец: ["wisdom"],
  чемпион: ["strength", "dexterity"],
  варвар: ["strength"],
  бард: ["charisma"],
  чародей: ["charisma"],
  друид: ["wisdom"],
};

// Классы, получающие классовый талант уже на 1 уровне (PF2e: боевые классы).
// Заклинатели (бард, волшебник, друид, жрец, чародей) первый классовый талант
// получают только на 2 уровне.
const CLASSES_WITH_LEVEL1_CLASS_FEAT = [
  "варвар",
  "воин",
  "монах",
  "чемпион",
  "плут",
  "следопыт",
];

interface LevelUpWizardProps {
  character: Pf2eCharacter;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLevelUpComplete: () => void;
}

interface StepDef {
  id: string;
  title: string;
  description: string;
  applicable: boolean;
  interactive: boolean;
}

// Число стартовых изученных навыков по классу (+ мод. Интеллекта), PF2e CRB.
const CLASS_SKILL_COUNT: Record<string, number> = {
  волшебник: 2,
  жрец: 2,
  друид: 2,
  чародей: 2,
  чемпион: 2,
  воин: 3,
  варвар: 3,
  бард: 4,
  монах: 4,
  следопыт: 4,
  плут: 7,
};

function baseSkillCountForClass(className: string): number {
  return CLASS_SKILL_COUNT[className.toLowerCase()] ?? 4;
}

const ARMOR_RANK_ORDER: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

/** Наибольший ранг владения носимой бронёй (лёгкая/средняя/тяжёлая) у класса. */
function getClassArmorProficiency(
  className: string,
  level: number,
  choices?: Record<string, string> | null,
  feats?: string[] | null,
): ProficiencyRank {
  const profs = getArmorProficienciesForClass(className, level, choices, feats);
  const worn = ["Лёгкая броня", "Средняя броня", "Тяжёлая броня"];
  let best: ProficiencyRank = "untrained";
  for (const p of profs) {
    if (
      worn.includes(p.name) &&
      ARMOR_RANK_ORDER[p.proficiencyLevel] > ARMOR_RANK_ORDER[best]
    ) {
      best = p.proficiencyLevel as ProficiencyRank;
    }
  }
  return best;
}

function abilityBoostDelta(val: number): number {
  return val >= 18 ? 1 : 2;
}

const REQUIRED_RING_CLASS =
  "ring-2 ring-destructive/70 border-destructive/70 rounded-lg";


/**
 * Записать выбор и убрать те, что от него зависели.
 *
 * Изобретатель мог выбрать инновацию-броню, взять к ней модификацию брони, а
 * потом передумать и построить конструкт: модификация брони при этом осталась
 * бы записанной, хотя такой инновации у него больше нет.
 */
function pickChoice(
  prev: Record<string, string>,
  key: string,
  optionId: string,
): Record<string, string> {
  const next = { ...prev, [key]: optionId };
  for (const [otherKey, otherId] of Object.entries(next)) {
    if (otherKey === key) continue;
    const described = describeChoice(otherKey, otherId);
    const requires = described?.option.requires;
    if (!requires) continue;
    // Условий может быть несколько (третий путь монаха: первый путь ИЛИ второй)
    // — вариант остаётся, пока выполняется хотя бы одно.
    const list = Array.isArray(requires) ? requires : [requires];
    if (
      list.some((r) => r.key === key) &&
      !list.some((r) => r.options.includes(next[r.key]))
    ) {
      delete next[otherKey];
    }
  }
  return next;
}

export function LevelUpWizard({
  character,
  open,
  onOpenChange,
  onLevelUpComplete,
}: LevelUpWizardProps) {
  const newLevel = character.level + 1;
  const isFirstLevel = character.level === 0;
  const className = character.characterClass.toLowerCase();
  // Народ и наследие разводятся: у персонажа, заведённого по старой схеме,
  // в поле народа может лежать наследие (полуэльф, тифлинг). Хиты предка и
  // повышения берутся у народа, а не у наследия.
  const { ancestry: ancestryName } = splitAncestry(character);
  const heritage = ancestryName.toLowerCase();
  const classHp = classHpByClass[className] ?? 10;
  const ancestryHp = ancestryHpByHeritage[heritage] ?? 8;
  const classProf = classProficiencies[className] ?? "Простое оружие";
  const [stepIndex, setStepIndex] = useState(0);
  const [abilityBoosts, setAbilityBoosts] = useState<string[]>([]);
  const [ancestryFeatId, setAncestryFeatId] = useState<string | null>(null);
  const [ambitionFeatId, setAmbitionFeatId] = useState<string | null>(null);
  const [naturalSkillIdx, setNaturalSkillIdx] = useState<number | null>(null);
  const [classFeatId, setClassFeatId] = useState<string | null>(null);
  const [skillFeatId, setSkillFeatId] = useState<string | null>(null);
  const [generalFeatId, setGeneralFeatId] = useState<string | null>(null);
  const [featSearch, setFeatSearch] = useState("");
  const [skillIncreaseIdx, setSkillIncreaseIdx] = useState<number | null>(null);
  const [initialSkillIndices, setInitialSkillIndices] = useState<number[]>([]);
  // Выбор внутри классовых особенностей: ключ выбора → идентификатор варианта.
  const [classChoiceIds, setClassChoiceIds] = useState<Record<string, string>>(
    {},
  );
  const [selectedSpellIds, setSelectedSpellIds] = useState<string[]>([]);
  const [selectedFocusIds, setSelectedFocusIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [companionId, setCompanionId] = useState<string | null>(null);
  const [familiarId, setFamiliarId] = useState<string | null>(null);
  const [terrainId, setTerrainId] = useState<string | null>(null);
  // «Острый ум» просит выбрать защиту: без выбора черта — пустая строка списка.
  const [acumenTrack, setAcumenTrack] = useState<AcumenTrack | null>(null);
  /** Продвинутое оружие, выбранное третьим взятием «Владения оружием». */
  const [advancedWeapon, setAdvancedWeapon] = useState<string | null>(null);
  // Местность по книге или вид добычи по домашнему правилу мастера.
  const [terrainKind, setTerrainKind] = useState<"terrain" | "prey">("terrain");
  const [terrainSourceName, setTerrainSourceName] = useState<string | null>(
    null
  );
  // Повышения и недостаток от происхождения: у большинства народов два
  // фиксированных повышения плюс одно свободное, у человека — два свободных.
  const ancestry = useMemo(() => ancestryBoosts(heritage), [heritage]);
  const [firstLevelBoostSets, setFirstLevelBoostSets] = useState<string[][]>(
    () => [[...ancestry.fixed], [], [], []]
  );
  const [firstLevelBoostStep, setFirstLevelBoostStep] = useState(0);
  const [backgroundForcedBoost, setBackgroundForcedBoost] = useState<
    string | null
  >(null);
  const [classKeyAbility, setClassKeyAbility] = useState<string | null>(null);

  const reset = useCallback(() => {
    setStepIndex(0);
    setAbilityBoosts([]);
    setAncestryFeatId(null);
    setAmbitionFeatId(null);
    setNaturalSkillIdx(null);
    setClassFeatId(null);
    setSkillFeatId(null);
    setGeneralFeatId(null);
    setSkillIncreaseIdx(null);
    setInitialSkillIndices([]);
    setClassChoiceIds({});
    setSelectedSpellIds([]);
    setSelectedFocusIds([]);
    setCompanionId(null);
    setFamiliarId(null);
    setTerrainId(null);
    setTerrainSourceName(null);
    setFirstLevelBoostSets([[...ancestry.fixed], [], [], []]);
    setFirstLevelBoostStep(0);
    setBackgroundForcedBoost(null);
    setClassKeyAbility(null);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ancestry.fixed.join(",")]);

  const activeSteps: StepDef[] = useMemo(() => {
    // Муза барда, доктрина жреца, наследие чародея, инстинкт варвара — всё это
    // классовые особенности: их выдаёт шаг «Классовые особенности» из
    // `lib/class-choices.ts`. Отдельного шага «выбор класса» здесь больше нет.
    //
    // Он был: шаг «Выбор покровителя», который показывался, если класс зовётся
    // «колдун». Такого класса в приложении нет — есть чародей, — поэтому шаг не
    // срабатывал ни разу, а четыре покровителя, которые он предлагал, были не
    // из книги: в PF2e покровители принадлежат ведьме, а ведьмы у нас нет.
    const steps: StepDef[] = [
      {
        id: "level",
        title: "Уровень",
        description: `Уровень ${character.level} → ${newLevel}`,
        applicable: true,
        interactive: false,
      },
      {
        id: "ability-boosts",
        title: isFirstLevel
          ? `Повышение характеристик: ${FIRST_LEVEL_BOOST_STEP_LABELS[firstLevelBoostStep]}`
          : "Повышение характеристик",
        description: isFirstLevel
          ? `Набор ${firstLevelBoostStep + 1}/4: ${FIRST_LEVEL_BOOST_STEP_LABELS[firstLevelBoostStep]}`
          : "Выберите 4 разные характеристики для усиления (+2 до 17, +1 с 18+)",
        applicable: isFirstLevel || ABILITY_BOOST_LEVELS.includes(newLevel),
        interactive: true,
      },
      {
        id: "ancestry-feat",
        title: "Родовой талант",
        description: `Выберите родовой талант ${heritage}`,
        applicable: ANCESTRY_FEAT_LEVELS.includes(newLevel),
        interactive: true,
      },
      {
        id: "initial-skills",
        title: "Начальные навыки",
        description: `Выберите начальные изученные навыки ${className}`,
        applicable: isFirstLevel,
        interactive: true,
      },
      {
        id: "class-features",
        title: "Классовые особенности",
        description: `Автоматические особенности ${className} (${newLevel} ур.)`,
        applicable: true,
        // Большинство особенностей выдаётся молча, но часть требует выбора:
        // тип божественного союзника у чемпиона, фокусные заклинания у
        // заклинателей. Шаг был помечен неинтерактивным, из-за чего проверки
        // ниже (canProceed и stepMissing) до него не доходили и игрок проходил
        // мимо обязательного выбора. Когда выбирать нечего, обе проверки
        // пропускают шаг сами.
        interactive: true,
      },
      {
        id: "class-feat",
        title: "Классовый талант",
        description: `Выберите классовый талант ${className}`,
        applicable:
          (isFirstLevel &&
            CLASSES_WITH_LEVEL1_CLASS_FEAT.includes(className)) ||
          (!isFirstLevel && EVEN_LEVELS.includes(newLevel)),
        interactive: true,
      },
      {
        id: "skill-feat",
        title: "Талант навыка",
        description: "Выберите талант навыка",
        // Плут получает талант навыка на каждом уровне (а не только на чётных).
        applicable:
          EVEN_LEVELS.includes(newLevel) ||
          (className === "плут" && newLevel % 2 === 1),
        interactive: true,
      },
      {
        id: "general-feat",
        title: "Общий талант",
        description: "Выберите общий талант",
        applicable: GENERAL_FEAT_LEVELS.includes(newLevel),
        interactive: true,
      },
      {
        id: "skill-increase",
        title: "Повышение навыка",
        description:
          "Повысьте уровень владения навыком (с учётом ограничений по рангу)",
        // Плут повышает навык на каждом уровне со 2-го (у остальных — нечётные с 3-го).
        applicable:
          (newLevel % 2 === 1 && newLevel > 1) ||
          (className === "плут" && newLevel >= 2),
        interactive: true,
      },
      {
        id: "proficiencies",
        title: "Владения",
        description: isFirstLevel
          ? `Начальные владения ${className}`
          : "Обновление владений по таблице класса",
        applicable: true,
        interactive: false,
      },
      {
        id: "hp",
        title: "Хиты",
        description: isFirstLevel
          ? "Стартовые хиты (происхождение + класс + ТЕЛ)"
          : `Хиты: +10 + модификатор ТЕЛ (+${abilityMod(character.constitution)})`,
        applicable: true,
        interactive: false,
      },
      {
        id: "summary",
        title: "Пересчёт",
        description: "Сводка всех изменений и пересчёт производных чисел",
        applicable: true,
        interactive: false,
      },
    ];
    return steps.filter((s) => s.applicable);
  }, [
    newLevel,
    character,
    isFirstLevel,
    className,
    heritage,
    firstLevelBoostStep,
  ]);

  const currentStep = activeSteps[stepIndex];

  const toggleAbilityBoost = useCallback((key: string) => {
    setAbilityBoosts((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 4) return prev;
      return [...prev, key];
    });
  }, []);

  const toggleFirstLevelBoost = useCallback(
    (setIndex: number, key: string, lockedKeys: string[] = []) => {
    setFirstLevelBoostSets((prev) => {
      const set = prev[setIndex];
      // Фиксированные повышения происхождения снять нельзя — они не выбор.
      if (lockedKeys.includes(key)) return prev;
      if (set.includes(key)) {
        const newSets = prev.map((s) => [...s]);
        newSets[setIndex] = set.filter((k) => k !== key);
        return newSets;
      }
      const totalCount = prev.flat().filter((k) => k === key).length;
      if (totalCount >= 4) return prev;
      const newSets = prev.map((s) => [...s]);
      newSets[setIndex] = [...set, key];
      return newSets;
    });
    },
    []
  );

  const ownedFeatIds = useMemo(
    () => new Set(character.feats ?? []),
    [character.feats]
  );

  const byName = (a: Feat, b: Feat) =>
    a.name.localeCompare(b.name, "ru", { sensitivity: "base" });

  /**
   * Требования черты, которые проверяются по листу: владение навыком и другая
   * черта. Ступенчатые черты («Улучшенный парный ответ», «Большое милосердие»)
   * без своей базовой брать нельзя, а мастер их предлагал наравне с прочими.
   */
  const meetsFeatRequirement = useCallback(
    (feat: Feat): boolean => {
      const req = featRequirement(feat);
      if (req.featIds && !req.featIds.some((id) => ownedFeatIds.has(id))) {
        return false;
      }
      // Мировоззрение и божество: у мастера повышения есть полный лист, так
      // что эти требования тут проверяются по-настоящему, а не описываются
      // словами. Пустое поле мировоззрения не отсеивает — персонаж просто его
      // не заполнил, и врать про него мы не будем.
      // Мировоззрение сверяется по оси: подстрока «З» не отличает закон от
      // зла, и добрый жрец проходил как злой. Непонятная строка — «неизвестно»,
      // такой персонаж не отсеивается.
      if (req.alignment && matchesAxis(character.alignment, req.alignment.axis) === false) {
        return false;
      }
      // Классовый выбор: барду с музой-загадкой черты маэстро не предлагаем.
      const picked = req.choice
        ? (character.classChoices as Record<string, string> | undefined)?.[req.choice.key]
        : undefined;
      if (req.choice && picked && !req.choice.options.includes(picked)) return false;
      if (req.deity && !(character.deity ?? "").trim()) return false;
      // Дескриптор и источник — только если в поле стоит наш архетип: имя
      // своего мира приложению ни о чём не говорит.
      const deity = findDeityByName(character.deity);
      if (req.deity && deity) {
        if (req.deity.sanctity && !req.deity.sanctity.includes(deity.sanctity)) {
          return false;
        }
        if (req.deity.font && !req.deity.font.includes(deity.font)) return false;
      }
      return true;
    },
    [ownedFeatIds, character.alignment, character.deity, character.classChoices],
  );

  const availableClassFeats = useMemo(() => {
    const classFeats = classFeatsByClass[className];
    if (!classFeats) return [];
    return classFeats
      .filter(
        (f) =>
          f.level <= newLevel &&
          (!ownedFeatIds.has(f.id) || isRepeatable(f.id)) &&
          f.id !== ambitionFeatId &&
          meetsFeatRequirement(f)
      )
      .sort(byName);
  }, [newLevel, className, ownedFeatIds, ambitionFeatId, meetsFeatRequirement]);

  /**
   * Хватает ли персонажу владения навыком, чтобы взять черту навыка.
   *
   * Раньше мастер предлагал все черты уровня подряд, и «Боевую медицину» мог
   * взять тот, кто Медицине не обучен вовсе, — а по правилам каждая черта
   * навыка требует владения своим навыком. Там, где навык выбирает сам игрок
   * («Уверенность», черты традиций), проверить нечего, и черта остаётся.
   */
  const skillRankOf = useCallback(
    (name: string): number =>
      RANK_ORDER[
        (character.skills ?? []).find((s) => s.name === name)
          ?.proficiencyLevel ?? "untrained"
      ] ?? 0,
    [character.skills],
  );

  const meetsSkillRequirement = useCallback(
    (feat: Feat): boolean => {
      const req = featRequirement(feat);
      if (!req.skill) return true;
      if (req.skill.name === TRADITION_SKILL) {
        return (
          Math.max(...TRADITION_SKILLS.map(skillRankOf)) >=
          RANK_ORDER[req.skill.rank]
        );
      }
      if (req.skillIsChoice) return true;
      return skillRankOf(req.skill.name) >= RANK_ORDER[req.skill.rank];
    },
    [skillRankOf],
  );

  const skillFeatsByLevel = useMemo(
    () =>
      skillFeats.filter(
        (f) =>
          f.level <= newLevel &&
          (!ownedFeatIds.has(f.id) || isRepeatable(f.id)),
      ),
    [newLevel, ownedFeatIds],
  );

  const availableSkillFeats = useMemo(
    () =>
      skillFeatsByLevel
        .filter((f) => meetsSkillRequirement(f) && meetsFeatRequirement(f))
        .sort(byName),
    [skillFeatsByLevel, meetsSkillRequirement, meetsFeatRequirement],
  );

  /** Сколько черт скрыто из-за невыполненных требований. */
  const hiddenSkillFeatCount =
    skillFeatsByLevel.length - availableSkillFeats.length;

  const availableGeneralFeats = useMemo(() => {
    return generalFeats
      .filter(
        (f) =>
          f.level <= newLevel &&
          (!ownedFeatIds.has(f.id) || isRepeatable(f.id)) &&
          meetsFeatRequirement(f)
      )
      .sort(byName);
  }, [newLevel, ownedFeatIds, meetsFeatRequirement]);

  const availableAncestryFeats = useMemo(() => {
    // Наследие открывает второй набор черт: полуэльфу доступны и человеческие,
    // и полуэльфийские. Раньше брался только один набор — по значению поля
    // народа, — и половина положенных черт была не видна.
    const keys = featKeysFor(character, heritageToRaceName);
    const pool = keys.flatMap((k) => raceFeatsByRace[k] ?? []);
    if (pool.length === 0) return [];
    const seen = new Set<string>();
    return pool
      .filter((f) => {
        if (f.level > newLevel) return false;
        if (ownedFeatIds.has(f.id) && !isRepeatable(f.id)) return false;
        if (seen.has(f.id)) return false;
        seen.add(f.id);
        return true;
      })
      .sort(byName);
  }, [newLevel, character, ownedFeatIds]);

  const gainedFeatures = useMemo(() => {
    const features = classFeaturesByClass[className];
    if (!features) return [];
    return features.filter((f) => f.level === newLevel);
  }, [newLevel, className]);

  /**
   * Выборы, которых требуют полученные на этом уровне особенности: ремесло
   * плута, доктрина жреца, кровь чародея и прочее. Раньше такие особенности
   * показывались текстом «Выберите ремесло: …», и на этом всё заканчивалось.
   */
  /**
   * Список зависит и от уже сделанных выборов: модификация изобретателя
   * появляется только после того, как он выбрал саму инновацию, — и в списке
   * оказываются модификации ровно её вида.
   *
   * Считается по выборам листа вместе с выборами этого повышения: инновацию
   * изобретатель построил на первом уровне, а прорывную модификацию к ней
   * берёт на седьмом, и к тому времени выбор давно лежит в персонаже.
   */
  const knownClassChoices = useMemo(
    () => ({ ...(character.classChoices ?? {}), ...classChoiceIds }),
    [character.classChoices, classChoiceIds],
  );

  const pendingClassChoices = useMemo(
    () => choicesForFeatures(className, gainedFeatures, knownClassChoices),
    [className, gainedFeatures, knownClassChoices],
  );

  const classChoicesAnswered = useMemo(
    () =>
      pendingClassChoices.every(
        (choice) => choice.options.length === 0 || classChoiceIds[choice.key],
      ),
    [pendingClassChoices, classChoiceIds],
  );

  const maxSkillRank = useMemo((): ProficiencyRank => {
    if (newLevel >= 15) return "legendary";
    if (newLevel >= 7) return "master";
    if (newLevel >= 3) return "expert";
    return "trained";
  }, [newLevel]);

  const increasableSkills = useMemo(() => {
    return character.skills
      .map((s, i) => ({ ...s, index: i }))
      .filter((s) => {
        const curRankIdx = getProficiencyRankIndex(s.proficiencyLevel);
        const maxRankIdx = getProficiencyRankIndex(maxSkillRank);
        return curRankIdx >= 0 && curRankIdx < maxRankIdx;
      });
  }, [character.skills, maxSkillRank]);

  const naturalSkillOptions = useMemo(() => {
    return character.skills
      .map((s, i) => ({ ...s, index: i }))
      .filter((s) => {
        const curIdx = getProficiencyRankIndex(s.proficiencyLevel);
        return curIdx >= 0 && curIdx < PROFICIENCY_RANK_ORDER.length - 1;
      });
  }, [character.skills]);

  // Интеллект с учётом уже выбранных на этом уровне повышений: если игрок
  // повысил Интеллект на шаге характеристик (раньше по порядку), число
  // стартовых навыков сразу это учитывает.
  const boostedIntelligence = useMemo(() => {
    if (!isFirstLevel) return character.intelligence;
    const intBoosts = firstLevelBoostSets
      .flat()
      .filter((k) => k === "intelligence").length;
    return character.intelligence + intBoosts * 2;
  }, [isFirstLevel, character.intelligence, firstLevelBoostSets]);

  const initialSkillCount = useMemo(() => {
    if (!isFirstLevel) return 0;
    const intMod = abilityMod(boostedIntelligence);
    return baseSkillCountForClass(className) + intMod;
  }, [isFirstLevel, boostedIntelligence, className]);

  // Таблица владений жреца зависит от доктрины, а доктрину он мог выбрать
  // прямо сейчас — поэтому берутся выборы листа вместе с выборами повышения.
  const saveProfs = useMemo(
    () => getClassSaveProficiencies(className, newLevel, knownClassChoices),
    [className, newLevel, knownClassChoices]
  );

  const armorProf = useMemo(
    () =>
      getClassArmorProficiency(
        className,
        newLevel,
        knownClassChoices,
        character.feats
      ),
    [className, newLevel, knownClassChoices, character.feats]
  );

  const oldSaveProfs = useMemo(
    () =>
      getClassSaveProficiencies(
        className,
        character.level,
        character.classChoices,
      ),
    [className, character.level, character.classChoices]
  );

  const getFeatById = useCallback(
    (featId: string): Feat | undefined => {
      return (
        availableClassFeats.find((f) => f.id === featId) ??
        availableAncestryFeats.find((f) => f.id === featId) ??
        availableSkillFeats.find((f) => f.id === featId) ??
        availableGeneralFeats.find((f) => f.id === featId)
      );
    },
    [
      availableClassFeats,
      availableAncestryFeats,
      availableSkillFeats,
      availableGeneralFeats,
    ]
  );

  const currentFeatId = useMemo(() => {
    switch (currentStep?.id) {
      case "class-feat":
        return classFeatId;
      case "ancestry-feat":
        return ancestryFeatId;
      case "skill-feat":
        return skillFeatId;
      case "general-feat":
        return generalFeatId;
      default:
        return null;
    }
  }, [currentStep, classFeatId, ancestryFeatId, skillFeatId, generalFeatId]);

  const currentSpellcastingFeat = useMemo(() => {
    if (!currentFeatId) return null;
    const feat = getFeatById(currentFeatId);
    if (feat && feat.tags.includes("spellcasting")) return feat;
    return null;
  }, [currentFeatId, getFeatById]);

  const currentCompanionFeat = useMemo(() => {
    if (!currentFeatId) return null;
    const feat = getFeatById(currentFeatId);
    if (feat && feat.tags.includes("companion")) return feat;
    return null;
  }, [currentFeatId, getFeatById]);

  const currentFamiliarFeat = useMemo(() => {
    if (!currentFeatId) return null;
    const feat = getFeatById(currentFeatId);
    if (feat && feat.tags.includes("familiar")) return feat;
    return null;
  }, [currentFeatId, getFeatById]);

  const currentAmbitionFeat = useMemo(() => {
    if (!currentFeatId) return null;
    const feat = getFeatById(currentFeatId);
    if (grantsExtraClassFeat(feat)) return feat;
    return null;
  }, [currentFeatId, getFeatById]);

  const currentNaturalSkillFeat = useMemo(() => {
    if (!currentFeatId) return null;
    const feat = getFeatById(currentFeatId);
    if (grantsNaturalSkill(feat)) return feat;
    return null;
  }, [currentFeatId, getFeatById]);

  const currentTerrainFeat = useMemo(() => {
    if (!currentFeatId) return null;
    const feat = getFeatById(currentFeatId);
    if (grantsTerrain(feat)) return feat;
    return null;
  }, [currentFeatId, getFeatById]);

  const currentAcumenFeat = useMemo(() => {
    if (currentFeatId !== CANNY_ACUMEN_FEAT_ID) return null;
    return getFeatById(CANNY_ACUMEN_FEAT_ID) ?? null;
  }, [currentFeatId, getFeatById]);

  /**
   * «Владение оружием», взятое третий раз, даёт одно продвинутое оружие по
   * выбору. Первые два взятия дают категории целиком и выбора не требуют,
   * поэтому спрашиваем, только когда простое и воинское уже пройдены.
   */
  const currentWeaponProfFeat = useMemo(() => {
    if (currentFeatId !== WEAPON_PROFICIENCY_FEAT_ID) return null;
    const already = (character.feats ?? []).filter(
      (f) =>
        f === WEAPON_PROFICIENCY_FEAT_ID ||
        f.startsWith(`${WEAPON_PROFICIENCY_FEAT_ID}-`),
    ).length;
    const profs = getWeaponProficienciesForClass(
      className,
      newLevel,
      knownClassChoices,
      character.feats,
    );
    const has = (name: string) =>
      profs.find((p) => p.name === name)?.proficiencyLevel !== undefined &&
      profs.find((p) => p.name === name)?.proficiencyLevel !== "untrained";
    // Обе категории уже есть — значит это взятие пойдёт на продвинутое.
    if (!has("Простое оружие") || !has("Воинское оружие")) return null;
    void already;
    return getFeatById(WEAPON_PROFICIENCY_FEAT_ID) ?? null;
  }, [
    currentFeatId,
    getFeatById,
    character.feats,
    className,
    newLevel,
    knownClassChoices,
  ]);

  /** Продвинутое оружие книги — из таблицы, а не списком руками. */
  const advancedWeapons = useMemo(
    () =>
      ALL_WEAPONS.filter((w) => w.category === "продвинутое").map((w) => w.name),
    [],
  );

  const ambitionClassFeats = useMemo(() => {
    const classFeats = classFeatsByClass[className];
    if (!classFeats) return [];
    return classFeats
      .filter(
        (f) => f.level === 1 && !ownedFeatIds.has(f.id) && f.id !== classFeatId
      )
      .sort(byName);
  }, [className, ownedFeatIds, classFeatId]);

  const availableSpellsForFeat = useMemo(() => {
    if (!currentSpellcastingFeat) return [];
    return getSpellsForFeat(currentSpellcastingFeat.level, className);
  }, [currentSpellcastingFeat, className]);

  const focusGrantingFeatures = useMemo(() => {
    return gainedFeatures.filter((f) => isFocusGrantingFeature(f.name));
  }, [gainedFeatures]);

  const availableFocusSpells = useMemo(() => {
    if (focusGrantingFeatures.length === 0) return [];
    return getFocusSpellsByClass(className);
  }, [focusGrantingFeatures, className]);

  const requiredFocusCount = useMemo(() => {
    if (focusGrantingFeatures.length === 0) return 0;
    return getFocusCountForFeature(focusGrantingFeatures[0].name);
  }, [focusGrantingFeatures]);

  const computedChanges = useMemo(() => {
    const activeBoosts = isFirstLevel
      ? firstLevelBoostSets.flat()
      : abilityBoosts;

    const newAbilities: Record<string, number> = {};
    for (const a of ABILITIES) {
      const val = character[a.key as keyof Pf2eCharacter] as number;
      const boostCount = activeBoosts.filter((k) => k === a.key).length;
      if (isFirstLevel) {
        // Недостаток происхождения (−2) применяется один раз, на первом уровне.
        const flawPenalty = ancestry.flaw === a.key ? 2 : 0;
        newAbilities[a.key] = val + boostCount * 2 - flawPenalty;
      } else {
        let v = val;
        for (let i = 0; i < boostCount; i++) {
          v += abilityBoostDelta(v);
        }
        newAbilities[a.key] = v;
      }
    }

    const newStr = newAbilities.strength;
    const newDex = newAbilities.dexterity;
    const newCon = newAbilities.constitution;
    const newInt = newAbilities.intelligence;
    const newWis = newAbilities.wisdom;
    const newCha = newAbilities.charisma;

    const newStrMod = abilityMod(newStr);
    const newDexMod = abilityMod(newDex);
    const newConMod = abilityMod(newCon);
    const newIntMod = abilityMod(newInt);
    const newWisMod = abilityMod(newWis);
    const newChaMod = abilityMod(newCha);

    const hpGain = isFirstLevel
      ? ancestryHp + classHp + newConMod
      : classHp + newConMod;

    // Сделанные выборы (ремесло, доктрина, кровь, путь монаха) применяются
    // здесь: раньше выбранное лежало в персонаже мёртвым полем.
    const nextClassChoices = {
      ...(character.classChoices ?? {}),
      ...classChoiceIds,
    };
    // Божественный союзник хранится на листе отдельным полем — его читают
    // карточка персонажа и экспорт в PDF, — поэтому выбранный вариант заодно
    // кладётся туда под своим названием.
    const divineAllyName = describeChoice(
      "champion-divine-ally",
      nextClassChoices["champion-divine-ally"] ?? "",
    )?.option.name;

    const choiceEffects = combinedEffects(nextClassChoices);
    const choiceSaveMasters = new Set(
      choiceEffects
        .map((e) => e.saveMaster)
        .filter((v): v is "fortitude" | "reflex" | "will" => !!v)
    );
    const choiceSaveLegendary = new Set(
      choiceEffects
        .map((e) => e.saveLegendary)
        .filter((v): v is "fortitude" | "reflex" | "will" => !!v)
    );
    const rankAtLeastMaster = (rank: ProficiencyRank): ProficiencyRank =>
      getProficiencyRankIndex(rank) >= getProficiencyRankIndex("master")
        ? rank
        : "master";
    // Третий путь монаха доводит до легенды спасбросок, уже поднятый до мастера.
    const rankAtLeastLegendary = (rank: ProficiencyRank): ProficiencyRank =>
      getProficiencyRankIndex(rank) >= getProficiencyRankIndex("legendary")
        ? rank
        : "legendary";
    const raiseSave = (
      key: "fortitude" | "reflex" | "will",
      rank: ProficiencyRank,
    ): ProficiencyRank => {
      if (choiceSaveLegendary.has(key)) return rankAtLeastLegendary(rank);
      if (choiceSaveMasters.has(key)) return rankAtLeastMaster(rank);
      return rank;
    };
    const effectiveSaveProfs = {
      ...saveProfs,
      fortitude: raiseSave("fortitude", saveProfs.fortitude as ProficiencyRank),
      reflex: raiseSave("reflex", saveProfs.reflex as ProficiencyRank),
      will: raiseSave("will", saveProfs.will as ProficiencyRank),
    };
    const choiceTrainedSkills = new Set(
      choiceEffects.flatMap((e) => e.trainedSkills ?? [])
    );
    const choiceDeity = choiceEffects.map((e) => e.deity).filter(Boolean).pop();
    const choiceFocusIds = choiceEffects
      .map((e) => e.focusSpellId)
      .filter((v): v is string => !!v);

    const newPerceptionBase = getProficiencyBonus(
      newLevel,
      effectiveSaveProfs.perception
    );
    const newFortitudeBase = getProficiencyBonus(
      newLevel,
      effectiveSaveProfs.fortitude
    );
    const newReflexBase = getProficiencyBonus(
      newLevel,
      effectiveSaveProfs.reflex
    );
    const newWillBase = getProficiencyBonus(newLevel, effectiveSaveProfs.will);
    const classKeyAbilities =
      CLASS_KEY_ABILITY[className] ?? CLASS_KEY_ABILITY["следопыт"];
    const classKeyMod = Math.max(
      ...classKeyAbilities.map((k) => abilityMod(newAbilities[k] as number))
    );
    const newClassDc =
      10 + getProficiencyBonus(newLevel, saveProfs.classDc) + classKeyMod;
    // КС заклинаний растёт своей трассой (у большинства заклинателей 7/15/19,
    // у жреца — доктринами). Раньше поле просто переносилось со старого
    // уровня, и у волшебника двадцатого уровня КС оставалась как на первом.
    const newSpellDc =
      saveProfs.spellDc === "untrained"
        ? character.spellDc
        : 10 + getProficiencyBonus(newLevel, saveProfs.spellDc) + classKeyMod;

    const newSkills: Pf2eSkill[] = character.skills.map((s, i) => {
      const abilityMap: Record<string, number> = {
        strength: newStrMod,
        dexterity: newDexMod,
        constitution: newConMod,
        intelligence: newIntMod,
        wisdom: newWisMod,
        charisma: newChaMod,
      };
      const newAbilityPart = abilityMap[s.name] ?? s.ability;

      let newProf = s.proficiencyLevel;
      if (isFirstLevel && initialSkillIndices.includes(i)) {
        newProf = "trained";
      }
      if (!isFirstLevel && skillIncreaseIdx === i) {
        const curIdx = getProficiencyRankIndex(s.proficiencyLevel);
        if (curIdx >= 0 && curIdx < PROFICIENCY_RANK_ORDER.length - 1) {
          newProf = PROFICIENCY_RANK_ORDER[curIdx + 1] as ProficiencyRank;
        }
      }
      if (currentNaturalSkillFeat && naturalSkillIdx === i) {
        const curIdx = getProficiencyRankIndex(s.proficiencyLevel);
        if (curIdx >= 0 && curIdx < PROFICIENCY_RANK_ORDER.length - 1) {
          newProf = PROFICIENCY_RANK_ORDER[curIdx + 1] as ProficiencyRank;
        }
      }
      // Обучение от выбора (ремесло плута, кровь чародея, орден друида):
      // поднимает необученный навык до обученного, но никогда не понижает.
      if (
        choiceTrainedSkills.has(s.name) &&
        getProficiencyRankIndex(newProf) < getProficiencyRankIndex("trained")
      ) {
        newProf = "trained";
      }

      const newTotal = computeSkillTotal(
        newLevel,
        { ...s, proficiencyLevel: newProf, ability: newAbilityPart },
        !!character.veteran,
        character.armorCheckPenalty ?? 0
      );
      return {
        ...s,
        total: newTotal,
        ability: newAbilityPart,
        proficiencyLevel: newProf,
      };
    });

    const ancestryEffects = getAncestryFeatEffects(
      character,
      ancestryFeatId,
      availableAncestryFeats
    );

    let featHpBonus = ancestryEffects.hpBonus;
    let featSpeedBonus = ancestryEffects.speedBonus;

    const selectedClassFeat = classFeatId
      ? availableClassFeats.find((f) => f.id === classFeatId)
      : null;
    if (selectedClassFeat) {
      const effects = parseFeatEffects(
        selectedClassFeat.effect,
        selectedClassFeat.tags
      );
      featHpBonus += effects.hpBonus;
      featSpeedBonus += effects.speedBonus;
    }

    const selectedSkillFeat = skillFeatId
      ? availableSkillFeats.find((f) => f.id === skillFeatId)
      : null;
    if (selectedSkillFeat) {
      const effects = parseFeatEffects(
        selectedSkillFeat.effect,
        selectedSkillFeat.tags
      );
      featHpBonus += effects.hpBonus;
      featSpeedBonus += effects.speedBonus;
    }

    const selectedGeneralFeat = generalFeatId
      ? availableGeneralFeats.find((f) => f.id === generalFeatId)
      : null;
    if (selectedGeneralFeat) {
      const effects = parseFeatEffects(
        selectedGeneralFeat.effect,
        selectedGeneralFeat.tags
      );
      featHpBonus += effects.hpBonus;
      featSpeedBonus += effects.speedBonus;
    }

    // Ретроактивный расчёт максимума хитов по формуле листа (см. hp-breakdown):
    // происхождение + (класс + Телосложение + черты/уровень) × уровень. Так при
    // росте Телосложения хиты пересчитываются за ВСЕ уровни, а не только за новый.
    const newFeatHpBonus = (character.featHpBonus ?? 0) + featHpBonus;
    const newHpMax =
      ancestryHp +
      classHp * newLevel +
      newConMod * newLevel +
      newFeatHpBonus * newLevel;
    const hpDelta = newHpMax - (character.hpMax ?? 0);

    /*
     * Повтор пишется тем же идентификатором с номером: «weapon-proficiency-2».
     * Через `Set` иначе бы не прошло — одинаковая строка схлопнулась бы, и
     * второе взятие потерялось бы молча.
     */
    const newFeats: string[] = [...(character.feats ?? [])];
    for (const picked of [
      ancestryFeatId,
      ambitionFeatId,
      classFeatId,
      skillFeatId,
      generalFeatId,
    ]) {
      if (!picked) continue;
      const id = nextFeatId(newFeats, picked);
      if (!newFeats.includes(id)) newFeats.push(id);
    }

    // КД и бонусы атак пишем тем же движком, который показывает лист. Раньше
    // сюда попадали «10 + Ловкость» и «модификатор Силы» — без владения бронёй
    // и оружием вовсе, поэтому сохранённый снимок расходился с отображаемым
    // значением и врал в журнале изменений. Руны не учитываем сознательно: они
    // принадлежат предметам, а не персонажу, и добавляются при отображении.
    const newWeaponProfs = mergeWeaponProficiencies(
      mergeWeaponProficiencies(
        character.weaponProficiencies,
        getWeaponProficienciesForClass(
          className,
          newLevel,
          nextClassChoices,
          newFeats,
          advancedWeapon
            ? {
                ...(character.featChoices ?? {}),
                [WEAPON_PROFICIENCY_FEAT_ID]: advancedWeapon,
              }
            : character.featChoices
        )
      ),
      choiceEffects
        .map((e) => e.weaponProficiency)
        .filter((v) => !!v)
        .map((v) => ({
          name: v!.name,
          proficiencyLevel: v!.rank as ProficiencyRank,
        }))
    );
    const newArmorProfs = mergeArmorProficiencies(
      mergeArmorProficiencies(
        character.armorProficiencies,
        getArmorProficienciesForClass(
          className,
          newLevel,
          nextClassChoices,
          newFeats
        )
      ),
      choiceEffects
        .map((e) => e.armorProficiency)
        .filter((v) => !!v)
        .map((v) => ({
          name: v!.name,
          proficiencyLevel: v!.rank as ProficiencyRank,
        }))
    );
    const draft: Pf2eCharacter = {
      ...character,
      level: newLevel,
      strength: newStr,
      dexterity: newDex,
      weaponProficiencies: newWeaponProfs,
      armorProficiencies: newArmorProfs,
    };
    const newAc = computeAc(draft, 0);
    const attackBonusFor = (weaponName: string, ranged: boolean): number => {
      const prof = getProficiencyBonus(
        newLevel,
        getWeaponProficiencyRank(draft, weaponName)
      );
      if (ranged) return newDexMod + prof;
      const ability = weaponUsesFinesse(weaponName)
        ? Math.max(newStrMod, newDexMod)
        : newStrMod;
      return ability + prof;
    };

    const newCharacter: Pf2eCharacter = {
      ...character,
      level: newLevel,
      baseAbilities: isFirstLevel
        ? {
            strength: character.strength,
            dexterity: character.dexterity,
            constitution: character.constitution,
            intelligence: character.intelligence,
            wisdom: character.wisdom,
            charisma: character.charisma,
          }
        : character.baseAbilities,
      strength: newStr,
      dexterity: newDex,
      constitution: newCon,
      intelligence: newInt,
      wisdom: newWis,
      charisma: newCha,
      hpMax: newHpMax,
      // Текущие хиты растут на ту же величину, что и максимум (не восстанавливаются
      // полностью); на 1 уровне равны максимуму.
      hpCurrent: isFirstLevel
        ? newHpMax
        : Math.min(
            newHpMax,
            (character.hpCurrent ?? character.hpMax ?? 0) + Math.max(0, hpDelta)
          ),
      featHpBonus: newFeatHpBonus,
      featSpeedBonus: (character.featSpeedBonus ?? 0) + featSpeedBonus,
      speed: character.speed + featSpeedBonus,
      fortitude: newFortitudeBase + newConMod,
      fortitudeBase: newFortitudeBase,
      fortitudeAbility: newConMod,
      reflex: newReflexBase + newDexMod,
      reflexBase: newReflexBase,
      reflexAbility: newDexMod,
      will: newWillBase + newWisMod,
      willBase: newWillBase,
      willAbility: newWisMod,
      perception: newPerceptionBase + newWisMod,
      classDc: newClassDc,
      ac: newAc,
      meleeAttacks: character.meleeAttacks.map((a) => ({
        ...a,
        bonus: attackBonusFor(a.name, false),
      })),
      rangedAttacks: character.rangedAttacks.map((a) => ({
        ...a,
        bonus: attackBonusFor(a.name, true),
      })),
      weaponProficiency: isFirstLevel ? classProf : character.weaponProficiency,
      weaponProficiencies: newWeaponProfs,
      armorProficiencies: newArmorProfs,
      heroPoints: isFirstLevel ? 1 : character.heroPoints,
      skills: newSkills,
      muse: classChoiceIds["bard-muse"] ?? character.muse,
      doctrine: classChoiceIds["cleric-doctrine"] ?? character.doctrine,
      classChoices: nextClassChoices,
      companion: companionId ?? character.companion,
      familiar: familiarId ?? character.familiar,
      divineAlly: divineAllyName ?? character.divineAlly,
      favoredTerrain: terrainId ?? character.favoredTerrain,
      // Выбор внутри черты. Ключ — id черты, поэтому следующая черта с выбором
      // ляжет сюда же и отдельного поля на листе не потребует.
      featChoices:
        acumenTrack || advancedWeapon
          ? {
              ...(character.featChoices ?? {}),
              ...(acumenTrack ? { [CANNY_ACUMEN_FEAT_ID]: acumenTrack } : {}),
              ...(advancedWeapon
                ? { [WEAPON_PROFICIENCY_FEAT_ID]: advancedWeapon }
                : {}),
            }
          : character.featChoices,
      spells:
        selectedSpellIds.length > 0
          ? Array.from(
              new Set([...(character.spells ?? []), ...selectedSpellIds])
            )
          : character.spells,
      focuses:
        selectedFocusIds.length > 0 || choiceFocusIds.length > 0
          ? Array.from(
              new Set([
                ...(character.focuses ?? []),
                ...selectedFocusIds,
                ...choiceFocusIds,
              ])
            )
          : character.focuses,
      deity: choiceDeity ?? character.deity,
      spellDc: newSpellDc,
      spellSlots: character.spellSlots,
      senses: ancestryEffects.senses,
      resistances: ancestryEffects.resistances,
      immunities: ancestryEffects.immunities,
      languages: ancestryEffects.languages,
      feats: newFeats,
    };

    return { newCharacter, hpGain, featHpBonus, featSpeedBonus };
  }, [
    advancedWeapon,
    ancestry,
    className,
    character,
    newLevel,
    abilityBoosts,
    firstLevelBoostSets,
    skillIncreaseIdx,
    isFirstLevel,
    initialSkillIndices,
    classHp,
    ancestryHp,
    classProf,
    saveProfs,
    classChoiceIds,
    selectedSpellIds,
    selectedFocusIds,
    companionId,
    familiarId,
    ancestryFeatId,
    availableAncestryFeats,
    ambitionFeatId,
    currentNaturalSkillFeat,
    naturalSkillIdx,
    terrainId,
    acumenTrack,
    classFeatId,
    availableClassFeats,
    skillFeatId,
    availableSkillFeats,
    generalFeatId,
    availableGeneralFeats,
  ]);

  const applyLevelUp = useCallback(async () => {
    setSaving(true);
    const id = toast.loading("Повышаем уровень...");

    try {
      const charId = character.id ? encodeURIComponent(character.id) : "";
      const params = charId ? `?characterId=${charId}` : "";
      const res = await fetch(`/api/character${params}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(computedChanges.newCharacter),
      });

      if (!res.ok) {
        const err = await res.json();
        const detailMessage = formatValidationDetails(err.details);
        throw new Error(detailMessage || err.error || "Ошибка сохранения");
      }

      toast.success("Уровень повышен!", { id });
      reset();
      onOpenChange(false);
      onLevelUpComplete();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка сохранения", {
        id,
      });
    } finally {
      setSaving(false);
    }
  }, [character.id, computedChanges, onLevelUpComplete, onOpenChange, reset]);

  const handleNext = useCallback(() => {
    if (
      currentStep?.id === "ability-boosts" &&
      isFirstLevel &&
      firstLevelBoostStep < 3
    ) {
      setFirstLevelBoostStep((s) => s + 1);
      return;
    }
    setStepIndex((s) => s + 1);
  }, [currentStep, isFirstLevel, firstLevelBoostStep]);

  const handleBack = useCallback(() => {
    if (
      currentStep?.id === "ability-boosts" &&
      isFirstLevel &&
      firstLevelBoostStep > 0
    ) {
      setFirstLevelBoostStep((s) => s - 1);
      return;
    }
    setStepIndex((s) => s - 1);
  }, [currentStep, isFirstLevel, firstLevelBoostStep]);

  const canProceed = useMemo(() => {
    if (!currentStep) return false;
    if (!currentStep.interactive) return true;

    switch (currentStep.id) {
      case "ability-boosts":
        if (isFirstLevel) {
          switch (firstLevelBoostStep) {
            case 0:
              return firstLevelBoostSets[0].length === ancestry.fixed.length + ancestry.free;
            case 1:
              return (
                backgroundForcedBoost !== null &&
                firstLevelBoostSets[1].length === 2
              );
            case 2:
              return classKeyAbility !== null;
            case 3:
              return firstLevelBoostSets[3].length === 4;
            default:
              return false;
          }
        }
        return abilityBoosts.length === 4;
      case "ancestry-feat":
        if (ancestryFeatId === null) return false;
        if (availableAncestryFeats.length === 0) return true;
        if (currentSpellcastingFeat && availableSpellsForFeat.length > 0) {
          return selectedSpellIds.length >= 1;
        }
        if (
          currentAmbitionFeat &&
          ambitionClassFeats.length > 0 &&
          ambitionFeatId === null
        )
          return false;
        if (
          currentNaturalSkillFeat &&
          naturalSkillOptions.length > 0 &&
          naturalSkillIdx === null
        )
          return false;
        if (currentCompanionFeat && companionId === null) return false;
        if (currentFamiliarFeat && familiarId === null) return false;
        return true;
      case "class-feat":
        if (classFeatId === null) {
          if (availableClassFeats.length === 0) return true;
          return false;
        }
        if (currentSpellcastingFeat && availableSpellsForFeat.length > 0) {
          return selectedSpellIds.length >= 1;
        }
        if (currentCompanionFeat && companionId === null) return false;
        if (currentFamiliarFeat && familiarId === null) return false;
        if (currentTerrainFeat && terrainId === null) return false;
        if (currentAcumenFeat && acumenTrack === null) return false;
        if (currentWeaponProfFeat && advancedWeapon === null) return false;
        return true;
      case "skill-feat":
        if (skillFeatId === null) {
          if (availableSkillFeats.length === 0) return true;
          return false;
        }
        if (currentSpellcastingFeat && availableSpellsForFeat.length > 0) {
          return selectedSpellIds.length >= 1;
        }
        if (currentCompanionFeat && companionId === null) return false;
        if (currentFamiliarFeat && familiarId === null) return false;
        if (currentTerrainFeat && terrainId === null) return false;
        if (currentAcumenFeat && acumenTrack === null) return false;
        if (currentWeaponProfFeat && advancedWeapon === null) return false;
        return true;
      case "general-feat":
        if (generalFeatId === null) {
          if (availableGeneralFeats.length === 0) return true;
          return false;
        }
        if (currentSpellcastingFeat && availableSpellsForFeat.length > 0) {
          return selectedSpellIds.length >= 1;
        }
        if (currentCompanionFeat && companionId === null) return false;
        if (currentFamiliarFeat && familiarId === null) return false;
        if (currentTerrainFeat && terrainId === null) return false;
        if (currentAcumenFeat && acumenTrack === null) return false;
        if (currentWeaponProfFeat && advancedWeapon === null) return false;
        return true;
      case "class-features":
        if (!classChoicesAnswered) return false;
        if (
          focusGrantingFeatures.length > 0 &&
          availableFocusSpells.length > 0
        ) {
          return selectedFocusIds.length === requiredFocusCount;
        }
        return true;
      case "skill-increase":
        return skillIncreaseIdx !== null || increasableSkills.length === 0;
      case "initial-skills":
        return initialSkillIndices.length === initialSkillCount;
      default:
        return true;
    }
  }, [
    advancedWeapon,
    currentWeaponProfFeat,
    ancestry,
    currentStep,
    classChoicesAnswered,
    abilityBoosts.length,
    ancestryFeatId,
    availableAncestryFeats.length,
    classFeatId,
    availableClassFeats.length,
    skillFeatId,
    availableSkillFeats.length,
    generalFeatId,
    availableGeneralFeats.length,
    skillIncreaseIdx,
    increasableSkills.length,
    initialSkillIndices.length,
    initialSkillCount,
    focusGrantingFeatures.length,
    availableFocusSpells.length,
    selectedFocusIds.length,
    requiredFocusCount,
    currentSpellcastingFeat,
    currentCompanionFeat,
    currentFamiliarFeat,
    currentAmbitionFeat,
    ambitionClassFeats.length,
    ambitionFeatId,
    currentNaturalSkillFeat,
    naturalSkillOptions.length,
    naturalSkillIdx,
    currentTerrainFeat,
    currentAcumenFeat,
    terrainId,
    acumenTrack,
    companionId,
    familiarId,
    availableSpellsForFeat.length,
    selectedSpellIds.length,
    isFirstLevel,
    firstLevelBoostStep,
    backgroundForcedBoost,
    classKeyAbility,
    firstLevelBoostSets,
  ]);

  const stepMissing: string[] = useMemo(() => {
    if (!currentStep || !currentStep.interactive) return [];

    const missing: string[] = [];

    const addSpellCompanionFamiliar = () => {
      if (currentSpellcastingFeat && availableSpellsForFeat.length > 0) {
        if (selectedSpellIds.length < 1) {
          missing.push(
            `Выберите заклинание для «${currentSpellcastingFeat.name}»`
          );
        }
      }
      if (
        currentAmbitionFeat &&
        ambitionClassFeats.length > 0 &&
        ambitionFeatId === null
      ) {
        missing.push(
          `Выберите дополнительный классовый талант для «${currentAmbitionFeat.name}»`
        );
      }
      if (
        currentNaturalSkillFeat &&
        naturalSkillOptions.length > 0 &&
        naturalSkillIdx === null
      ) {
        missing.push(`Выберите навык для «${currentNaturalSkillFeat.name}»`);
      }
      if (currentCompanionFeat && companionId === null) {
        missing.push(`Выберите спутника для «${currentCompanionFeat.name}»`);
      }
      if (currentFamiliarFeat && familiarId === null) {
        missing.push(`Выберите фамильяра для «${currentFamiliarFeat.name}»`);
      }
      if (currentWeaponProfFeat && advancedWeapon === null) {
        missing.push(
          `Выберите продвинутое оружие для «${currentWeaponProfFeat.name}»`,
        );
      }
      if (currentAcumenFeat && acumenTrack === null) {
        missing.push(`Выберите защиту для «${currentAcumenFeat.name}»`);
      }
      if (currentTerrainFeat && terrainId === null) {
        missing.push(`Выберите местность для «${currentTerrainFeat.name}»`);
      }
    };

    switch (currentStep.id) {
      case "ability-boosts":
        if (isFirstLevel) {
          if (
            firstLevelBoostStep === 0 &&
            firstLevelBoostSets[0].length < ancestry.fixed.length + ancestry.free
          )
            missing.push(
              `Выберите ещё ${ancestry.fixed.length + ancestry.free - firstLevelBoostSets[0].length} характер. (${FIRST_LEVEL_BOOST_STEP_LABELS[0]})`
            );
          if (
            firstLevelBoostStep === 1 &&
            (backgroundForcedBoost === null ||
              firstLevelBoostSets[1].length < 2)
          )
            missing.push(
              `Выберите обязательное повышение предыстории и свободное (${FIRST_LEVEL_BOOST_STEP_LABELS[1]})`
            );
          if (firstLevelBoostStep === 2 && classKeyAbility === null)
            missing.push(
              `Выберите ключевую характеристику класса (${FIRST_LEVEL_BOOST_STEP_LABELS[2]})`
            );
          if (firstLevelBoostStep === 3 && firstLevelBoostSets[3].length < 4)
            missing.push(
              `Выберите ещё ${4 - firstLevelBoostSets[3].length} характер. (${FIRST_LEVEL_BOOST_STEP_LABELS[3]})`
            );
        } else if (abilityBoosts.length < 4) {
          missing.push(
            `Выберите ещё ${4 - abilityBoosts.length} характеристики`
          );
        }
        break;
      case "ancestry-feat":
        if (availableAncestryFeats.length > 0 && ancestryFeatId === null)
          missing.push("Выберите родовой талант");
        addSpellCompanionFamiliar();
        break;
      case "class-feat":
        if (availableClassFeats.length > 0 && classFeatId === null)
          missing.push("Выберите классовый талант");
        addSpellCompanionFamiliar();
        break;
      case "skill-feat":
        if (availableSkillFeats.length > 0 && skillFeatId === null)
          missing.push("Выберите талант навыка");
        addSpellCompanionFamiliar();
        break;
      case "general-feat":
        if (availableGeneralFeats.length > 0 && generalFeatId === null)
          missing.push("Выберите общий талант");
        addSpellCompanionFamiliar();
        break;
      case "class-features":
        for (const choice of pendingClassChoices) {
          if (choice.options.length > 0 && !classChoiceIds[choice.key]) {
            missing.push(`Выберите: ${choice.title.toLowerCase()}`);
          }
        }
        if (
          focusGrantingFeatures.length > 0 &&
          availableFocusSpells.length > 0 &&
          selectedFocusIds.length < requiredFocusCount
        )
          missing.push(
            `Выберите фокусы: ${selectedFocusIds.length}/${requiredFocusCount}`
          );
        break;
      case "skill-increase":
        if (increasableSkills.length > 0 && skillIncreaseIdx === null)
          missing.push("Выберите навык для повышения");
        break;
      case "initial-skills":
        if (initialSkillIndices.length < initialSkillCount)
          missing.push(
            `Выберите навыки: ${initialSkillIndices.length}/${initialSkillCount}`
          );
        break;
      default:
        break;
    }
    return missing;
  }, [
    advancedWeapon,
    currentWeaponProfFeat,
    ancestry,
    currentStep,
    pendingClassChoices,
    classChoiceIds,
    isFirstLevel,
    firstLevelBoostStep,
    firstLevelBoostSets,
    backgroundForcedBoost,
    classKeyAbility,
    abilityBoosts.length,
    availableAncestryFeats.length,
    ancestryFeatId,
    availableClassFeats.length,
    classFeatId,
    availableSkillFeats.length,
    skillFeatId,
    availableGeneralFeats.length,
    generalFeatId,
    currentSpellcastingFeat,
    currentCompanionFeat,
    currentFamiliarFeat,
    currentAmbitionFeat,
    ambitionClassFeats.length,
    ambitionFeatId,
    currentNaturalSkillFeat,
    naturalSkillOptions.length,
    naturalSkillIdx,
    currentTerrainFeat,
    currentAcumenFeat,
    terrainId,
    acumenTrack,
    availableSpellsForFeat.length,
    selectedSpellIds.length,
    companionId,
    familiarId,
    focusGrantingFeatures.length,
    availableFocusSpells.length,
    selectedFocusIds.length,
    requiredFocusCount,
    increasableSkills.length,
    skillIncreaseIdx,
    initialSkillIndices.length,
    initialSkillCount,
  ]);

  const isLastStep = stepIndex >= activeSteps.length - 1;

  const renderStepContent = () => {
    if (!currentStep) return null;

    switch (currentStep.id) {
      case "level":
        return renderLevelStep();
      case "ability-boosts":
        return renderAbilityBoostsStep();
      case "ancestry-feat":
        return renderAncestryFeatStep();
      case "class-features":
        return renderClassFeaturesStep();
      case "class-feat":
        return renderClassFeatStep();
      case "skill-feat":
        return renderSkillFeatStep();
      case "general-feat":
        return renderGeneralFeatStep();
      case "skill-increase":
        return renderSkillIncreaseStep();
      case "initial-skills":
        return renderInitialSkillsStep();
      case "proficiencies":
        return renderProficienciesStep();
      case "hp":
        return renderHpStep();
      case "summary":
        return renderSummaryStep();
      default:
        return null;
    }
  };

  function renderLevelStep() {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-6 text-center">
          <div className="text-5xl font-bold text-accent mb-2">
            {character.level}
            <span className="text-muted-foreground mx-3">→</span>
            {newLevel}
          </div>
          <p className="text-muted-foreground t-body">
            Уровень повышен! Начинаем применение изменений.
          </p>
        </div>
      </div>
    );
  }

  function renderClassPlayTip() {
    const tip = getClassPlayTip(className);
    if (!tip) return null;
    return (
      <div className="rounded-lg border bg-card p-3">
        <div className="flex items-center gap-1.5 mb-1">
          <Sparkles className="h-4 w-4 text-accent" />
          <h4 className="t-body font-semibold text-foreground">
            Как играют за {tip.name}
          </h4>
        </div>
        <p className="t-caption text-muted-foreground mb-2">{tip.playStyle}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="t-caption font-medium text-muted-foreground">
            Обычно качают:
          </span>
          {tip.recommendedAbilities.map((name) => (
            <Badge
              key={name}
              variant="outline"
              className="t-caption border-accent/40 text-accent"
            >
              {name}
            </Badge>
          ))}
        </div>
      </div>
    );
  }

  function renderAbilityBoostsStep() {
    if (isFirstLevel) {
      return renderFirstLevelAbilityBoostsStep();
    }
    return (
      <div className="space-y-3">
        {renderClassPlayTip()}
        <p className="t-body text-muted-foreground">
          Выбрано: {abilityBoosts.length}/4 (все разные)
        </p>
        <p className="t-caption text-accent bg-accent/10 rounded-lg p-2 border border-accent">
          <strong>Правило legacy:</strong> +2 к характеристике, если её значение
          17 или меньше; +1, если 18 или больше.
        </p>
        <div
          className={`grid grid-cols-2 gap-2 p-1 ${
            abilityBoosts.length < 4
              ? "ring-2 ring-destructive/70 rounded-lg border-destructive/70"
              : ""
          }`}
        >
          {ABILITIES.map((a) => {
            const currentVal = character[
              a.key as keyof Pf2eCharacter
            ] as number;
            const delta = abilityBoostDelta(currentVal);
            const newVal = abilityBoosts.includes(a.key)
              ? currentVal + delta
              : currentVal;
            const currentMod = abilityMod(currentVal);
            const newMod = abilityMod(newVal);
            const selected = abilityBoosts.includes(a.key);
            return (
              <button
                key={a.key}
                type="button"
                onClick={() => toggleAbilityBoost(a.key)}
                disabled={!selected && abilityBoosts.length >= 4}
                className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                  selected
                    ? "border-accent bg-accent/10 ring-1 ring-accent"
                    : "border-input bg-card hover:border-accent"
                } disabled:opacity-40`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 t-body font-bold ${
                    selected
                      ? "border-accent bg-accent/10 text-foreground"
                      : "border-muted-foreground/30 bg-muted text-muted-foreground"
                  }`}
                >
                  {selected ? `+${delta}` : a.label}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="t-caption font-medium text-muted-foreground">
                    {a.label} ({a.short})
                  </div>
                  <div className="t-body font-semibold">
                    {currentVal}{" "}
                    {selected && (
                      <span className="text-primary">→ {newVal}</span>
                    )}
                    <span className="text-muted-foreground ml-1">
                      ({currentMod >= 0 ? "+" : ""}
                      {currentMod}
                      {selected && currentMod !== newMod && (
                        <span className="text-primary">
                          {" → "}
                          {newMod >= 0 ? "+" : ""}
                          {newMod}
                        </span>
                      )}
                    </span>
                  </div>
                  {selected && currentVal >= 18 && (
                    <div className="t-caption text-accent mt-0.5">
                      legacy: +1 (18+)
                    </div>
                  )}
                </div>
                {selected && <Check className="h-4 w-4 text-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function getMaxForSet(setIndex: number): number {
    // Набор происхождения: фиксированные повышения плюс свободные.
    return [ancestry.fixed.length + ancestry.free, 2, 1, 4][setIndex];
  }

  function getAbilityValueAtSet(setIndex: number, key: string): number {
    const base = character[key as keyof Pf2eCharacter] as number;
    let boostCount = 0;
    for (let s = 0; s < setIndex; s++) {
      if (firstLevelBoostSets[s].includes(key)) boostCount++;
    }
    return base + boostCount * 2;
  }

  function renderFirstLevelAbilityBoostsStep() {
    const setIndex = firstLevelBoostStep;
    const set = firstLevelBoostSets[setIndex];
    const max = getMaxForSet(setIndex);
    const label = FIRST_LEVEL_BOOST_STEP_LABELS[setIndex];

    const abilityLabel = (key: string) =>
      ABILITIES.find((a) => a.key === key)?.label ?? key;
    const ancestryDescription =
      ancestry.fixed.length === 0
        ? `Происхождение (${heritage}) — ${ancestry.free} свободных повышения в разные характеристики`
        : `Происхождение (${heritage}) — ${ancestry.fixed
            .map(abilityLabel)
            .join(" и ")} обязательно, плюс ${ancestry.free} свободное` +
          (ancestry.flaw ? `; недостаток: −2 к ${abilityLabel(ancestry.flaw)}` : "");

    const descriptions = [
      ancestryDescription,
      "Предыстория — 1 из списка (сила/лов/тел/муд) + 1 свободное, в разные характеристики",
      "Класс — 1 повышение в ключевую характеристику",
      "4 свободных повышения в разные характеристики",
    ];

    return (
      <div className="space-y-3">
        {renderClassPlayTip()}
        <div className="rounded-lg border bg-accent/10 p-3">
          <div className="flex items-center justify-between mb-1">
            <h4 className="t-body font-semibold text-foreground">
              Набор {setIndex + 1}/4: {label}
            </h4>
            <span className="t-caption text-accent font-medium">
              {set.length}/{max}
            </span>
          </div>
          <p className="t-caption text-accent">{descriptions[setIndex]}</p>
          <div className="flex gap-1 mt-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  i <= setIndex ? "bg-accent/100" : "bg-accent/10"
                }`}
              />
            ))}
          </div>
        </div>

        {setIndex === 1 && renderBackgroundBoostSection()}
        {setIndex === 2 && renderClassBoostSection()}

        {setIndex !== 1 && setIndex !== 2 && (
          <p className="t-caption text-muted-foreground">
            +2 к характеристике (правило 18+ не применяется на 1 уровне)
          </p>
        )}

        <div
          className={`grid grid-cols-2 gap-2 p-1 ${
            (setIndex === 0 && set.length < max) ||
            (setIndex === 1 &&
              (backgroundForcedBoost === null || set.length < 2)) ||
            (setIndex === 2 && classKeyAbility === null) ||
            (setIndex === 3 && set.length < 4)
              ? "ring-2 ring-destructive/70 rounded-lg border-destructive/70"
              : ""
          }`}
        >
          {ABILITIES.map((a) => {
            const isDisabled =
              setIndex === 1 &&
              backgroundForcedBoost !== null &&
              a.key !== backgroundForcedBoost &&
              set.length === 0;
            const isForcedBoostLocked =
              setIndex === 1 &&
              backgroundForcedBoost === a.key &&
              set.includes(a.key) &&
              set.length === 1;

            const totalBoostsAcrossSets = firstLevelBoostSets
              .flat()
              .filter((k) => k === a.key).length;
            const atMaxBoosts = totalBoostsAcrossSets >= 4;
            const alreadyInSet = set.includes(a.key);
            const setFull = set.length >= max && !alreadyInSet;

            // Фиксированные повышения происхождения показываем выбранными,
            // но снять их нельзя: это не выбор игрока.
            const isAncestryFixed =
              setIndex === 0 && ancestry.fixed.includes(a.key);
            const isAncestryFlaw =
              setIndex === 0 && ancestry.flaw === a.key;

            const canSelect =
              !alreadyInSet &&
              !setFull &&
              !atMaxBoosts &&
              !isDisabled &&
              !isForcedBoostLocked &&
              !isAncestryFixed &&
              !isAncestryFlaw;

            return (
              <button
                key={a.key}
                type="button"
                onClick={() => {
                  if (setIndex === 1 && set.length === 0 && !alreadyInSet) {
                    setBackgroundForcedBoost(a.key);
                  }
                  toggleFirstLevelBoost(
                    setIndex,
                    a.key,
                    setIndex === 0 ? ancestry.fixed : []
                  );
                }}
                disabled={
                  isAncestryFixed ||
                  isAncestryFlaw ||
                  (!canSelect && !alreadyInSet)
                }
                className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                  alreadyInSet
                    ? "border-accent bg-accent/10 ring-1 ring-accent"
                    : "border-input bg-card hover:border-accent"
                } disabled:opacity-40 ${
                  isForcedBoostLocked ? "ring-2 ring-chart-3" : ""
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 t-body font-bold ${
                    alreadyInSet
                      ? "border-accent bg-accent/10 text-foreground"
                      : "border-muted-foreground/30 bg-muted text-muted-foreground"
                  }`}
                >
                  {alreadyInSet ? "+2" : a.label}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="t-caption font-medium text-muted-foreground">
                    {a.label} ({a.short})
                    {isForcedBoostLocked && (
                      <span className="text-chart-3 ml-1">(обязательно)</span>
                    )}
                  </div>
                  <div className="t-body font-semibold">
                    {getAbilityValueAtSet(setIndex, a.key)}
                    {alreadyInSet && (
                      <span className="text-primary">
                        {" → "}
                        {getAbilityValueAtSet(setIndex, a.key) + 2}
                      </span>
                    )}
                  </div>
                  {atMaxBoosts && (
                    <div className="t-caption text-destructive mt-0.5">
                      макс. 4 повышения
                    </div>
                  )}
                </div>
                {alreadyInSet && (
                  <Check className="h-4 w-4 text-accent shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderBackgroundBoostSection() {
    const backgroundOptions = [
      "strength",
      "dexterity",
      "constitution",
      "wisdom",
    ];
    return (
      <div
        className={`rounded-lg border bg-chart-3/10 p-3 mb-2 ${
          backgroundForcedBoost === null
            ? "ring-2 ring-destructive/70 border-destructive/70"
            : ""
        }`}
      >
        <p className="t-caption text-chart-3">
          <strong>Обязательное повышение из предыстории:</strong> выберите одну
          характеристику из списка (сила, ловкость, телосложение, мудрость).
          Второе повышение — свободное (в любую другую характеристику).
        </p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {backgroundOptions.map((key) => {
            const ab = ABILITIES.find((a) => a.key === key)!;
            const selected = backgroundForcedBoost === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (!selected) {
                    if (firstLevelBoostSets[1].includes(key)) {
                      setFirstLevelBoostSets((prev) => {
                        const newSets = prev.map((s) => [...s]);
                        newSets[1] = prev[1].filter((k) => k !== key);
                        return newSets;
                      });
                    }
                    setBackgroundForcedBoost(key);
                  }
                }}
                className={`rounded-md border px-3 py-1.5 t-caption transition-all ${
                  selected
                    ? "border-chart-3 bg-chart-3/10 ring-1 ring-chart-3 font-medium"
                    : "border-chart-3 bg-white hover:border-chart-3"
                }`}
              >
                {ab.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderClassBoostSection() {
    const keyAbilities =
      CLASS_KEY_ABILITY[className] ?? CLASS_KEY_ABILITY["следопыт"];
    return (
      <div
        className={`rounded-lg border bg-primary/10 p-3 mb-2 ${
          classKeyAbility === null
            ? "ring-2 ring-destructive/70 border-destructive/70"
            : ""
        }`}
      >
        <p className="t-caption text-primary">
          <strong>Ключевая характеристика класса {className}:</strong> выберите
          характеристику для повышения.
        </p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {keyAbilities.map((key) => {
            const ab = ABILITIES.find((a) => a.key === key)!;
            const selected = classKeyAbility === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setClassKeyAbility(key);
                  if (!firstLevelBoostSets[2].includes(key)) {
                    setFirstLevelBoostSets((prev) => {
                      const newSets = prev.map((s) => [...s]);
                      newSets[2] = [key];
                      return newSets;
                    });
                  }
                }}
                className={`rounded-md border px-3 py-1.5 t-caption transition-all ${
                  selected
                    ? "border-primary bg-primary/10 ring-1 ring-primary font-medium"
                    : "border-primary bg-white hover:border-primary"
                }`}
              >
                {ab.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function filterFeatsBySearch(feats: Feat[]): Feat[] {
    const q = featSearch.trim().toLowerCase();
    if (!q) return feats;
    return feats.filter((f) => f.name.toLowerCase().includes(q));
  }

  function renderAncestryFeatStep() {
    const filtered = filterFeatsBySearch(availableAncestryFeats);
    return (
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={featSearch}
            onChange={(e) => setFeatSearch(e.target.value)}
            placeholder="Поиск таланта по названию..."
            className="pl-8"
          />
        </div>
        <div
          className={`space-y-1.5 ${
            filtered.length > 0 && ancestryFeatId === null
              ? REQUIRED_RING_CLASS
              : ""
          }`}
        >
          {filtered.map((feat) => (
            <FeatCard
              character={character}
              key={feat.id}
              feat={feat}
              selected={ancestryFeatId === feat.id}
              onSelect={() => {
                setAncestryFeatId(feat.id);
                setSelectedSpellIds([]);
                setAmbitionFeatId(null);
                setNaturalSkillIdx(null);
              }}
            />
          ))}
        </div>
        {currentAmbitionFeat &&
          currentStep?.id === "ancestry-feat" &&
          renderAmbitionPicker()}
        {currentNaturalSkillFeat &&
          currentStep?.id === "ancestry-feat" &&
          renderNaturalSkillPicker()}
        {currentSpellcastingFeat &&
          currentStep?.id === "ancestry-feat" &&
          renderSpellPicker()}
        {currentCompanionFeat &&
          currentStep?.id === "ancestry-feat" &&
          renderCompanionPicker()}
        {currentFamiliarFeat &&
          currentStep?.id === "ancestry-feat" &&
          renderFamiliarPicker()}
      </div>
    );
  }

  function renderClassFeaturesStep() {
    if (gainedFeatures.length === 0) {
      return (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-muted-foreground t-body">
            На {newLevel} уровне нет новых классовых особенностей {className}.
          </p>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {gainedFeatures.map((feature, i) => (
          <div
            key={i}
            className="rounded-lg border border-primary bg-primary/10 p-4"
          >
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-primary" />
              <h4 className="t-body font-semibold text-primary">
                {feature.name}
              </h4>
            </div>
            <p className="t-caption text-primary mb-1">{feature.description}</p>
            <p className="t-caption text-primary italic">{feature.effect}</p>
          </div>
        ))}
        {pendingClassChoices.map((choice) => renderClassChoicePicker(choice))}
        {focusGrantingFeatures.length > 0 &&
          availableFocusSpells.length > 0 &&
          renderFocusPicker()}
      </div>
    );
  }

  /**
   * Выбор внутри классовой особенности: ремесло плута, доктрина, кровь, орден.
   *
   * Показывается прямо под списком особенностей — там же, где книга обещает
   * выбор, — и без него шаг не пропускает: раньше игрок читал «Выберите
   * ремесло» и шёл дальше, ничего не выбрав.
   */
  function renderClassChoicePicker(choice: ClassChoice) {
    if (choice.options.length === 0) return null;
    const chosen = classChoiceIds[choice.key] ?? null;
    return (
      <div
        key={choice.key}
        data-testid={`class-choice-${choice.key}`}
        className={`mt-3 rounded-lg border border-accent bg-accent/10 p-3 ${
          chosen === null ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-accent mb-1 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          {choice.title}
        </h4>
        <p className="t-caption text-muted-foreground mb-2">{choice.prompt}</p>
        <div className="space-y-1 max-h-72 overflow-y-auto">
          {choice.options.map((option) => (
            <button
              key={option.id}
              type="button"
              data-testid={`class-choice-option-${option.id}`}
              onClick={() =>
                setClassChoiceIds((prev) => pickChoice(prev, choice.key, option.id))
              }
              className={`w-full rounded-lg border p-2.5 text-left transition-all ${
                chosen === option.id
                  ? "border-accent bg-accent/15 ring-1 ring-accent"
                  : "border-input bg-card hover:border-accent"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="t-body font-medium">
                    {option.name}
                    {option.english ? (
                      <span className="text-muted-foreground font-normal">
                        {" "}
                        ({option.english})
                      </span>
                    ) : null}
                  </span>
                  <p className="t-caption text-muted-foreground mt-0.5">
                    {option.short}
                  </p>
                  {option.effect.keyAbility && (
                    <p className="t-caption text-accent mt-0.5">
                      Ключевая характеристика:{" "}
                      {abilityLabel(option.effect.keyAbility)}
                    </p>
                  )}
                </div>
                {chosen === option.id && (
                  <Check className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  function renderClassFeatStep() {
    const filtered = filterFeatsBySearch(availableClassFeats);
    return (
      <div className="space-y-3">
        <h4 className="t-body font-semibold text-foreground mb-2 flex items-center gap-1.5">
          <Sword className="h-3.5 w-3.5" />
          Классовый талант {className} ({newLevel} уровень)
        </h4>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={featSearch}
            onChange={(e) => setFeatSearch(e.target.value)}
            placeholder="Поиск таланта по названию..."
            className="pl-8"
          />
        </div>
        {filtered.length === 0 ? (
          <p className="t-body text-muted-foreground">
            {availableClassFeats.length === 0
              ? "Нет доступных классовых талантов для этого уровня"
              : "Ничего не найдено по вашему запросу"}
          </p>
        ) : (
          <div
            className={`space-y-1.5 ${
              filtered.length > 0 && classFeatId === null
                ? REQUIRED_RING_CLASS
                : ""
            }`}
          >
            {filtered.map((feat) => (
              <FeatCard
                character={character}
                key={feat.id}
                feat={feat}
                selected={classFeatId === feat.id}
                onSelect={() => {
                  setClassFeatId(feat.id);
                  setSelectedSpellIds([]);
                  setCompanionId(null);
                  setFamiliarId(null);
                  setTerrainId(null);
                  setTerrainSourceName(null);
                }}
              />
            ))}
          </div>
        )}
        {currentSpellcastingFeat &&
          currentStep?.id === "class-feat" &&
          renderSpellPicker()}
        {currentCompanionFeat &&
          currentStep?.id === "class-feat" &&
          renderCompanionPicker()}
        {currentFamiliarFeat &&
          currentStep?.id === "class-feat" &&
          renderFamiliarPicker()}
        {currentTerrainFeat &&
          currentStep?.id === "class-feat" &&
          renderTerrainPicker()}
      </div>
    );
  }

  function renderSkillFeatStep() {
    const filtered = filterFeatsBySearch(availableSkillFeats);
    return (
      <div className="space-y-3">
        <h4 className="t-body font-semibold text-foreground mb-2 flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5" />
          Талант навыка
        </h4>
        {hiddenSkillFeatCount > 0 && (
          <p className="t-caption text-muted-foreground">
            Скрыто черт: {hiddenSkillFeatCount} — для них не хватает владения
            навыком. Повысьте навык, и они появятся.
          </p>
        )}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={featSearch}
            onChange={(e) => setFeatSearch(e.target.value)}
            placeholder="Поиск таланта по названию..."
            className="pl-8"
          />
        </div>
        {filtered.length === 0 ? (
          <p className="t-body text-muted-foreground">Ничего не найдено</p>
        ) : (
          <div
            className={`space-y-1.5 ${
              filtered.length > 0 && skillFeatId === null
                ? REQUIRED_RING_CLASS
                : ""
            }`}
          >
            {filtered.map((feat) => (
              <FeatCard
                character={character}
                key={feat.id}
                feat={feat}
                selected={skillFeatId === feat.id}
                onSelect={() => {
                  setSkillFeatId(feat.id);
                  setSelectedSpellIds([]);
                  setCompanionId(null);
                  setFamiliarId(null);
                  setTerrainId(null);
                  setTerrainSourceName(null);
                }}
              />
            ))}
          </div>
        )}
        {currentSpellcastingFeat &&
          currentStep?.id === "skill-feat" &&
          renderSpellPicker()}
        {currentCompanionFeat &&
          currentStep?.id === "skill-feat" &&
          renderCompanionPicker()}
        {currentFamiliarFeat &&
          currentStep?.id === "skill-feat" &&
          renderFamiliarPicker()}
        {currentTerrainFeat &&
          currentStep?.id === "skill-feat" &&
          renderTerrainPicker()}
      </div>
    );
  }

  function renderGeneralFeatStep() {
    const filtered = filterFeatsBySearch(availableGeneralFeats);
    return (
      <div className="space-y-3">
        <h4 className="t-body font-semibold text-foreground mb-2 flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          Общий талант
        </h4>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={featSearch}
            onChange={(e) => setFeatSearch(e.target.value)}
            placeholder="Поиск таланта по названию..."
            className="pl-8"
          />
        </div>
        {filtered.length === 0 ? (
          <p className="t-body text-muted-foreground">Ничего не найдено</p>
        ) : (
          <div
            className={`space-y-1.5 ${
              filtered.length > 0 && generalFeatId === null
                ? REQUIRED_RING_CLASS
                : ""
            }`}
          >
            {filtered.map((feat) => (
              <FeatCard
                character={character}
                key={feat.id}
                feat={feat}
                selected={generalFeatId === feat.id}
                onSelect={() => {
                  setGeneralFeatId(feat.id);
                  setSelectedSpellIds([]);
                }}
              />
            ))}
          </div>
        )}
        {currentSpellcastingFeat &&
          currentStep?.id === "general-feat" &&
          renderSpellPicker()}
        {currentCompanionFeat &&
          currentStep?.id === "general-feat" &&
          renderCompanionPicker()}
        {currentFamiliarFeat &&
          currentStep?.id === "general-feat" &&
          renderFamiliarPicker()}
        {currentAcumenFeat && renderAcumenPicker()}
        {currentWeaponProfFeat && renderAdvancedWeaponPicker()}
      </div>
    );
  }

  /**
   * «Острый ум»: игрок выбирает одну защиту, и она поднимается до эксперта
   * (мастера на 17). Без этого выбора черта была строкой в списке и не давала
   * ничего.
   */
  function renderAcumenPicker() {
    if (!currentAcumenFeat) return null;
    const granted = newLevel >= 17 ? "мастером" : "экспертом";
    return (
      <div className="mt-3 rounded-lg border border-chart-2/40 bg-chart-2/5 p-3">
        <p className="t-body font-semibold text-foreground mb-1.5">
          Что оттачивает «{currentAcumenFeat.name}»
        </p>
        <p className="t-caption text-muted-foreground mb-2">
          Выбранная защита становится {granted}. На 17 уровне ранг вырастет до
          мастера сам.
        </p>
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 ${
            acumenTrack === null ? REQUIRED_RING_CLASS : ""
          }`}
        >
          {(Object.keys(ACUMEN_TRACK_LABELS) as AcumenTrack[]).map((track) => {
            const sel = acumenTrack === track;
            const current = oldSaveProfs[track];
            return (
              <button
                key={track}
                type="button"
                onClick={() => setAcumenTrack(sel ? null : track)}
                className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-all ${
                  sel
                    ? "border-chart-2 bg-chart-2/10 ring-1 ring-chart-2"
                    : "border-input bg-card hover:border-chart-2"
                }`}
              >
                <span className="t-body font-medium">
                  {ACUMEN_TRACK_LABELS[track]}
                  <span className="ml-1 t-caption font-normal text-muted-foreground">
                    сейчас {PROFICIENCY_LABELS[current] ?? current}
                  </span>
                </span>
                {sel && <Check className="h-4 w-4 text-chart-2 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /**
   * Третье взятие «Владения оружием» даёт одно продвинутое оружие по выбору.
   * Без выбора черта была бы строкой в списке: первые две ступени — категории
   * целиком, а третья — конкретное оружие, и выдать её «на глаз» значило бы
   * завысить персонажа.
   */
  function renderAdvancedWeaponPicker() {
    if (!currentWeaponProfFeat) return null;
    return (
      <div className="mt-3 rounded-lg border border-chart-2/40 bg-chart-2/5 p-3">
        <p className="t-body font-semibold text-foreground mb-1.5">
          Какое продвинутое оружие освоено
        </p>
        <p className="t-caption text-muted-foreground mb-2">
          Простым и воинским оружием вы уже владеете, поэтому это взятие даёт
          обучение одному продвинутому оружию на ваш выбор.
        </p>
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 ${
            advancedWeapon === null ? REQUIRED_RING_CLASS : ""
          }`}
          data-testid="advanced-weapon-picker"
        >
          {advancedWeapons.map((name) => {
            const sel = advancedWeapon === name;
            return (
              <button
                key={name}
                type="button"
                aria-label={`Продвинутое оружие: ${name}`}
                onClick={() => setAdvancedWeapon(sel ? null : name)}
                className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-all ${
                  sel
                    ? "border-chart-2 bg-chart-2/10 ring-1 ring-chart-2"
                    : "border-input bg-card hover:border-chart-2"
                }`}
              >
                <span className="t-body font-medium">{name}</span>
                {sel && <Check className="h-4 w-4 text-chart-2 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderSkillIncreaseStep() {
    if (increasableSkills.length === 0) {
      return (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-muted-foreground t-body">
            Нет навыков, которые можно повысить (ограничение ранга:{" "}
            {PROFICIENCY_LABELS[maxSkillRank]})
          </p>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <p className="t-caption text-muted-foreground mb-2">
          Максимальный доступный ранг:{" "}
          <Badge variant="secondary" className="t-caption">
            {PROFICIENCY_LABELS[maxSkillRank]}
          </Badge>
          {" — "}
          эксперт с 3 ур., мастер с 7 ур., легенда с 15 ур.
        </p>
        <div
          className={`space-y-1.5 ${
            increasableSkills.length > 0 && skillIncreaseIdx === null
              ? REQUIRED_RING_CLASS
              : ""
          }`}
        >
          {increasableSkills.map((s) => {
            const curIdx = getProficiencyRankIndex(s.proficiencyLevel);
            const nextRank = PROFICIENCY_RANK_ORDER[curIdx + 1];
            return (
              <button
                key={s.index}
                type="button"
                onClick={() => setSkillIncreaseIdx(s.index)}
                className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition-all ${
                  skillIncreaseIdx === s.index
                    ? "border-accent bg-accent/10 ring-1 ring-accent"
                    : "border-input bg-card hover:border-accent"
                }`}
              >
                <span className="t-body font-medium">{s.name}</span>
                <div className="flex items-center gap-2">
                  <span className="t-caption text-muted-foreground">
                    +
                    {computeSkillTotal(
                      character.level,
                      s,
                      !!character.veteran,
                      character.armorCheckPenalty ?? 0
                    )}
                  </span>
                  <Badge variant="secondary" className="t-caption">
                    {PROFICIENCY_LABELS[s.proficiencyLevel]}
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  <Badge className="bg-accent/10 text-foreground hover:bg-accent/10 t-caption">
                    {PROFICIENCY_LABELS[nextRank]}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function toggleInitialSkill(idx: number) {
    setInitialSkillIndices((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= initialSkillCount) return prev;
      return [...prev, idx];
    });
  }

  function renderInitialSkillsStep() {
    const intMod = abilityMod(boostedIntelligence);
    const classBase = baseSkillCountForClass(className);
    const baseCount = classBase + intMod;
    const totalCount = baseCount;
    return (
      <div className="space-y-3">
        <div className="rounded-lg border bg-accent/10 p-3 t-body">
          <p className="font-medium text-foreground">
            {className.charAt(0).toUpperCase() + className.slice(1)} получает{" "}
            {baseCount} изученных навыков ({classBase} + мод. ИНТ
            {intMod >= 0 ? "+" : ""}
            {intMod})
          </p>
          <p className="t-caption text-accent mt-1">
            Выбрано: {initialSkillIndices.length}/{totalCount}
          </p>
        </div>
        <div
          className={`space-y-1.5 ${
            initialSkillIndices.length < initialSkillCount
              ? REQUIRED_RING_CLASS
              : ""
          }`}
        >
          {character.skills.map((s, i) => {
            const selected = initialSkillIndices.includes(i);
            const newTotal = computeSkillTotal(
              newLevel,
              { ...s, proficiencyLevel: "trained" },
              !!character.veteran,
              character.armorCheckPenalty ?? 0
            );
            return (
              <button
                key={s.name}
                type="button"
                onClick={() => toggleInitialSkill(i)}
                disabled={!selected && initialSkillIndices.length >= totalCount}
                className={`flex w-full items-center justify-between rounded-lg border p-2.5 text-left transition-all ${
                  selected
                    ? "border-accent bg-accent/10 ring-1 ring-accent"
                    : "border-input bg-card hover:border-accent"
                } disabled:opacity-40`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded t-caption font-bold ${
                      selected
                        ? "bg-accent/10 text-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {selected ? "T" : "—"}
                  </div>
                  <span className="t-body font-medium">{s.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="t-caption text-muted-foreground">
                    {selected ? `${newTotal >= 0 ? "+" : ""}${newTotal}` : "—"}
                  </span>
                  {selected && (
                    <Badge className="bg-accent/10 text-foreground hover:bg-accent/10 t-caption">
                      Изучено
                    </Badge>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderProficienciesStep() {
    const oldPerceptionProf = oldSaveProfs.perception;
    const oldFortProf = oldSaveProfs.fortitude;
    const oldReflexProf = oldSaveProfs.reflex;
    const oldWillProf = oldSaveProfs.will;
    const oldClassDcProf = oldSaveProfs.classDc;
    const oldArmorProfLevel =
      character.level >= 11 ? ("expert" as const) : ("trained" as const);

    const profChanged = (old: string, cur: string) =>
      old !== cur ? (
        <span className="text-primary ml-1">
          ({PROFICIENCY_LABELS[old]} → {PROFICIENCY_LABELS[cur]})
        </span>
      ) : null;

    return (
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-4">
          <h4 className="t-body font-semibold text-foreground mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent" />
            Обновление владений — {className}
          </h4>
          <div className="grid gap-2 t-body">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Внимательность</span>
              <span className="font-semibold">
                {PROFICIENCY_LABELS[saveProfs.perception]}
                {profChanged(oldPerceptionProf, saveProfs.perception)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Стойкость</span>
              <span className="font-semibold">
                {PROFICIENCY_LABELS[saveProfs.fortitude]}
                {profChanged(oldFortProf, saveProfs.fortitude)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Рефлексы</span>
              <span className="font-semibold">
                {PROFICIENCY_LABELS[saveProfs.reflex]}
                {profChanged(oldReflexProf, saveProfs.reflex)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Воля</span>
              <span className="font-semibold">
                {PROFICIENCY_LABELS[saveProfs.will]}
                {profChanged(oldWillProf, saveProfs.will)}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Классовая сложность (КС)
              </span>
              <span className="font-semibold">
                {PROFICIENCY_LABELS[saveProfs.classDc]}
                {profChanged(oldClassDcProf, saveProfs.classDc)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Броня ({className})</span>
              <span className="font-semibold">
                {PROFICIENCY_LABELS[armorProf]}
                {profChanged(oldArmorProfLevel, armorProf)}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Оружие</span>
              <span className="font-semibold">{classProf}</span>
            </div>
          </div>
        </div>
        {gainedFeatures.length > 0 && (
          <div className="rounded-lg border bg-primary/10 p-4">
            <h4 className="t-body font-semibold text-primary mb-2 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" />
              Новые особенности на {newLevel} уровне
            </h4>
            {gainedFeatures.map((f, i) => (
              <p key={i} className="t-caption text-primary">
                • {f.name}
              </p>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderHpStep() {
    const newConMod = abilityMod(computedChanges.newCharacter.constitution);
    const hpGain = isFirstLevel
      ? ancestryHp + classHp + newConMod
      : classHp + newConMod;
    return (
      <div className="space-y-4">
        <div className="rounded-lg border bg-card p-4">
          <h4 className="t-body font-semibold text-foreground mb-3 flex items-center gap-2">
            <Heart className="h-4 w-4 text-destructive" />
            {isFirstLevel ? "Стартовые хиты" : "Расчёт хитов за уровень"}
          </h4>
          <div className="grid gap-2 t-body">
            {isFirstLevel ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Происхождение ({heritage})
                  </span>
                  <span className="font-semibold">{ancestryHp}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Класс ({className}) — базовые хиты
                  </span>
                  <span className="font-semibold">{classHp}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Модификатор ТЕЛ ({newConMod >= 0 ? "+" : ""}
                    {newConMod})
                  </span>
                  <span className="font-semibold">
                    {newConMod >= 0 ? "+" : ""}
                    {newConMod}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between font-semibold">
                  <span>Стартовые хиты</span>
                  <span className="text-primary">{hpGain}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Базовые хиты класса ({className})
                  </span>
                  <span className="font-semibold">{classHp}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Модификатор ТЕЛ ({newConMod >= 0 ? "+" : ""}
                    {newConMod})
                  </span>
                  <span className="font-semibold">
                    {newConMod >= 0 ? "+" : ""}
                    {newConMod}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between font-semibold">
                  <span>Прибавка хитов за уровень</span>
                  <span className="text-primary">+{hpGain}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Текущие хиты</span>
                  <span className="font-semibold">
                    {character.hpMax} → {computedChanges.newCharacter.hpMax}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderSpellPicker() {
    const spells = availableSpellsForFeat;
    if (!currentSpellcastingFeat || spells.length === 0) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-chart-4 bg-chart-4/10 p-3 ${
          selectedSpellIds.length < 1 ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-chart-4 mb-2 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Выберите заклинание для &laquo;{currentSpellcastingFeat.name}&raquo;
        </h4>
        <p className="t-caption text-chart-4 mb-2">
          Доступны заклинания {currentSpellcastingFeat.level} уровня
        </p>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {spells.map((spell) => {
            const sel = selectedSpellIds.includes(spell.id);
            return (
              <button
                key={spell.id}
                type="button"
                onClick={() => setSelectedSpellIds(sel ? [] : [spell.id])}
                className={`w-full rounded-md border p-2 text-left transition-all ${
                  sel
                    ? "border-chart-4 bg-chart-4/10 ring-1 ring-chart-4"
                    : "border-chart-4 bg-white hover:border-chart-4"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="t-caption font-medium">{spell.name}</div>
                    <div className="t-caption text-muted-foreground line-clamp-1">
                      {spell.description}
                    </div>
                  </div>
                  {sel && (
                    <Check className="h-3.5 w-3.5 text-chart-4 shrink-0 mt-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
        {selectedSpellIds.length > 0 && (
          <p className="t-caption text-primary mt-1.5">
            Выбрано: {selectedSpellIds.length}
          </p>
        )}
      </div>
    );
  }

  function renderFocusPicker() {
    const focuses = availableFocusSpells;
    if (focuses.length === 0) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-chart-3 bg-chart-3/10 p-3 ${
          selectedFocusIds.length < requiredFocusCount
            ? "ring-2 ring-destructive/70"
            : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-chart-3 mb-2 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Выберите фокусы ({selectedFocusIds.length}/{requiredFocusCount})
        </h4>
        <p className="t-caption text-chart-3 mb-2">
          {focusGrantingFeatures.map((f) => f.name).join(", ")}
        </p>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {focuses.map((focus) => {
            const sel = selectedFocusIds.includes(focus.id);
            return (
              <button
                key={focus.id}
                type="button"
                onClick={() =>
                  setSelectedFocusIds((prev) => {
                    if (prev.includes(focus.id))
                      return prev.filter((id) => id !== focus.id);
                    if (prev.length >= requiredFocusCount) return prev;
                    return [...prev, focus.id];
                  })
                }
                disabled={!sel && selectedFocusIds.length >= requiredFocusCount}
                className={`w-full rounded-md border p-2 text-left transition-all disabled:opacity-40 ${
                  sel
                    ? "border-chart-3 bg-chart-3/10 ring-1 ring-chart-3"
                    : "border-chart-3 bg-white hover:border-chart-3"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="t-caption font-medium">{focus.name}</div>
                    <div className="t-caption text-muted-foreground line-clamp-1">
                      {focus.description}
                    </div>
                  </div>
                  {sel && (
                    <Check className="h-3.5 w-3.5 text-chart-3 shrink-0 mt-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderCompanionPicker() {
    if (!currentCompanionFeat || companionTypes.length === 0) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-primary bg-primary/10 p-3 ${
          companionId === null ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-primary mb-2 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Выберите спутника для &laquo;{currentCompanionFeat.name}&raquo;
        </h4>
        <p className="t-caption text-primary mb-2">Ваш верный спутник-животное</p>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {companionTypes.map((ct) => {
            const sel = companionId === ct.id;
            return (
              <button
                key={ct.id}
                type="button"
                onClick={() => setCompanionId(sel ? null : ct.id)}
                className={`w-full rounded-md border p-2 text-left transition-all ${
                  sel
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-primary bg-white hover:border-primary"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="t-caption font-medium">{ct.name}</div>
                    <div className="t-caption text-muted-foreground line-clamp-1">
                      {ct.description}
                    </div>
                    <div className="t-caption text-primary mt-1">
                      {ct.effect}
                    </div>
                    <div className="t-caption text-muted-foreground mt-0.5">
                      {ct.size} | ОЗ {companionHp(ct, character.level)} | КД{" "}
                      {companionAc(ct, character.level)} | {ct.speed} |{" "}
                      {ct.attacks
                        .map((a) => companionAttackLine(ct, a, character.level))
                        .join(", ")}
                    </div>
                    <div className="t-caption text-muted-foreground mt-0.5">
                      Навык: {ct.skill}. Манёвр: {ct.advancedManeuver}
                    </div>
                  </div>
                  {sel && (
                    <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
        {companionId && (
          <p className="t-caption text-primary mt-1.5">Выбран спутник</p>
        )}
      </div>
    );
  }

  function renderFamiliarPicker() {
    if (!currentFamiliarFeat || familiarTypes.length === 0) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-chart-3 bg-chart-3/10 p-3 ${
          familiarId === null ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-chart-3 mb-2 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Выберите фамильяра для &laquo;{currentFamiliarFeat.name}&raquo;
        </h4>
        <p className="t-caption text-chart-3 mb-2">Ваш магический спутник</p>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {familiarTypes.map((ft) => {
            const sel = familiarId === ft.id;
            return (
              <button
                key={ft.id}
                type="button"
                onClick={() => setFamiliarId(sel ? null : ft.id)}
                className={`w-full rounded-md border p-2 text-left transition-all ${
                  sel
                    ? "border-chart-3 bg-chart-3/10 ring-1 ring-chart-3"
                    : "border-chart-3 bg-white hover:border-chart-3"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="t-caption font-medium">{ft.name}</div>
                    <div className="t-caption text-muted-foreground line-clamp-1">
                      {ft.description}
                    </div>
                    <div className="t-caption text-chart-3 mt-1">
                      {ft.effect}
                    </div>
                    <div className="t-caption text-muted-foreground mt-0.5">
                      Умения выбираются каждый день, а не породой
                    </div>
                  </div>
                  {sel && (
                    <Check className="h-3.5 w-3.5 text-chart-3 shrink-0 mt-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
        {familiarId && (
          <p className="t-caption text-chart-3 mt-1.5">Выбран фамильяр</p>
        )}
      </div>
    );
  }

  function renderAmbitionPicker() {
    if (!currentAmbitionFeat) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-chart-4 bg-chart-4/10 p-3 ${
          ambitionFeatId === null && ambitionClassFeats.length > 0
            ? "ring-2 ring-destructive/70"
            : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-chart-4 mb-1 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Дополнительный выбор: классовый талант 1 уровня
        </h4>
        <p className="t-caption text-chart-4 mb-2">
          «{currentAmbitionFeat.name}» даёт дополнительный классовый талант 1
          уровня вашего класса. Выберите его ниже.
        </p>
        {ambitionClassFeats.length === 0 ? (
          <p className="t-caption text-muted-foreground">
            Нет доступных классовых талантов 1 уровня для этого класса.
          </p>
        ) : (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {ambitionClassFeats.map((feat) => {
              const sel = ambitionFeatId === feat.id;
              return (
                <FeatCard
                  character={character}
                  key={feat.id}
                  feat={feat}
                  selected={sel}
                  onSelect={() => setAmbitionFeatId(sel ? null : feat.id)}
                />
              );
            })}
          </div>
        )}
        {ambitionFeatId && (
          <p className="t-caption text-chart-4 mt-1.5">
            Выбран дополнительный классовый талант
          </p>
        )}
      </div>
    );
  }

  function renderNaturalSkillPicker() {
    if (!currentNaturalSkillFeat) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-chart-4 bg-chart-4/10 p-3 ${
          naturalSkillIdx === null ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-chart-4 mb-1 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Дополнительный выбор: навык для изучения или повышения
        </h4>
        <p className="t-caption text-chart-4 mb-2">
          «{currentNaturalSkillFeat.name}» даёт вам обучение (trained) в одном
          навыке по вашему выбору. Если вы уже обучены этому навыку, его ранг
          владения повышается на одну ступень.
        </p>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {character.skills.map((s, i) => {
            const curIdx = getProficiencyRankIndex(s.proficiencyLevel);
            const canIncrease =
              curIdx >= 0 && curIdx < PROFICIENCY_RANK_ORDER.length - 1;
            const nextRank =
              PROFICIENCY_RANK_ORDER[
                Math.min(curIdx + 1, PROFICIENCY_RANK_ORDER.length - 1)
              ];
            const sel = naturalSkillIdx === i;
            return (
              <button
                key={s.name}
                type="button"
                onClick={() => setNaturalSkillIdx(sel ? null : i)}
                disabled={!canIncrease}
                className={`flex w-full items-center justify-between rounded-lg border p-2.5 text-left transition-all ${
                  sel
                    ? "border-chart-4 bg-chart-4/10 ring-1 ring-chart-4"
                    : "border-input bg-card hover:border-chart-4"
                } disabled:opacity-40`}
              >
                <span className="t-body font-medium">{s.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="t-caption text-muted-foreground">
                    +
                    {computeSkillTotal(
                      character.level,
                      s,
                      !!character.veteran,
                      character.armorCheckPenalty ?? 0
                    )}
                  </span>
                  <Badge variant="secondary" className="t-caption">
                    {PROFICIENCY_LABELS[s.proficiencyLevel]}
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  <Badge className="bg-chart-4/10 text-foreground hover:bg-chart-4/10 t-caption">
                    {PROFICIENCY_LABELS[nextRank]}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>
        {naturalSkillIdx !== null && (
          <p className="t-caption text-chart-4 mt-1.5">
            Выбран навык: {character.skills[naturalSkillIdx]?.name}
          </p>
        )}
      </div>
    );
  }

  function renderTerrainPicker() {
    if (!currentTerrainFeat) return null;
    return (
      <div
        className={`mt-3 rounded-lg border border-chart-2 bg-chart-2/10 p-3 ${
          terrainId === null ? "ring-2 ring-destructive/70" : ""
        }`}
      >
        <h4 className="t-caption font-semibold text-chart-2 mb-1 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          Дополнительный выбор:{" "}
          {terrainKind === "prey" ? "вид добычи" : "местность"} для «
          {currentTerrainFeat.name}»
        </h4>
        <p className="t-caption text-chart-2 mb-2">
          {currentTerrainFeat.id === TERRAIN_EXPERTISE_FEAT_ID
            ? "«Знание местности» даёт вам бонус +1 к проверкам Выживания в выбранной местности. Выберите тип местности."
            : "«Хозяин местности» даёт вам бонус окружения +2 к Инициативе, Восприятию, Скрытности и Выживанию в выбранной местности. Выберите тип местности."}
        </p>
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {(
            [
              ["terrain", "Местность"],
              ["prey", "Вид добычи"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTerrainKind(key)}
              data-active={terrainKind === key}
              className="rounded-full border border-border px-3 py-1 t-caption font-medium text-muted-foreground transition-colors data-[active=true]:border-chart-2 data-[active=true]:bg-chart-2 data-[active=true]:text-white"
            >
              {label}
            </button>
          ))}
        </div>
        {terrainKind === "prey" && (
          <p className="mb-2 t-caption text-muted-foreground">
            Домашнее правило: бонус привязан не к местности, а к виду
            противника. Механика та же, меняется только то, за кем вы ходите.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto">
          {(terrainKind === "prey" ? PREY_OPTIONS : TERRAIN_OPTIONS).map((t) => {
            const sel = terrainId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTerrainId(sel ? null : t.id);
                  setTerrainSourceName(sel ? null : currentTerrainFeat.name);
                }}
                className={`flex flex-col rounded-lg border p-2.5 text-left transition-all ${
                  sel
                    ? "border-chart-2 bg-chart-2/10 ring-1 ring-chart-2"
                    : "border-input bg-card hover:border-chart-2"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="t-body font-medium">
                    {t.name}
                    <span className="ml-1 t-caption font-normal text-muted-foreground">
                      ({t.englishName})
                    </span>
                  </span>
                  {sel && <Check className="h-4 w-4 text-chart-2 shrink-0" />}
                </div>
                <p className="t-caption text-muted-foreground mt-0.5 leading-snug">
                  {t.description}
                </p>
              </button>
            );
          })}
        </div>
        {terrainId !== null && (
          <p className="t-caption text-chart-2 mt-1.5">
            Выбрана местность:{" "}
            {TERRAIN_OPTIONS.find((t) => t.id === terrainId)?.name}
          </p>
        )}
      </div>
    );
  }

  function renderSummaryStep() {
    const c = computedChanges.newCharacter;
    const featHpBonus = computedChanges.featHpBonus;
    const featSpeedBonus = computedChanges.featSpeedBonus;
    return (
      <div className="space-y-4">
        <div className="rounded-lg border bg-primary/10 p-4">
          <h4 className="t-body font-semibold text-primary mb-2 flex items-center gap-1.5">
            <Check className="h-4 w-4" />
            Итог: уровень {newLevel} — пересчёт всех чисел
          </h4>
          <div className="grid gap-1.5 t-body">
            <div className="flex justify-between">
              <span>Уровень</span>
              <span className="font-semibold">
                {character.level} → {newLevel}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Хиты макс.</span>
              <span className="font-semibold">
                {character.hpMax} → {c.hpMax}
                <span className="text-primary ml-1">
                  (+{c.hpMax - character.hpMax})
                </span>
              </span>
            </div>
            <Separator />
            {/* Показываем то же, что покажет лист: считаем по правилам, а не
                сравниваем хранимые поля. Иначе у персонажа, заведённого руками,
                итог выглядел как «0 → 12», хотя лист и до повышения знал
                книжное число. */}
            <div className="flex justify-between">
              <span>КД</span>
              <span className="font-semibold">
                {computeAc(character, 0)} → {computeAc(c, 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Стойкость</span>
              <span className="font-semibold">
                {computeSave(character, "fortitude")} →{" "}
                {computeSave(c, "fortitude")}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Рефлексы</span>
              <span className="font-semibold">
                {computeSave(character, "reflex")} → {computeSave(c, "reflex")}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Воля</span>
              <span className="font-semibold">
                {computeSave(character, "will")} → {computeSave(c, "will")}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Классовая сложность</span>
              <span className="font-semibold">
                {character.classDc} → {c.classDc}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Внимательность</span>
              <span className="font-semibold">
                {perceptionTotal(character)} → {perceptionTotal(c)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Скорость</span>
              <span className="font-semibold">
                {character.speed} → {c.speed}
                {featSpeedBonus > 0 && (
                  <span className="text-primary ml-1">(+{featSpeedBonus})</span>
                )}
              </span>
            </div>
            <Separator />
            {ABILITIES.map((a) => {
              const oldVal = character[a.key as keyof Pf2eCharacter] as number;
              const newVal = c[a.key as keyof Pf2eCharacter] as number;
              if (oldVal === newVal) return null;
              return (
                <div key={a.key} className="flex justify-between">
                  <span>
                    {a.label} ({a.short})
                  </span>
                  <span className="font-semibold">
                    {oldVal} → {newVal}
                    <span className="text-primary ml-1">
                      (мод: {abilityMod(oldVal)} → {abilityMod(newVal)})
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {abilityBoosts.length > 0 && !isFirstLevel && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Усиления характеристик
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {abilityBoosts.map((key) => {
                const a = ABILITIES.find((ab) => ab.key === key)!;
                const oldVal = character[key as keyof Pf2eCharacter] as number;
                const delta = abilityBoostDelta(oldVal);
                return (
                  <Badge key={key} variant="outline" className="bg-accent/10">
                    {a.label} {oldVal} → {oldVal + delta}
                  </Badge>
                );
              })}
            </div>
          </div>
        )}

        {isFirstLevel && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Повышения характеристик (4 набора)
            </h4>
            <div className="space-y-2">
              {firstLevelBoostSets.map((set, si) => {
                if (set.length === 0) return null;
                return (
                  <div key={si}>
                    <p className="t-caption text-muted-foreground font-medium mb-1">
                      {FIRST_LEVEL_BOOST_STEP_LABELS[si]}:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {set.map((key) => {
                        const a = ABILITIES.find((ab) => ab.key === key)!;
                        const oldVal = character[
                          key as keyof Pf2eCharacter
                        ] as number;
                        return (
                          <Badge
                            key={key}
                            variant="outline"
                            className="bg-accent/10"
                          >
                            {a.label} {oldVal} → {oldVal + 2}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {firstLevelBoostSets.some((s) => s.length > 0) && (
                <Separator className="my-1" />
              )}
              <div className="flex flex-wrap gap-1">
                {(() => {
                  const all = firstLevelBoostSets.flat();
                  const counts: Record<string, number> = {};
                  for (const key of all) {
                    counts[key] = (counts[key] || 0) + 1;
                  }
                  return Object.entries(counts).map(([key, count]) => {
                    const a = ABILITIES.find((ab) => ab.key === key)!;
                    const oldVal = character[
                      key as keyof Pf2eCharacter
                    ] as number;
                    return (
                      <Badge
                        key={key}
                        variant="outline"
                        className="bg-primary/10"
                      >
                        {a.label}: {oldVal} → {oldVal + count * 2} (×
                        {count})
                      </Badge>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        )}

        {(featHpBonus > 0 || featSpeedBonus > 0) && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-muted-foreground mb-1.5">
              Бонусы от выбранных талантов
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {featHpBonus > 0 && (
                <Badge variant="outline" className="bg-primary/10">
                  +{featHpBonus} ОЗ за уровень (×{newLevel}: +
                  {featHpBonus * newLevel} ОЗ)
                </Badge>
              )}
              {featSpeedBonus > 0 && (
                <Badge variant="outline" className="bg-accent/10">
                  +{featSpeedBonus} к скорости передвижения
                </Badge>
              )}
            </div>
          </div>
        )}

        {ancestryFeatId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Родовой талант
            </h4>
            <Badge variant="outline" className="bg-chart-4/10">
              {
                availableAncestryFeats.find((f) => f.id === ancestryFeatId)
                  ?.name
              }
            </Badge>
            {ambitionFeatId && (
              <div className="mt-2 rounded-md border border-chart-4/40 bg-chart-4/10 p-2">
                <p className="t-caption font-semibold text-chart-4 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Дополнительный выбор (Природная амбиция)
                </p>
                <Badge variant="outline" className="bg-chart-4/10 mt-1">
                  {
                    ambitionClassFeats.find((f) => f.id === ambitionFeatId)
                      ?.name
                  }
                </Badge>
              </div>
            )}
            {naturalSkillIdx !== null && (
              <div className="mt-2 rounded-md border border-chart-4/40 bg-chart-4/10 p-2">
                <p className="t-caption font-semibold text-chart-4 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Дополнительный выбор (Природный навык)
                </p>
                <Badge variant="outline" className="bg-chart-4/10 mt-1">
                  {character.skills[naturalSkillIdx]?.name}
                </Badge>
              </div>
            )}
          </div>
        )}

        {gainedFeatures.length > 0 && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Классовые особенности
            </h4>
            <div className="space-y-0.5">
              {gainedFeatures.map((f, i) => (
                <div key={i} className="t-caption">
                  <span className="font-medium">{f.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {pendingClassChoices.map((choice) => {
          const option = optionById(choice, classChoiceIds[choice.key]);
          if (!option) return null;
          return (
            <div key={choice.key} className="rounded-lg border bg-card p-3">
              <h4 className="t-caption font-semibold text-foreground mb-1.5">
                {choice.title}
              </h4>
              <Badge variant="outline" className="bg-chart-4/10">
                {option.name}
              </Badge>
              <p className="mt-1 t-caption text-muted-foreground">
                {option.short}
              </p>
            </div>
          );
        })}

        {companionId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-primary mb-1.5">
              Спутник
            </h4>
            <Badge variant="outline" className="bg-primary/10">
              {companionTypes.find((c) => c.id === companionId)?.name}
            </Badge>
          </div>
        )}

        {familiarId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-chart-3 mb-1.5">
              Фамильяр
            </h4>
            <Badge variant="outline" className="bg-chart-3/10">
              {familiarTypes.find((f) => f.id === familiarId)?.name}
            </Badge>
          </div>
        )}

        {classFeatId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Классовый талант
            </h4>
            <Badge variant="outline" className="bg-chart-3/10">
              {availableClassFeats.find((f) => f.id === classFeatId)?.name}
            </Badge>
          </div>
        )}

        {terrainId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-chart-2 mb-1.5">
              {terrainSourceName ?? "Местность"}
            </h4>
            <Badge variant="outline" className="bg-chart-2/10">
              {TERRAIN_OPTIONS.find((t) => t.id === terrainId)?.name}
            </Badge>
          </div>
        )}

        {selectedSpellIds.length > 0 && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-chart-4 mb-1.5">
              Заклинания
            </h4>
            <div className="flex flex-wrap gap-1">
              {selectedSpellIds.map((id) => {
                const spell = getSpellById(id);
                return spell ? (
                  <Badge key={id} variant="outline" className="bg-chart-4/10">
                    {spell.name}
                  </Badge>
                ) : null;
              })}
            </div>
          </div>
        )}

        {selectedFocusIds.length > 0 && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-chart-3 mb-1.5">
              Фокусы
            </h4>
            <div className="flex flex-wrap gap-1">
              {selectedFocusIds.map((id) => {
                const focus = getFocusSpellById(id);
                return focus ? (
                  <Badge key={id} variant="outline" className="bg-chart-3/10">
                    {focus.name}
                  </Badge>
                ) : null;
              })}
            </div>
          </div>
        )}

        {skillFeatId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Талант навыка
            </h4>
            <Badge variant="outline" className="bg-chart-3/10">
              {availableSkillFeats.find((f) => f.id === skillFeatId)?.name}
            </Badge>
          </div>
        )}

        {generalFeatId && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Общий талант
            </h4>
            <Badge variant="outline" className="bg-chart-3/10">
              {availableGeneralFeats.find((f) => f.id === generalFeatId)?.name}
            </Badge>
          </div>
        )}

        {isFirstLevel && initialSkillIndices.length > 0 && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Начальные навыки
            </h4>
            <div className="flex flex-wrap gap-1">
              {initialSkillIndices.map((i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="bg-chart-4/10 t-caption"
                >
                  {character.skills[i]?.name}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {skillIncreaseIdx !== null && (
          <div className="rounded-lg border bg-card p-3">
            <h4 className="t-caption font-semibold text-foreground mb-1.5">
              Повышение навыка
            </h4>
            <Badge variant="outline" className="bg-chart-3/10">
              {character.skills[skillIncreaseIdx]?.name}
            </Badge>
          </div>
        )}
      </div>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-xl max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowUp className="h-5 w-5 text-accent" />
            {currentStep?.title ?? "Повышение уровня"}
          </DialogTitle>
          <DialogDescription>
            {currentStep?.description ?? ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-1 px-1 mb-1">
          {activeSteps.map((step, i) => (
            <div
              key={step.id}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= stepIndex ? "bg-accent/100" : "bg-muted"
              }`}
            />
          ))}
        </div>

        <div className="flex-1 -mx-6 px-6 overflow-y-auto">
          <div className="pb-4">
            {currentStep?.interactive && stepMissing.length > 0 && (
              <div className="mb-3 rounded-lg border border-destructive/70 bg-destructive/10 px-3 py-2 t-caption text-destructive">
                <span className="font-semibold">Осталось заполнить:</span>{" "}
                {stepMissing.join(", ")}
              </div>
            )}
            {renderStepContent()}
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          {stepIndex > 0 && (
            <Button variant="outline" onClick={handleBack} disabled={saving}>
              Назад
            </Button>
          )}
          {!isLastStep ? (
            <Button onClick={handleNext} disabled={!canProceed || saving}>
              Далее
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          ) : (
            <Button
              onClick={applyLevelUp}
              disabled={saving}
              className="bg-primary hover:bg-primary"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  Сохраняем...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-1.5" />
                  Подтвердить повышение
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Карточка черты в мастере. Нажатие выбирает черту И раскрывает под ней
 * подробности: что она делает и как это отражается на числах листа. Отдельная
 * стрелка справа раскрывает подробности, ничего не выбирая, — чтобы можно было
 * сравнить несколько черт перед выбором.
 */
function FeatCard({
  feat,
  selected,
  onSelect,
  character,
}: {
  feat: Feat;
  selected: boolean;
  onSelect: () => void;
  character?: Pf2eCharacter | null;
}) {
  const [peeked, setPeeked] = useState(false);
  const expanded = selected || peeked;

  return (
    <div
      className={`w-full rounded-lg border transition-all ${
        selected
          ? "border-accent bg-accent/10 ring-1 ring-accent"
          : "border-input bg-card hover:border-accent"
      }`}
    >
      <div className="flex items-start gap-2 p-3">
        <button
          type="button"
          onClick={onSelect}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex items-center gap-1.5">
            <span className="t-body font-medium">{feat.name}</span>
            {feat.englishName && (
              <span className="t-caption text-muted-foreground">
                ({feat.englishName})
              </span>
            )}
          </div>
          {!expanded && (
            // У большинства черт описания нет вовсе — правила целиком лежат в
            // effect. Раньше в свёрнутой карточке в этом случае была пустота,
            // и выбирать приходилось по одному названию.
            <p className="t-caption text-muted-foreground mt-0.5 line-clamp-2">
              {feat.description || feat.effect}
            </p>
          )}
        </button>
        {selected && <Check className="h-4 w-4 text-accent shrink-0 mt-0.5" />}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPeeked((v) => !v);
          }}
          aria-label={expanded ? "Свернуть подробности" : "Подробности черты"}
          className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-accent"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>
      {expanded && (
        <div className="border-t border-border/60 px-3 pb-3 pt-2">
          <FeatDetails feat={feat} character={character} compact />
        </div>
      )}
    </div>
  );
}
