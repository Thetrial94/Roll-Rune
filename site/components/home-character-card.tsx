"use client";

import { useEffect, useState } from "react";
import { formatAncestry } from "@/lib/ancestries";
import Link from "next/link";
import {
  Heart,
  Footprints,
  Languages,
  Sparkles,
  Pencil,
  ShieldPlus,
  Zap,
  PawPrint,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ValueTooltip } from "@/components/value-tooltip";
import { AttackSection } from "@/components/attack-section";
import type { Pf2eCharacter, CompanionStats } from "@/lib/models";
import {
  companionTypes,
  familiarTypes,
  companionAc,
  companionAttackLine,
  companionHp,
} from "@/lib/companion-data";
import {
  getProficiencyBonus,
  computeSkillTotal,
  getArmorCheckPenalty,
  effectiveSpeed,
} from "@/lib/models";
import { getWeaponProficienciesForClass } from "@/lib/weapon-proficiencies";
import { getArmorProficienciesForClass } from "@/lib/armor-proficiencies";
import { computeAc } from "@/lib/combat-calc";
import {
  getWeaponProficiencyRank,
  meleeAttackAbility,
} from "@/lib/attack-utils";
import { useActiveCharacter } from "@/components/character-provider";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { getHpBreakdown } from "@/lib/hp-breakdown";
import { getPerceptionBreakdown } from "@/lib/perception-breakdown";
import {
  getAcBreakdown,
  getClassDcBreakdown,
  getSpeedBreakdown,
} from "@/lib/stat-breakdowns";
import { ProficiencyCells } from "@/components/proficiency-cells";

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

const ABILITIES = [
  { key: "strength", label: "СИЛ", short: "сил" },
  { key: "dexterity", label: "ЛОВ", short: "лов" },
  { key: "constitution", label: "ТЕЛ", short: "тел" },
  { key: "intelligence", label: "ИНТ", short: "инт" },
  { key: "wisdom", label: "МУД", short: "муд" },
  { key: "charisma", label: "ХАР", short: "хар" },
] as const;

const PROFICIENCY_NAMES: Record<string, string> = {
  untrained: "Неизучено",
  trained: "Изучено",
  expert: "Эксперт",
  master: "Мастер",
  legendary: "Легенда",
};

export function HomeCharacterCard() {
  const [character, setCharacter] = useState<
    (Pf2eCharacter & { _equipmentBonuses?: EquipmentBonuses }) | null
  >(null);
  const [loaded, setLoaded] = useState(false);
  const { activeCharacter } = useActiveCharacter();

  useEffect(() => {
    const params = activeCharacter
      ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
      : "";
    fetch(`/api/character${params}`)
      // Отказ сервера — это «персонажа нет», а не битые данные в состоянии:
      // иначе экран падает на первом же обращении к полям.
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) {
          setCharacter(null);
          setLoaded(true);
          return;
        }
        if (
          !data.weaponProficiencies ||
          data.weaponProficiencies.length === 0
        ) {
          data.weaponProficiencies = getWeaponProficienciesForClass(
            data.characterClass,
            data.level
          );
        }
        if (!data.armorProficiencies || data.armorProficiencies.length === 0) {
          data.armorProficiencies = getArmorProficienciesForClass(
            data.characterClass,
            data.level
          );
        }
        setCharacter(data);
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
  }, [activeCharacter]);

  if (!loaded) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-6 w-48" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-32" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!character) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          Не удалось загрузить данные персонажа
        </CardContent>
      </Card>
    );
  }

  const bonuses = character._equipmentBonuses ?? {
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
  };

  const meleeProficiency = getWeaponProficiencyRank(
    character,
    character.meleeAttacks[0]?.name ?? ""
  );
  const rangedProficiency = getWeaponProficiencyRank(
    character,
    character.rangedAttacks[0]?.name ?? ""
  );
  const meleeAbility = meleeAttackAbility(character);

  const companionType = character.companion
    ? companionTypes.find((c) => c.id === character.companion)
    : undefined;
  const familiarType = character.familiar
    ? familiarTypes.find((f) => f.id === character.familiar)
    : undefined;

  const companionStats: CompanionStats | undefined =
    character.companionStats ??
    (companionType
      ? {
          name: companionType.name,
          // ОЗ и КД спутника — не свойство вида, а производные от уровня
          // хозяина: книга задаёт только родовые ОЗ и характеристики.
          hp: companionHp(companionType, character.level),
          ac: companionAc(companionType, character.level),
          speed: companionType.speedMeters,
          attack: companionType.attacks
            .map((a) => companionAttackLine(companionType, a, character.level))
            .join(", "),
        }
      : undefined);

  const familiarStats: CompanionStats | undefined =
    character.familiarStats ??
    (familiarType
      ? { name: familiarType.name, hp: 0, ac: 0, speed: 0, attack: "" }
      : undefined);

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="ring-1 ring-border">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground t-caption font-bold leading-tight text-center">
              PF
              <br />
              2e
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-foreground">
                {character.name}
              </h2>
              <p className="t-caption text-muted-foreground mt-0.5">
                {formatAncestry(character)} &middot; {character.background} &middot;{" "}
                {character.characterClass} &middot; Ур.{character.level}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 t-caption text-muted-foreground mt-0.5">
                <span>{character.size}</span>
                <span>{character.alignment}</span>
                {character.deity && <span>{character.deity}</span>}
                <span>ОГ: {character.heroPoints}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Three column summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Abilities */}
        <Card className="ring-1 ring-border">
          <CardContent className="p-3">
            <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-1.5">
              Характеристики
            </h3>
            <div className="grid grid-cols-3 gap-1">
              {ABILITIES.map((a) => {
                const value = character[a.key as keyof Pf2eCharacter] as number;
                const mod = abilityMod(value);
                const modTooltip = {
                  formula: "(значение − 10) ÷ 2",
                  lines: [
                    { label: a.label, value: String(value) },
                    { label: `(${value} − 10) ÷ 2`, value: String(mod) },
                  ],
                  total: `${mod >= 0 ? "+" : ""}${mod}`,
                };
                const valTooltip = {
                  formula: "Исходное значение",
                  lines: [{ label: a.label, value: String(value) }],
                  total: String(value),
                };
                return (
                  <div
                    key={a.key}
                    className="text-center rounded border p-1 bg-card/50"
                  >
                    <div className="t-caption text-muted-foreground uppercase">
                      {a.label}
                    </div>
                    <ValueTooltip {...valTooltip}>
                      <div className="t-caption font-bold">{value}</div>
                    </ValueTooltip>
                    <ValueTooltip {...modTooltip}>
                      <div
                        className={`t-caption font-bold ${mod >= 0 ? "text-primary" : "text-destructive"}`}
                      >
                        {mod >= 0 ? `+${mod}` : mod}
                      </div>
                    </ValueTooltip>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between items-center mt-1.5 t-caption">
              <span className="text-muted-foreground">КС класса</span>
              <ValueTooltip {...getClassDcBreakdown(character)}>
                <span className="font-bold">{character.classDc}</span>
              </ValueTooltip>
            </div>
          </CardContent>
        </Card>

        {/* AC + Saves */}
        <Card className="ring-1 ring-border">
          <CardContent className="p-3">
            <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-1.5">
              КД и Спасброски
            </h3>
            <div className="flex items-center gap-2 mb-1.5">
              <ValueTooltip {...getAcBreakdown(character, bonuses.ac)}>
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ring bg-accent/10 text-base font-bold text-accent">
                  {computeAc(character, bonuses.ac)}
                </div>
              </ValueTooltip>
              <span className="t-caption text-muted-foreground">КД</span>
              {bonuses.ac > 0 && (
                <span className="t-caption text-primary font-medium flex items-center gap-0.5">
                  <ShieldPlus className="h-3 w-3" />+{bonuses.ac}
                </span>
              )}
              <span className="t-caption text-muted-foreground ml-auto">
                {character.armorType}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                {
                  label: "Стойкость",
                  value: character.fortitude + bonuses.fortitude,
                  base: character.fortitudeBase,
                  ability: character.fortitudeAbility,
                  item: character.fortitudeItem,
                  temp: character.fortitudeTemp,
                  bonus: bonuses.fortitude,
                  abbr: "ТЕЛ",
                },
                {
                  label: "Реакция",
                  value: character.reflex + bonuses.reflex,
                  base: character.reflexBase,
                  ability: character.reflexAbility,
                  item: character.reflexItem,
                  temp: character.reflexTemp,
                  bonus: bonuses.reflex,
                  abbr: "ЛОВ",
                },
                {
                  label: "Воля",
                  value: character.will + bonuses.will,
                  base: character.willBase,
                  ability: character.willAbility,
                  item: character.willItem,
                  temp: character.willTemp,
                  bonus: bonuses.will,
                  abbr: "МУД",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="text-center rounded border p-1 bg-card/50"
                >
                  <div className="t-caption text-muted-foreground">
                    {s.label}
                  </div>
                  <ValueTooltip
                    formula="модификатор + владение + предмет + временный + руны"
                    lines={[
                      {
                        label: `${s.abbr} (${s.ability >= 0 ? "+" : ""}${s.ability})`,
                        value: `${s.ability >= 0 ? "+" : ""}${s.ability}`,
                      },
                      { label: `Владение`, value: `+${s.base}` },
                      {
                        label: "Предмет",
                        value: `${s.item >= 0 ? "+" : ""}${s.item}`,
                      },
                      {
                        label: "Временный",
                        value: `${s.temp >= 0 ? "+" : ""}${s.temp}`,
                      },
                      ...(s.bonus > 0
                        ? [{ label: "Руны", value: `+${s.bonus}` }]
                        : []),
                    ]}
                    total={String(s.value)}
                  >
                    <div className="t-body font-bold">{s.value}</div>
                  </ValueTooltip>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* HP + Perception */}
        <Card className="ring-1 ring-border">
          <CardContent className="p-3">
            <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-1.5">
              Здоровье и Внимание
            </h3>
            <div className="flex items-center gap-2 mb-1.5">
              <Heart className="h-4 w-4 text-destructive" />
              <ValueTooltip {...getHpBreakdown(character)}>
                <span className="t-body font-bold text-destructive">
                  {character.hpCurrent} / {character.hpMax}
                </span>
              </ValueTooltip>
              {character.hpTemp > 0 && (
                <span className="t-caption text-accent">
                  (+{character.hpTemp})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mb-1.5">
              <ValueTooltip {...getPerceptionBreakdown(character)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ring bg-accent/10 t-caption font-bold text-accent">
                  {character.perception}
                </div>
              </ValueTooltip>
              <span className="t-caption text-muted-foreground">
                Внимание
              </span>
            </div>
            <div className="flex gap-3 t-caption">
              <span className="text-muted-foreground">
                Умир:{character.dying}
              </span>
              <span className="text-muted-foreground">
                Ранен:{character.wounded}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom half: Speed + Attacks (left) + Skills (right) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Left column: Speed + Melee + Ranged */}
        <div className="space-y-3">
          {/* Speed */}
          <Card className="py-0 ring-1 ring-border">
            <CardContent className="py-0.5 px-2">
              <div className="flex items-center gap-1">
                <Footprints className="h-4 w-4 text-accent" />
                <ValueTooltip {...getSpeedBreakdown(character)}>
                  <span className="t-caption font-semibold">
                    {effectiveSpeed(character)} фт
                  </span>
                </ValueTooltip>
                {character.speedTypes && character.speedTypes !== "—" && (
                  <span className="t-caption text-muted-foreground">
                    ({character.speedTypes})
                  </span>
                )}
                <Separator orientation="vertical" className="h-3" />
                <Zap className="h-4 w-4 text-accent" />
                <span className="t-caption text-muted-foreground">
                  Инициатива
                </span>
                <span className="t-caption font-semibold">
                  {character.initiative}
                </span>
              </div>
            </CardContent>
          </Card>

          <AttackSection
            title="Атаки ближнего боя"
            icon="melee"
            attacks={character.meleeAttacks}
            abilityLabel={meleeAbility.label}
            abilityShort={meleeAbility.short}
            ability={meleeAbility.value}
            proficiency={meleeProficiency}
            level={character.level}
            attackRuneBonus={bonuses.meleeAttack}
            damageRuneBonus={bonuses.meleeDamage}
            elementRune={bonuses.meleeElement}
          />
          <AttackSection
            title="Атаки дальнего боя"
            icon="ranged"
            attacks={character.rangedAttacks}
            abilityLabel="Ловкость"
            abilityShort="лов"
            ability={character.dexterity}
            proficiency={rangedProficiency}
            level={character.level}
            attackRuneBonus={bonuses.rangedAttack}
            damageRuneBonus={bonuses.rangedDamage}
            elementRune={bonuses.rangedElement}
          />
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-1">
                Владение оружием
              </h3>
              <div className="space-y-1">
                {(character.weaponProficiencies ?? []).map((wp, i) => (
                  <div key={i} className="t-caption flex items-center gap-1">
                    <span className="flex-1 truncate">{wp.name}</span>
                    <span className="text-muted-foreground t-caption">
                      {PROFICIENCY_NAMES[wp.proficiencyLevel]}
                    </span>
                    <ProficiencyCells level={wp.proficiencyLevel} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-1">
                Владение бронёй
              </h3>
              <div className="space-y-1">
                {(character.armorProficiencies ?? []).map((ap, i) => (
                  <div key={i} className="t-caption flex items-center gap-1">
                    <span className="flex-1 truncate">{ap.name}</span>
                    <span className="text-muted-foreground t-caption">
                      {PROFICIENCY_NAMES[ap.proficiencyLevel]}
                    </span>
                    <ProficiencyCells level={ap.proficiencyLevel} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Skills + Languages */}
        <div className="space-y-3">
          <Card className="py-0 ring-1 ring-border">
            <CardContent className="p-2">
              <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-1 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                Навыки
              </h3>
              <div className="space-y-0.5">
                {character.skills.map((skill, i) => {
                  const profBonus = getProficiencyBonus(
                    character.level,
                    skill.proficiencyLevel,
                    !!character.veteran
                  );
                  const armorPenalty = getArmorCheckPenalty(
                    skill.name,
                    character.armorCheckPenalty ?? 0
                  );
                  const computedTotal = computeSkillTotal(
                    character.level,
                    skill,
                    !!character.veteran,
                    character.armorCheckPenalty ?? 0
                  );
                  return (
                    <div key={i} className="t-caption flex items-center gap-1">
                      <span className="flex-1 truncate">{skill.name}</span>
                      <ValueTooltip
                        formula="модификатор + владение + предмет − штраф брони"
                        lines={[
                          {
                            label: "Модификатор",
                            value: signed(skill.ability),
                          },
                          {
                            label: `Владение (${PROFICIENCY_NAMES[skill.proficiencyLevel]})`,
                            value: `+${profBonus}`,
                          },
                          {
                            label: "Предмет",
                            value: signed(skill.item),
                          },
                          {
                            label: "Временный",
                            value: signed(skill.temp),
                          },
                          {
                            label: "Штраф брони",
                            value: armorPenalty > 0 ? `−${armorPenalty}` : "0",
                          },
                        ]}
                        total={signed(computedTotal)}
                      >
                        <span className="font-bold text-primary w-5 text-right t-caption">
                          {signed(computedTotal)}
                        </span>
                      </ValueTooltip>
                      <ProficiencyCells level={skill.proficiencyLevel} />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <div className="flex items-center gap-1.5 t-caption">
                <Languages className="h-3 w-3 text-accent" />
                <span className="text-muted-foreground">Языки:</span>
                <span>{character.languages}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Питомец и фамильяр */}
      {(companionStats || familiarStats) && (
        <Card className="ring-1 ring-border">
          <CardContent className="p-3">
            <h3 className="t-caption font-bold text-primary uppercase tracking-wider mb-2 flex items-center gap-1">
              <PawPrint className="h-3.5 w-3.5 text-accent" />
              Питомец и фамильяр
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {companionStats && (
                <div className="space-y-1 t-caption">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <PawPrint className="h-3.5 w-3.5 text-accent" />
                    Спутник: {companionStats.name}
                  </div>
                  <div className="text-muted-foreground">
                    HP {companionStats.hp} | КД {companionStats.ac} | Скорость{" "}
                    {companionStats.speed} м
                  </div>
                  <div className="text-muted-foreground">
                    Атака: {companionStats.attack}
                  </div>
                </div>
              )}
              {familiarStats && (
                <div className="space-y-1 t-caption">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    Фамильяр: {familiarStats.name}
                  </div>
                  <div className="text-muted-foreground">
                    HP {familiarStats.hp} | КД {familiarStats.ac} | Скорость{" "}
                    {familiarStats.speed} м
                  </div>
                  <div className="text-muted-foreground">
                    Атака: {familiarStats.attack}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Edit button */}
      <div className="flex justify-center">
        <Button
          render={<Link href="/character" />}
          size="lg"
          className="gap-2 max-sm:min-h-[44px] max-sm:w-full"
          nativeButton={false}
        >
          <Pencil className="h-4 w-4" />
          Редактировать персонажа
        </Button>
      </div>
    </div>
  );
}
