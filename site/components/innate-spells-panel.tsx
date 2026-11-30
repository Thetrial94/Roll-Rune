"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, RotateCcw } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  loadInnate,
  saveInnate,
  setInnateChoice,
  syncInnate,
  updateInnate,
  type InnateState,
} from "@/lib/innate-store";
import {
  canCastInnate,
  castInnate,
  innateAtWill,
  uncastInnate,
  TRADITION_LABEL,
  type Tradition,
} from "@/lib/spellcasting";
import { FEAT_INNATE_SPELLS } from "@/lib/feat-innate-spells";
import { getFeatById } from "@/lib/feats-data";
import { SPELLS } from "@/lib/magic-spells";

/**
 * Врождённые заклинания — те, что дают расовые и классовые черты.
 *
 * Раньше им негде было лечь: черта писала «раз в день вы можете сотворять
 * „Святилище“», а приложение об этом не знало, и игрок считал использования на
 * бумажке. Панель показывает список, помнит расход и возвращает его ночным
 * отдыхом.
 *
 * Заклинание хранится названием, а не ссылкой: список заклинаний приложения —
 * выборка, и почти ни одного из них там нет. Если запись всё-таки есть, имя
 * становится ссылкой на её карточку.
 */
export function InnateSpellsPanel({
  characterId,
  feats,
}: {
  characterId: string;
  feats: string[] | undefined;
}) {
  const [state, setState] = useState<InnateState | null>(null);

  useEffect(() => {
    // Пока черты не приехали (undefined), хранилище не трогаем: пересборка по
    // пустоте стёрла бы расход за день и выбор игрока.
    // Reconcile the browser store after hydration/character changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(syncInnate(characterId, feats));
  }, [characterId, feats]);

  // Ночной отдых на листе персонажа возвращает и врождённые: панель
  // перечитывает хранилище, когда его правят из другого места.
  useEffect(() => {
    const reread = () => setState(loadInnate(characterId));
    window.addEventListener("storage", reread);
    return () => window.removeEventListener("storage", reread);
  }, [characterId]);

  const apply = useCallback((next: InnateState) => {
    saveInnate(next);
    setState(next);
  }, []);

  if (!state || state.spells.length === 0) return null;

  /**
   * Есть ли это заклинание в наборе приложения. Отдельной страницы у
   * заклинания нет, поэтому не ссылка, а пометка: по ней видно, что подробности
   * можно найти поиском, а не только в книге.
   */
  const inCatalog = (name: string): boolean =>
    SPELLS.some((s) => s.name.toLowerCase() === name.trim().toLowerCase());

  return (
    <Card data-testid="innate-spells">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" />
          <h2 className="t-body font-semibold text-foreground">
            Врождённые заклинания
          </h2>
          <span className="t-caption text-muted-foreground">
            {state.spells.length}
          </span>
        </div>
        <p className="t-caption text-muted-foreground">
          Их дают черты. Расход возвращается ночным отдыхом.
        </p>

        <ul className="space-y-2">
          {state.spells.map((spell) => {
            const feat = getFeatById(spell.featId);
            const grantIndex = Number(spell.id.split("#")[1] ?? 0);
            const grant = FEAT_INNATE_SPELLS[spell.featId]?.[grantIndex];
            const atWill = innateAtWill(spell);
            const shown = spell.chosen?.trim() || spell.name;
            const known = inCatalog(shown);
            const left = atWill ? null : (spell.usesPerDay ?? 0) - spell.used;
            const period = spell.period === "week" ? "в неделю" : "в день";

            return (
              <li
                key={spell.id}
                className="rounded-lg border border-border bg-card/60 p-2.5"
                data-testid={`innate-${spell.id}`}
              >
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="t-body font-medium text-foreground">
                    {shown}
                  </span>
                  {known && (
                    <Link
                      href="/search"
                      className="t-caption text-muted-foreground underline underline-offset-2"
                    >
                      есть в справочнике
                    </Link>
                  )}
                  {spell.englishName && (
                    <span className="t-caption text-muted-foreground">
                      ({spell.englishName})
                    </span>
                  )}
                  {spell.rank != null && (
                    <Badge variant="secondary" className="t-caption">
                      {spell.rank === 0 ? "заговор" : `${spell.rank} круг`}
                    </Badge>
                  )}
                  {spell.tradition && (
                    <span className="t-caption text-muted-foreground">
                      {TRADITION_LABEL[spell.tradition as Tradition] ??
                        spell.tradition}
                    </span>
                  )}
                </div>

                <div className="t-caption text-muted-foreground">
                  {feat ? (
                    <Link
                      href="/development"
                      className="underline underline-offset-2"
                    >
                      {feat.name}
                    </Link>
                  ) : (
                    spell.featId
                  )}
                  {spell.note ? ` · ${spell.note}` : ""}
                </div>

                {grant?.choose && (
                  <div className="mt-2 space-y-1">
                    <label
                      className="t-caption text-muted-foreground"
                      htmlFor={`choice-${spell.id}`}
                    >
                      Выбирает игрок: {grant.choose}
                    </label>
                    <Input
                      id={`choice-${spell.id}`}
                      value={spell.chosen ?? ""}
                      placeholder="Что выбрано"
                      onChange={(e) =>
                        apply(setInnateChoice(state, spell.id, e.target.value))
                      }
                      className="h-8 t-caption"
                    />
                  </div>
                )}

                <div className="mt-2 flex items-center gap-2">
                  {atWill ? (
                    <span className="t-caption text-muted-foreground">
                      По желанию — считать нечего
                    </span>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!canCastInnate(spell)}
                        onClick={() =>
                          apply(updateInnate(state, spell.id, castInnate))
                        }
                      >
                        Сотворить
                      </Button>
                      <span
                        className="t-caption text-muted-foreground"
                        data-testid={`innate-left-${spell.id}`}
                      >
                        Осталось {left} из {spell.usesPerDay} {period}
                      </span>
                      {spell.used > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Вернуть использование"
                          onClick={() =>
                            apply(updateInnate(state, spell.id, uncastInnate))
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
