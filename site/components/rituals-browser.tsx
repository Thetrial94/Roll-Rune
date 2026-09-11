"use client";

import { useMemo, useState } from "react";
import { Search, X, Clock, Coins, Users, Dice6 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  RITUALS,
  ritualRanks,
  ritualSkills,
  type Ritual,
} from "@/lib/rituals";

// Круги и навыки в справочнике не меняются, поэтому считаются один раз на
// модуль, а не на каждый показ списка.
const RANKS = ritualRanks();
const SKILLS = ritualSkills();

/** Строка «Религия (экспертный)» или «Природа или Религия (экспертный)». */
export function primaryCheckLabel(ritual: Ritual): string {
  return `${ritual.primarySkills.join(" или ")} (${ritual.primaryRank})`;
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2 t-caption">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <span className="text-muted-foreground shrink-0">{label}:</span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}

export default function RitualsBrowser() {
  const [search, setSearch] = useState("");
  const [rank, setRank] = useState<number | null>(null);
  const [skill, setSkill] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = RITUALS;
    if (rank !== null) result = result.filter((r) => r.rank === rank);
    if (skill) result = result.filter((r) => r.primarySkills.includes(skill));
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.englishName.toLowerCase().includes(q) ||
          r.short.toLowerCase().includes(q),
      );
    }
    return [...result].sort(
      (a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ru"),
    );
  }, [rank, skill, search]);

  return (
    <div>
      <div className="mb-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Поиск ритуалов..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 pl-9 pr-9 bg-background/80 max-sm:min-h-[44px]"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Очистить поиск"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Круг:
          </span>
          <button
            data-active={rank === null}
            onClick={() => setRank(null)}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium press transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все
          </button>
          {RANKS.map((r) => (
            <button
              key={r}
              data-active={rank === r}
              onClick={() => setRank(rank === r ? null : r)}
              className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] data-[active=true]:bg-accent data-[active=true]:text-white"
            >
              {r}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="t-caption font-medium text-muted-foreground mr-1 shrink-0">
            Навык:
          </span>
          <button
            data-active={skill === null}
            onClick={() => setSkill(null)}
            className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium press transition-colors data-[active=true]:bg-accent data-[active=true]:text-white text-muted-foreground hover:text-foreground border border-border max-sm:min-h-[44px]"
          >
            Все
          </button>
          {SKILLS.map((s) => (
            <button
              key={s}
              data-active={skill === s}
              onClick={() => setSkill(skill === s ? null : s)}
              className="rounded-full px-3 py-1.5 sm:py-1 t-caption font-medium transition-colors border border-border text-muted-foreground hover:text-foreground max-sm:min-h-[44px] data-[active=true]:bg-accent data-[active=true]:text-white"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-lg font-medium text-muted-foreground">
            Ничего не найдено
          </p>
          <button
            onClick={() => {
              setSearch("");
              setRank(null);
              setSkill(null);
            }}
            className="mt-4 t-body text-accent underline underline-offset-2"
          >
            Сбросить все фильтры
          </button>
        </div>
      ) : (
        <>
          <p className="mb-4 t-body text-muted-foreground">
            Найдено: {filtered.length} из {RITUALS.length}
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            {filtered.map((ritual) => (
              <Card
                key={ritual.id}
                data-testid={`ritual-${ritual.id}`}
                className="h-full ring-1 ring-border bg-card/95"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <Badge
                        variant="outline"
                        className="t-caption bg-chart-4/10 text-chart-4"
                      >
                        Ритуал {ritual.rank}
                      </Badge>
                      <CardTitle className="text-base font-semibold leading-tight">
                        {ritual.name}
                      </CardTitle>
                      <p className="t-caption text-muted-foreground">
                        {ritual.englishName}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="t-caption text-muted-foreground">{ritual.short}</p>

                  <div className="space-y-1 rounded-lg bg-muted/40 p-2">
                    <Row
                      icon={<Dice6 className="h-3.5 w-3.5" />}
                      label="Основная проверка"
                      value={primaryCheckLabel(ritual)}
                    />
                    <Row
                      icon={<Clock className="h-3.5 w-3.5" />}
                      label="Проведение"
                      value={ritual.castingTime}
                    />
                    <Row
                      icon={<Users className="h-3.5 w-3.5" />}
                      label="Помощники"
                      value={
                        ritual.secondaryCasters === 0
                          ? "не нужны"
                          : `${ritual.secondaryCasters} — ${ritual.secondaryChecks.join(", ")}`
                      }
                    />
                    <Row
                      icon={<Coins className="h-3.5 w-3.5" />}
                      label="Расходы"
                      value={ritual.cost ?? "в книге не указаны"}
                    />
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 t-caption text-muted-foreground">
                    {ritual.range && <span>Дистанция: {ritual.range}</span>}
                    {ritual.area && <span>Область: {ritual.area}</span>}
                    {ritual.targets && <span>Цель: {ritual.targets}</span>}
                    {ritual.duration && (
                      <span>Длительность: {ritual.duration}</span>
                    )}
                  </div>

                  {ritual.failure && (
                    <p className="rounded-lg bg-destructive/10 px-2 py-1.5 t-caption text-destructive">
                      Если не вышло: {ritual.failure}
                    </p>
                  )}

                  {/* Игра по книге, а три ритуала пришли из ремастерных
                      изданий. Пусть за столом это видно, а не выясняется
                      посреди обряда. */}
                  {ritual.edition && (
                    <p
                      className="rounded-lg bg-muted px-2 py-1.5 t-caption text-muted-foreground"
                      data-testid="ritual-edition"
                    >
                      {ritual.edition}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1">
                    {ritual.traits.map((t) => (
                      <span
                        key={t}
                        className="t-caption px-1.5 py-0.5 rounded bg-accent/10 text-accent"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
