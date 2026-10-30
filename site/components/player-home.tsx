"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart, Shield, Eye, Footprints } from "lucide-react";

import { NavIcon } from "@/components/nav-icon";
import { CharacterPortrait } from "@/components/character-portrait";
import { Section } from "@/components/screen";
import { useActiveCharacter } from "@/components/character-provider";
import { PLAYER_NAV, GROUP_LABEL, type NavItem } from "@/lib/nav-model";
import { formatAncestry } from "@/lib/ancestries";
import { computeAc } from "@/lib/combat-calc";
import { effectiveSpeed, type Pf2eCharacter } from "@/lib/models";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { perceptionTotal } from "@/lib/perception-breakdown";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Главная игрока: не меню, а ответ на вопрос «что сейчас».
 *
 * Раньше здесь была решётка из десяти одинаковых плиток-разделов — та же
 * решётка, что и в боковой навигации, только крупнее. Человек, открывший
 * приложение за столом, первым делом искал глазами свои хиты и кнопку боя, а
 * находил список справочников.
 *
 * Теперь сверху персонаж и его числа, следом — три действия, ради которых
 * приложение и открывают, и только потом разделы, свёрнутые в компактные
 * строки. На ПК разделы дублируются боковой полосой и потому не кричат.
 */

const QUICK = [
  { href: "/combat", label: "В бой", icon: "Swords", tone: "primary" },
  { href: "/character", label: "Лист", icon: "User", tone: "muted" },
  { href: "/inventory", label: "Сумка", icon: "Backpack", tone: "muted" },
] as const;

function StatTile({
  icon: Icon,
  label,
  value,
  tone = "text-foreground",
}: {
  icon: typeof Heart;
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/60 px-2 py-2 text-center">
      <Icon className={`mx-auto mb-1 h-4 w-4 ${tone}`} />
      <div className="t-stat-sm">{value}</div>
      <div className="t-caption text-muted-foreground">{label}</div>
    </div>
  );
}

export function PlayerHome() {
  const { activeCharacter } = useActiveCharacter();
  const [character, setCharacter] = useState<
    (Pf2eCharacter & { _equipmentBonuses?: EquipmentBonuses }) | null
  >(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const params = activeCharacter
      ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
      : "";
    fetch(`/api/character${params}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setCharacter(data && data.id ? data : null);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [activeCharacter]);

  const groups = PLAYER_NAV.filter(
    (i) => i.group === "reference" || i.href === "/notes" || i.href === "/table",
  ).reduce<Record<string, NavItem[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  const ac = character
    ? computeAc(character, character._equipmentBonuses?.ac ?? 0)
    : 0;
  const hpShare =
    character && character.hpMax > 0
      ? Math.max(0, Math.min(1, character.hpCurrent / character.hpMax))
      : 0;

  return (
    <div className="space-y-5">
      {!loaded && <Skeleton className="h-40 rounded-2xl" />}

      {loaded && !character && (
        <Section className="text-center">
          <h2 className="t-screen-title mb-1">Ещё нет персонажа</h2>
          <p className="mx-auto mb-4 max-w-sm t-body text-muted-foreground">
            Заведите героя — и лист, инвентарь, магия и бой начнут показывать
            его числа.
          </p>
          <Link
            href="/characters"
            className="tap-target inline-flex items-center gap-2 rounded-full bg-primary px-5 t-body font-semibold text-primary-foreground"
          >
            Создать персонажа
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Section>
      )}

      {loaded && character && (
        <>
          <Section className="overflow-hidden">
            <div className="flex items-center gap-3">
              <CharacterPortrait character={character} size={56} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate t-screen-title">{character.name}</h2>
                <p className="truncate t-caption text-muted-foreground">
                  {formatAncestry(character)} · {character.characterClass} ·{" "}
                  {character.level} уровень
                </p>
              </div>
              <Link
                href="/character"
                aria-label="Открыть лист персонажа"
                className="tap-target flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
              >
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="t-caption text-muted-foreground">Хиты</span>
                <span className="t-caption font-semibold">
                  {character.hpCurrent} / {character.hpMax}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all ${
                    hpShare > 0.5
                      ? "bg-primary"
                      : hpShare > 0.2
                        ? "bg-chart-5"
                        : "bg-destructive"
                  }`}
                  style={{ width: `${Math.round(hpShare * 100)}%` }}
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <StatTile
                icon={Shield}
                label="КД"
                value={String(ac)}
                tone="text-primary"
              />
              <StatTile
                icon={Eye}
                label="Внимание"
                value={`${perceptionTotal(character) >= 0 ? "+" : ""}${perceptionTotal(character)}`}
              />
              <StatTile
                icon={Footprints}
                label="Скорость"
                value={`${effectiveSpeed(character)} фт`}
              />
            </div>
          </Section>

          <div className="grid grid-cols-3 gap-2.5">
            {QUICK.map((original) => {
              const q = character.level === 0 && original.href === "/combat"
                ? { ...original, href: "/character/edit?setup=1", label: "Подготовить героя" }
                : original;
              return (
              <Link
                key={q.href}
                href={q.href}
                className={`press tap-target flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-4 t-body font-semibold transition-transform active:scale-[0.98] ${
                  q.tone === "primary"
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                    : "border border-border bg-card text-foreground"
                }`}
              >
                <NavIcon name={q.icon} className="h-5 w-5" />
                {q.label}
              </Link>
              );
            })}
          </div>
        </>
      )}

      {Object.entries(groups).map(([group, items]) => (
        <div key={group}>
          <h2 className="t-rubric mb-2 px-1 text-muted-foreground">
            {GROUP_LABEL[group as NavItem["group"]]}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="tap-target flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-primary/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <NavIcon name={item.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block t-card-title">{item.label}</span>
                  {item.hint && (
                    <span className="block truncate t-caption text-muted-foreground">
                      {item.hint}
                    </span>
                  )}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
