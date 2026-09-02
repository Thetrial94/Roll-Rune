"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, X, BadgeCheck, Lock } from "lucide-react";

import type { Pf2eSkill } from "@/lib/models";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  allFeats,
  classFeats,
  classFeatsByClass,
  generalFeats,
  skillFeats,
  allRaceFeats,
  raceFeatsByRace,
  rangerFeatsByLevel,
  heritageToRaceName,
  featTypeLabels,
  getFeatById,
  type Feat,
  type FeatType,
} from "@/lib/feats-data";
import { useActiveCharacter } from "@/components/character-provider";
import { characterClassLabels } from "@/lib/data";

const classOptions = [
  "Все классы",
  "Бард",
  "Варвар",
  "Воин",
  "Волшебник",
  "Друид",
  "Жрец",
  "Монах",
  "Чемпион",
  "Плут",
  "Следопыт",
  "Чародей",
] as const;

const raceOptions = [
  "Все расы",
  "Аазимары",
  "Гномы",
  "Гоблины",
  "Дварфы",
  "Кобольды",
  "Кошки-люди",
  "Лешие",
  "Люди",
  "Полуорки",
  "Полурослики",
  "Полуэльфы",
  "Тифлинги",
  "Эльфы",
] as const;

type ActiveType = FeatType | "all";
type ActiveLevel = number | "all";

const levelFilterOptions: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const levelLabels: Record<number, string> = {
  1: "1",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10+",
};

const typeOrder: Record<FeatType, number> = {
  class: 0,
  race: 1,
  general: 2,
  skill: 3,
};

const typeColors: Record<FeatType, string> = {
  class: "bg-muted text-accent",
  general: "bg-muted text-primary",
  skill: "bg-muted text-accent",
  race: "bg-muted text-success",
};

const typeTabColors: Record<FeatType | "all", string> = {
  all: "",
  class: "data-[active=true]:bg-accent data-[active=true]:text-white",
  general: "data-[active=true]:bg-primary data-[active=true]:text-white",
  skill: "data-[active=true]:bg-accent data-[active=true]:text-white",
  race: "data-[active=true]:bg-success data-[active=true]:text-white",
};

const raceNameToDataKey: Record<string, string> = {
  Аазимары: "аазимары",
  Гномы: "гномы",
  Гоблины: "гоблины",
  Дварфы: "дварфы",
  Кобольды: "кобольды",
  "Кошки-люди": "кошки-люди",
  Лешие: "лешие",
  Люди: "люди",
  Полуорки: "полуорки",
  Полурослики: "полурослики",
  Полуэльфы: "полуэльфы",
  Тифлинги: "тифлинги",
  Эльфы: "эльфы",
};

const classNameToDataKey: Record<string, string> = {
  Бард: "бард",
  Варвар: "варвар",
  Воин: "воин",
  Волшебник: "волшебник",
  Друид: "друид",
  Жрец: "жрец",
  Монах: "монах",
  Чемпион: "чемпион",
  Плут: "плут",
  Следопыт: "следопыт",
  Чародей: "чародей",
};

function groupByLevel(feats: Feat[]): Record<number, Feat[]> {
  const grouped: Record<number, Feat[]> = {};
  for (const feat of feats) {
    if (!grouped[feat.level]) grouped[feat.level] = [];
    grouped[feat.level].push(feat);
  }
  return grouped;
}

function filterByLevel(feats: Feat[], level: ActiveLevel): Feat[] {
  if (level === "all") return feats;
  if (level === 10) return feats.filter((f) => f.level >= 10);
  return feats.filter((f) => f.level === level);
}

function getDefaultClass(
  characterClass: string | undefined
): (typeof classOptions)[number] {
  if (!characterClass) return "Все классы";
  const label =
    characterClassLabels[characterClass as keyof typeof characterClassLabels];
  if (!label) return "Все классы";
  const found = classOptions.find((o) => o === label);
  return found ?? "Все классы";
}

function getDefaultRace(heritage: string | undefined): string {
  if (!heritage) return "Все расы";
  const lower = heritage.toLowerCase();
  const match = raceOptions.find(
    (r) => r !== "Все расы" && raceNameToDataKey[r] === lower
  );
  return match ?? "Все расы";
}

function useFeatRecommendation() {
  const { activeCharacter } = useActiveCharacter();

  return useMemo(() => {
    if (!activeCharacter) {
      return {
        check: () => false,
        reason: () => undefined as string | undefined,
      };
    }

    const cls = activeCharacter.characterClass.toLowerCase();
    const race = activeCharacter.heritage.toLowerCase();
    const raceName = heritageToRaceName[race] || race;
    const classFeatIds = new Set(
      (classFeatsByClass[cls] ?? []).map((f) => f.id)
    );

    const check = (feat: Feat): boolean => {
      if (feat.className === cls) return true;
      if (feat.type === "class" && classFeatIds.has(feat.id)) return true;
      if (feat.type === "race" && feat.raceName === raceName) return true;
      return false;
    };

    const reason = (feat: Feat): string | undefined => {
      if (feat.className === cls)
        return `Рекомендуется для ${activeCharacter.characterClass}`;
      if (feat.type === "class" && classFeatIds.has(feat.id))
        return `Рекомендуется для ${activeCharacter.characterClass}`;
      if (feat.type === "race" && feat.raceName === raceName)
        return `Рекомендуется для ${activeCharacter.heritage}`;
      return undefined;
    };

    return { check, reason };
  }, [activeCharacter]);
}

function getFeatLabel(feat: Feat): string {
  const typeLabel = featTypeLabels[feat.type];
  if (feat.type === "class" && feat.className) {
    const className =
      feat.className.charAt(0).toUpperCase() + feat.className.slice(1);
    return `${typeLabel}, ${className}`;
  }
  if (feat.type === "race" && feat.raceName) {
    const raceName =
      feat.raceName.charAt(0).toUpperCase() + feat.raceName.slice(1);
    return `${typeLabel}, ${raceName}`;
  }
  return typeLabel;
}

const profRank: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

const profFromRu: Record<string, string> = {
  изучено: "trained",
  эксперт: "expert",
  мастер: "master",
  легенда: "legendary",
};

const profLabelRu: Record<string, string> = {
  trained: "изучено",
  expert: "эксперт",
  master: "мастер",
  legendary: "легенда",
};

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function parseSkillRequirement(feat: Feat): {
  skill: string;
  proficiency: string;
} | null {
  const m = feat.effect.match(
    /Требование:\s*([^().\n]+?)\s*\(\s*([^)]+?)\s*\)/
  );
  if (!m) return null;
  const proficiency = profFromRu[m[2].trim()];
  if (!proficiency) return null;
  return { skill: m[1].trim(), proficiency };
}

function getFeatRequirements(feat: Feat): string[] {
  const reqs: string[] = [`Ур. ${feat.level}`];
  if (feat.type === "class" && feat.className) {
    reqs.push(`Класс: ${capitalize(feat.className)}`);
  } else if (feat.type === "race" && feat.raceName) {
    reqs.push(`Раса: ${capitalize(feat.raceName)}`);
  }
  const skillReq = parseSkillRequirement(feat);
  if (skillReq) {
    reqs.push(
      `${skillReq.skill}: ${profLabelRu[skillReq.proficiency] ?? skillReq.proficiency}`
    );
  }
  return reqs;
}

function useFeatAvailability() {
  const { activeCharacter } = useActiveCharacter();

  return useMemo(() => {
    if (!activeCharacter) {
      return { available: false, check: () => true };
    }

    const cls = activeCharacter.characterClass.toLowerCase();
    const race = activeCharacter.heritage.toLowerCase();
    const raceName = heritageToRaceName[race] || race;
    const skills: Pf2eSkill[] | undefined = activeCharacter.skills;

    const check = (feat: Feat): boolean => {
      if (feat.level > activeCharacter.level) return false;

      if (feat.type === "class") {
        if (!feat.className || feat.className !== cls) return false;
      }

      if (feat.type === "race") {
        if (feat.raceName !== raceName) return false;
      }

      if (feat.type === "skill" && skills && skills.length > 0) {
        const skillReq = parseSkillRequirement(feat);
        if (skillReq) {
          const skill = skills.find((s) => s.name === skillReq.skill);
          if (
            skill &&
            profRank[skill.proficiencyLevel] < profRank[skillReq.proficiency]
          ) {
            return false;
          }
        }
      }

      return true;
    };

    return { available: true, check };
  }, [activeCharacter]);
}

function FeatCard({
  feat,
  highlighted,
}: {
  feat: Feat;
  highlighted?: boolean;
}) {
  const { check, reason } = useFeatRecommendation();
  const isRecommended = check(feat);
  const recommendationReason = reason(feat);
  const { available, check: checkAvailable } = useFeatAvailability();
  const canTake = available ? checkAvailable(feat) : true;
  const requirements = getFeatRequirements(feat);
  return (
    <div
      id={`feat-${feat.id}`}
      className={`group animate-in fade-in slide-in-from-bottom-4 duration-500 ${
        isRecommended ? "border-primary" : "border-border"
      }`}
    >
      <Card
        className={`h-full ring-1 bg-card/95 backdrop-blur-sm overflow-hidden ${
          highlighted
            ? "ring-accent border-accent shadow-lg shadow-accent/20"
            : isRecommended
              ? "ring-primary/30 border-primary"
              : "ring-border"
        }`}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className={`t-caption ${typeColors[feat.type]}`}
              >
                {getFeatLabel(feat)}
              </Badge>
              {isRecommended && recommendationReason && (
                <Badge className="t-caption bg-primary text-primary-foreground">
                  <BadgeCheck className="h-3 w-3 mr-0.5" />
                  {recommendationReason}
                </Badge>
              )}
              {available && (
                <Badge
                  className={`t-caption ${
                    canTake
                      ? "bg-success text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {canTake ? (
                    "Можно взять"
                  ) : (
                    <>
                      <Lock className="h-3 w-3 mr-0.5" />
                      Недоступно
                    </>
                  )}
                </Badge>
              )}
            </div>
          </div>

          <h3
            className={`text-base font-semibold leading-tight mb-1.5 ${
              isRecommended ? "text-primary" : "text-foreground"
            }`}
          >
            {feat.name}
            <span className="font-normal text-muted-foreground">
              {" "}
              ({feat.englishName})
            </span>
          </h3>

          <div className="mb-2 flex flex-wrap gap-1">
            {requirements.map((req) => (
              <Badge
                key={req}
                variant="outline"
                className="t-caption bg-accent/10 text-accent"
              >
                {req}
              </Badge>
            ))}
          </div>

          {feat.description ? (
            <p className="t-caption text-muted-foreground mb-2">
              {feat.description}
            </p>
          ) : null}

          <div
            className={`t-caption p-2 rounded-md ${
              isRecommended
                ? "bg-primary/10 text-primary border border-primary/30"
                : "bg-muted/50 text-muted-foreground border border-border/50"
            }`}
          >
            <span className="font-semibold">Эффект: </span>
            {feat.effect}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function FeatGroup({
  title,
  feats,
  level,
  highlightedFeatId,
}: {
  title: string;
  feats: Feat[];
  level?: number;
  highlightedFeatId?: string | null;
}) {
  if (feats.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        {level !== undefined && (
          <Badge className="t-body px-3 py-1 bg-accent text-accent-foreground">
            Уровень {levelLabels[level] ?? level}
          </Badge>
        )}
        {title && (
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {feats.map((feat) => (
          <FeatCard
            key={feat.id}
            feat={feat}
            highlighted={feat.id === highlightedFeatId}
          />
        ))}
      </div>
    </div>
  );
}

export default function DevelopmentBrowser() {
  const { activeCharacter } = useActiveCharacter();
  const searchParams = useSearchParams();
  const deepLinkFeatId = searchParams.get("feat");
  const appliedDeepLink = useRef(false);

  const [selectedClass, setSelectedClass] = useState<string>(
    getDefaultClass(activeCharacter?.characterClass)
  );
  const [selectedRace, setSelectedRace] = useState<string>(
    getDefaultRace(activeCharacter?.heritage)
  );
  const [activeType, setActiveType] = useState<ActiveType>("all");
  const [activeLevel, setActiveLevel] = useState<ActiveLevel>("all");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [highlightedFeatId, setHighlightedFeatId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!deepLinkFeatId || appliedDeepLink.current) return;
    const feat = getFeatById(deepLinkFeatId);
    if (!feat) return;
    appliedDeepLink.current = true;

    const classLabel =
      feat.type === "class" && feat.className
        ? classOptions.find((o) => classNameToDataKey[o] === feat.className)
        : undefined;
    const raceLabel =
      feat.type === "race" && feat.raceName
        ? raceOptions.find((o) => raceNameToDataKey[o] === feat.raceName)
        : undefined;

    const applyTimer = setTimeout(() => {
      if (classLabel) setSelectedClass(classLabel);
      if (raceLabel) setSelectedRace(raceLabel);
      setActiveType(feat.type);
      setActiveLevel(feat.level <= 10 ? feat.level : 10);
    }, 0);

    const scrollTimer = setTimeout(() => {
      setHighlightedFeatId(deepLinkFeatId);
      document
        .getElementById(`feat-${deepLinkFeatId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 300);

    return () => {
      clearTimeout(applyTimer);
      clearTimeout(scrollTimer);
    };
  }, [deepLinkFeatId]);

  const { available, check: checkAvailable } = useFeatAvailability();

  const applyAvailability = useCallback(
    (feats: Feat[]): Feat[] => {
      if (!availableOnly || !available) return feats;
      return feats.filter(checkAvailable);
    },
    [availableOnly, available, checkAvailable]
  );

  const filteredClassFeats = useMemo(() => {
    let feats: Feat[];
    if (selectedClass === "Все классы") {
      feats = filterByLevel(classFeats, activeLevel);
    } else if (selectedClass === "Следопыт") {
      if (activeLevel === "all") {
        feats = Object.values(rangerFeatsByLevel).flat();
      } else if (activeLevel === 10) {
        feats = Object.values(rangerFeatsByLevel)
          .flat()
          .filter((f) => f.level >= 10);
      } else {
        feats = Object.values(rangerFeatsByLevel)
          .flat()
          .filter((f) => f.level === activeLevel);
      }
    } else {
      const classKey = classNameToDataKey[selectedClass];
      feats = classKey ? (classFeatsByClass[classKey] ?? []) : [];
      feats = filterByLevel(feats, activeLevel);
    }
    return applyAvailability(feats);
  }, [selectedClass, activeLevel, applyAvailability]);

  const filteredRaceFeats = useMemo(() => {
    let feats: Feat[];
    if (selectedRace === "Все расы") {
      feats = filterByLevel(allRaceFeats, activeLevel);
    } else {
      const dataKey = raceNameToDataKey[selectedRace];
      feats = dataKey ? (raceFeatsByRace[dataKey] ?? []) : [];
      feats = filterByLevel(feats, activeLevel);
    }
    return applyAvailability(feats);
  }, [selectedRace, activeLevel, applyAvailability]);

  const filteredGeneralFeats = useMemo(
    () => applyAvailability(filterByLevel(generalFeats, activeLevel)),
    [activeLevel, applyAvailability]
  );

  const filteredSkillFeats = useMemo(
    () => applyAvailability(filterByLevel(skillFeats, activeLevel)),
    [activeLevel, applyAvailability]
  );

  const showClass = activeType === "all" || activeType === "class";
  const showRace = activeType === "all" || activeType === "race";
  const showGeneral = activeType === "all" || activeType === "general";
  const showSkill = activeType === "all" || activeType === "skill";

  const filteredCount =
    (showClass ? filteredClassFeats.length : 0) +
    (showRace ? filteredRaceFeats.length : 0) +
    (showGeneral ? filteredGeneralFeats.length : 0) +
    (showSkill ? filteredSkillFeats.length : 0);

  const groupedFilteredFeats = useMemo(() => {
    const feats: Feat[] = [];
    if (showClass) feats.push(...filteredClassFeats);
    if (showRace) feats.push(...filteredRaceFeats);
    if (showGeneral) feats.push(...filteredGeneralFeats);
    if (showSkill) feats.push(...filteredSkillFeats);

    const grouped = groupByLevel(feats);
    const sortedLevels = Object.keys(grouped)
      .map(Number)
      .sort((a, b) => a - b);

    for (const level of sortedLevels) {
      grouped[level].sort((a, b) => typeOrder[a.type] - typeOrder[b.type]);
    }

    return { grouped, sortedLevels };
  }, [
    showClass,
    showRace,
    showGeneral,
    showSkill,
    filteredClassFeats,
    filteredRaceFeats,
    filteredGeneralFeats,
    filteredSkillFeats,
  ]);

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedClass}
            onValueChange={(v) => v && setSelectedClass(v)}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {classOptions.map((cls) => (
                <SelectItem key={cls} value={cls}>
                  {cls}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={selectedRace}
            onValueChange={(v) => v && setSelectedRace(v)}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {raceOptions.map((race) => (
                <SelectItem key={race} value={race}>
                  {race}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground mr-1" />
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Тип:
          </span>
          <button
            data-active={activeType === "all"}
            onClick={() => setActiveType("all")}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все
          </button>
          {(
            [
              ["class", "Классовые"],
              ["race", "Расовые"],
              ["general", "Общие"],
              ["skill", "Навыков"],
            ] as [FeatType, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              data-active={activeType === key}
              onClick={() => setActiveType(activeType === key ? "all" : key)}
              className={`rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] ${typeTabColors[key]}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Уровень:
          </span>
          <button
            data-active={activeLevel === "all"}
            onClick={() => setActiveLevel("all")}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все
          </button>
          {levelFilterOptions.map((lvl) => (
            <button
              key={lvl}
              data-active={activeLevel === lvl}
              onClick={() => setActiveLevel(activeLevel === lvl ? "all" : lvl)}
              className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] data-[active=true]:bg-accent data-[active=true]:text-white"
            >
              {levelLabels[lvl]}
            </button>
          ))}
        </div>

        {activeCharacter && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              data-active={availableOnly}
              onClick={() => setAvailableOnly((v) => !v)}
              className={`rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border max-sm:min-h-[44px] ${
                availableOnly
                  ? "bg-success text-white border-success"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Можно взять на моём уровне
            </button>
            {availableOnly && (
              <span className="t-caption text-muted-foreground">
                Показаны черты, доступные {activeCharacter.name} (
                {activeCharacter.characterClass}, {activeCharacter.level} ур.)
              </span>
            )}
          </div>
        )}
      </div>

      {filteredCount === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <X className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="mt-4 text-base font-medium text-foreground">
            Ничего не найдено
          </p>
          <p className="mt-1 t-body text-muted-foreground">
            Попробуйте изменить фильтры
          </p>
          <button
            onClick={() => {
              setActiveType("all");
              setActiveLevel("all");
              setAvailableOnly(false);
              setSelectedClass(
                getDefaultClass(activeCharacter?.characterClass)
              );
              setSelectedRace(getDefaultRace(activeCharacter?.heritage));
            }}
            className="mt-4 t-body text-accent hover:text-accent underline underline-offset-2"
          >
            Сбросить все фильтры
          </button>
        </div>
      ) : (
        <>
          <p className="mb-4 t-body text-muted-foreground">
            Найдено: {filteredCount} из {allFeats.length}
          </p>

          {groupedFilteredFeats.sortedLevels.map((level) => (
            <FeatGroup
              key={level}
              title=""
              feats={groupedFilteredFeats.grouped[level]}
              level={level}
              highlightedFeatId={highlightedFeatId}
            />
          ))}
        </>
      )}
    </div>
  );
}
