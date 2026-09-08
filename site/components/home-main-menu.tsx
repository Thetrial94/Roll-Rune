"use client";

import { useEffect, useState } from "react";
import { formatAncestry } from "@/lib/ancestries";
import Link from "next/link";
import {
  Globe,
  User,
  Backpack,
  NotebookText,
  BookOpen,
  ShoppingBag,
  TrendingUp,
  Heart,
  Footprints,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ValueTooltip } from "@/components/value-tooltip";
import type { Pf2eCharacter } from "@/lib/models";
import { effectiveSpeed } from "@/lib/models";
import { useActiveCharacter } from "@/components/character-provider";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { getSpellById, getFocusSpellById } from "@/lib/spells-data";
import { computeAc, getArmorBaseItemBonus } from "@/lib/combat-calc";
import { perceptionTotal } from "@/lib/perception-breakdown";

const sections = [
  {
    title: "Мир",
    description: "Расы, классы, боги, локации, бестиарий",
    icon: Globe,
    href: "/world",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    title: "Персонаж",
    description: "Лист персонажа, редактирование",
    icon: User,
    href: "/character",
    color: "text-accent",
    bg: "bg-accent/10",
  },
  {
    title: "Инвентарь",
    description: "Предметы, экипировка, руны",
    icon: Backpack,
    href: "/inventory",
    color: "text-chart-3",
    bg: "bg-chart-3/10",
  },
  {
    title: "Заметки",
    description: "Заметки по игре с тегами",
    icon: NotebookText,
    href: "/notes",
    color: "text-chart-4",
    bg: "bg-chart-4/10",
  },
  {
    title: "История",
    description: "Биография, прошлое, квесты",
    icon: BookOpen,
    href: "/history",
    color: "text-accent",
    bg: "bg-accent/10",
  },
  {
    title: "Магазин",
    description: "Оружие, броня, магические предметы",
    icon: ShoppingBag,
    href: "/shop",
    color: "text-chart-5",
    bg: "bg-chart-5/10",
  },
  {
    title: "Ритуалы",
    description: "Воскрешение, призыв, освящение — по навыку, а не по классу",
    icon: ScrollText,
    href: "/rituals",
    color: "text-chart-4",
    bg: "bg-chart-4/10",
  },
  {
    title: "Развитие",
    description: "Черты, способности, рекомендации",
    icon: TrendingUp,
    href: "/development",
    color: "text-chart-2",
    bg: "bg-chart-2/10",
  },
];

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

export function HomeMainMenu() {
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
      .then((r) => r.json())
      .then((data) => {
        setCharacter(data);
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
  }, [activeCharacter]);

  const bonuses: EquipmentBonuses = character?._equipmentBonuses ?? {
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
  };

  return (
    <div className="space-y-4">
      {/* Character block */}
      {!loaded && (
        <Card className="ring-1 ring-border">
          <CardContent className="p-4">
            <Skeleton className="h-6 w-48" />
          </CardContent>
        </Card>
      )}
      {loaded && character && (
        <Link href="/character" className="block">
          <Card className="ring-1 ring-border card-hover cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground t-caption font-bold leading-tight text-center">
                  PF
                  <br />
                  2e
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-foreground">
                      {character.name}
                    </h2>
                    <span className="t-caption text-muted-foreground">
                      {formatAncestry(character)} &middot; {character.characterClass}{" "}
                      &middot; Ур.{character.level}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                    <div className="flex items-center gap-1.5 t-caption">
                      <span className="text-muted-foreground">КД:</span>
                      <ValueTooltip
                        formula="10 + Ловкость + владение бронёй + предмет + руны"
                        lines={[
                          { label: "База", value: "10" },
                          {
                            label: `Владение бронёй`,
                            value: `+${computeAc(character, bonuses.ac) - 10 - abilityMod(character.dexterity) - (character.acShield ?? 0) - (character.acBonus ?? 0) - getArmorBaseItemBonus(character.armorType ?? "") - (bonuses.ac ?? 0)}`,
                          },
                          {
                            label: `Ловкость`,
                            value: `${abilityMod(character.dexterity) >= 0 ? "+" : ""}${abilityMod(character.dexterity)}`,
                          },
                          {
                            label: "Предмет / руны",
                            value: `+${(character.acShield ?? 0) + (character.acBonus ?? 0) + getArmorBaseItemBonus(character.armorType ?? "") + (bonuses.ac ?? 0)}`,
                          },
                        ]}
                        total={String(computeAc(character, bonuses.ac))}
                      >
                        <span className="font-bold text-primary">
                          {computeAc(character, bonuses.ac)}
                        </span>
                      </ValueTooltip>
                    </div>
                    <div className="flex items-center gap-1.5 t-caption">
                      <Heart className="h-3 w-3 text-destructive" />
                      <span className="font-bold text-destructive">
                        {character.hpCurrent}/{character.hpMax}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 t-caption">
                      <span className="text-muted-foreground">Внимание:</span>
                      <span className="font-bold">{perceptionTotal(character)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 t-caption">
                      <Footprints className="h-3 w-3 text-chart-3" />
                      <span className="font-bold">
                        {effectiveSpeed(character)} фт
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              {(character.spells?.length > 0 ||
                character.focuses?.length > 0) && (
                <div className="mt-3 border-t pt-2">
                  <div className="flex items-center gap-2 t-caption">
                    <Sparkles className="h-3 w-3 text-accent" />
                    <span className="t-caption uppercase text-muted-foreground">
                      Заклинания:
                    </span>
                    <span className="font-bold">
                      {character.spells?.length
                        ? character.spells
                            .map((id) => getSpellById(id)?.name ?? id)
                            .join(", ")
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 t-caption mt-0.5">
                    <span className="t-caption uppercase text-muted-foreground">
                      Фокусы:
                    </span>
                    <span className="font-bold">
                      {character.focuses?.length
                        ? character.focuses
                            .map((id) => getFocusSpellById(id)?.name ?? id)
                            .join(", ")
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 t-caption mt-0.5">
                    <span className="t-caption uppercase text-muted-foreground">
                      КС заклинаний:
                    </span>
                    <span className="font-bold">{character.spellDc ?? 0}</span>
                    {Object.keys(character.spellSlots ?? {}).length > 0 && (
                      <>
                        <span className="t-caption uppercase text-muted-foreground">
                          Слоты:
                        </span>
                        <span className="font-bold">
                          {Object.entries(character.spellSlots ?? {})
                            .sort(([a], [b]) => Number(a) - Number(b))
                            .map(([lvl, count]) => `${lvl}ур:${count}`)
                            .join(" · ")}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </Link>
      )}
      {loaded && !character && activeCharacter && (
        <Card className="ring-1 ring-border">
          <CardContent className="p-4 text-center text-muted-foreground t-body">
            Не удалось загрузить данные персонажа
          </CardContent>
        </Card>
      )}
      {loaded && !character && !activeCharacter && (
        <Card className="ring-1 ring-border">
          <CardContent className="p-4 text-center">
            <p className="t-body text-muted-foreground mb-3">
              У вас ещё нет персонажа
            </p>
            <Button render={<Link href="/characters" />} nativeButton={false}>
              Создать персонажа
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Sections grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link key={section.href} href={section.href}>
              <Card className="ring-1 ring-border card-hover cursor-pointer transition-shadow hover:shadow-md h-full">
                <CardContent className="p-3 flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${section.bg} ${section.color}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="t-body font-semibold">{section.title}</h3>
                    <p className="t-caption text-muted-foreground mt-0.5">
                      {section.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
