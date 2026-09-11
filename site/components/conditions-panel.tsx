"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { HeartCrack, Plus, Minus, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CONDITION_DEFS,
  addCondition,
  removeCondition,
  conditionLabel,
  conditionEffects,
  findCondition,
  type ActiveCondition,
  dyingThreshold,
  conditionValue,
  isSheetCondition,
  mergeConditions,
  type SheetConditionKey,
  type SheetConditionValues,
} from "@/lib/character-conditions";
import {
  conditionsOf,
  setConditions,
  saveConditions,
  subscribeConditions,
  getConditionsSnapshot,
  getConditionsServerSnapshot,
  migrateConditions,
} from "@/lib/conditions-store";

/**
 * Состояния персонажа как данные.
 *
 * Раньше на листе была свободная строка: «Ослаблен 2» ни на что не влиял.
 * Теперь состояние — запись со значением, и его поправки сразу входят в
 * броски с листа. Состояния живут в памяти устройства и переживают
 * перезапуск, но лист персонажа не меняют: это временное состояние стола.
 */
export function ConditionsPanel({
  characterId,
  feats,
  sheet,
  onSheetChange,
  fromTable = [],
}: {
  characterId: string;
  /** Черты персонажа: от них зависит предел умирания («Живучий»). */
  feats?: string[];
  /**
   * «Умирает» и «Ранен» с листа персонажа. Их значение — одно на всё
   * приложение: панель его показывает, но хранит лист.
   */
  sheet?: SheetConditionValues;
  /** Записать новое значение «Умирает» или «Ранен» в лист. */
  onSheetChange?: (key: SheetConditionKey, value: number) => void;
  /** Повешенные мастером: их видно, но снять их может только он. */
  fromTable?: { key: string; value?: number }[];
}) {
  const state = useSyncExternalStore(
    subscribeConditions,
    getConditionsSnapshot,
    getConditionsServerSnapshot,
  );
  const [pick, setPick] = useState("");

  // Старые записи «Умирает» и «Ранен» в столе переписываются очищенными —
  // иначе они так и лежат в памяти устройства и уезжают в синхронизацию.
  useEffect(() => {
    migrateConditions();
  }, []);

  const stored = useMemo(
    () => conditionsOf(state, characterId),
    [state, characterId],
  );
  // Показываем и считаем всё вместе: временные состояния стола и те два, что
  // лежат на листе.
  const conditions = useMemo(
    () => mergeConditions(stored, sheet),
    [stored, sheet],
  );
  // Что повесил мастер — отдельным рядом: снять это игрок не может, и делать
  // вид, что может, было бы обманом.
  const master = useMemo(
    () =>
      fromTable.filter((c) => !conditions.some((own) => own.key === c.key)),
    [fromTable, conditions],
  );
  const effects = useMemo(() => conditionEffects(conditions), [conditions]);

  const dyingCondition = conditions.find((c) => c.key === "dying");
  const doomed = conditions.find((c) => c.key === "doomed");
  const deathAt = dyingThreshold(feats, doomed ? conditionValue(doomed) : 0);

  const apply = (next: ActiveCondition[]) => {
    saveConditions(
      setConditions(
        state,
        characterId,
        next.filter((c) => !isSheetCondition(c.key)),
      ),
    );
  };

  /** Изменение состояния: с листа — через лист, остальные — в столе. */
  const bump = (key: string, delta: number) => {
    if (isSheetCondition(key)) {
      if (!onSheetChange) return;
      const current = sheet?.[key] ?? 0;
      // «Умирает» не растёт выше предела: на пределе персонаж уже погиб.
      const cap = key === "dying" ? deathAt : 4;
      onSheetChange(key, Math.max(0, Math.min(cap, current + delta)));
      return;
    }
    apply(
      delta > 0
        ? addCondition(conditions, key)
        : removeCondition(conditions, key),
    );
  };

  const clear = (key: string) => {
    if (isSheetCondition(key)) {
      onSheetChange?.(key, 0);
      return;
    }
    apply(removeCondition(conditions, key, { whole: true }));
  };

  const available = CONDITION_DEFS.filter(
    (def) =>
      !conditions.some((c) => c.key === def.key) &&
      // Без пути записи в лист «Умирает» и «Ранен» добавить неоткуда:
      // предлагать их значило бы пообещать то, чего панель не сделает.
      (!isSheetCondition(def.key) || onSheetChange !== undefined),
  );

  return (
    <Card className="ring-1 ring-border" data-testid="conditions-panel">
      <CardContent className="p-3 space-y-2">
        <h3 className="t-caption font-bold uppercase tracking-wider flex items-center gap-1.5">
          <HeartCrack className="h-3.5 w-3.5 text-destructive" />
          Состояния
        </h3>

        {dyingCondition && (
          // Предел умирания зависит от «Обречён» и черты «Живучий», поэтому
          // показываем его числом: держать его в голове посреди боя тяжело.
          <p className="mb-1.5 rounded border border-destructive/40 bg-destructive/10 px-2 py-1 t-caption">
            Умирает {conditionValue(dyingCondition)} из {deathAt}. Смерть при{" "}
            {deathAt}.
            {feats?.some((f) => f === "diehard" || f.startsWith("diehard-")) &&
              " Предел поднят чертой «Живучий»."}
          </p>
        )}
        {master.length > 0 && (
          <div>
            <p className="mb-1 t-caption text-muted-foreground">От мастера</p>
            <ul className="flex flex-wrap gap-1.5">
              {master.map((c) => {
                const def = findCondition(c.key);
                return (
                  <li
                    key={c.key}
                    title={def?.note}
                    className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 t-caption font-medium text-accent"
                  >
                    {def?.name ?? c.key}
                    {c.value != null ? ` ${c.value}` : ""}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {conditions.length === 0 && master.length === 0 ? (
          <p className="t-caption text-muted-foreground">
            Состояний нет. Добавленное состояние само войдёт в броски с листа.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-1.5" data-testid="condition-chips">
            {conditions.map((condition) => {
              const def = findCondition(condition.key);
              return (
                <li
                  key={condition.key}
                  title={def?.note}
                  className="flex items-center gap-1 rounded-full border bg-destructive/10 px-2 py-0.5 t-caption"
                >
                  <span className="font-medium">
                    {conditionLabel(condition)}
                  </span>
                  {def?.valued && (
                    <>
                      <button
                        type="button"
                        aria-label={`Уменьшить: ${def.name}`}
                        onClick={() => bump(condition.key, -1)}
                        className="press flex h-4 w-4 items-center justify-center rounded-full bg-muted"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Увеличить: ${def.name}`}
                        onClick={() => bump(def.key, 1)}
                        className="press flex h-4 w-4 items-center justify-center rounded-full bg-muted"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={`Убрать: ${def?.name ?? condition.key}`}
                    onClick={() => clear(condition.key)}
                    className="press flex h-4 w-4 items-center justify-center rounded-full bg-muted"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-center gap-1.5">
          <Select
            value={pick}
            onValueChange={(value) => {
              if (!value) return;
              setPick("");
              if (isSheetCondition(value)) {
                onSheetChange?.(value, 1);
                return;
              }
              apply(addCondition(conditions, value));
            }}
          >
            <SelectTrigger
              className="h-8 flex-1 t-caption"
              aria-label="Добавить состояние"
            >
              <SelectValue placeholder="Добавить состояние…" />
            </SelectTrigger>
            <SelectContent>
              {available.map((def) => (
                <SelectItem key={def.key} value={def.key}>
                  {def.name} — {def.note}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {conditions.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-2 t-caption"
              aria-label="Снять все состояния"
              onClick={() => {
                apply([]);
                for (const key of ["dying", "wounded"] as SheetConditionKey[]) {
                  if ((sheet?.[key] ?? 0) > 0) onSheetChange?.(key, 0);
                }
              }}
            >
              Снять все
            </Button>
          )}
        </div>

        {effects.notes.length > 0 && (
          <ul
            className="space-y-0.5 t-caption text-muted-foreground"
            data-testid="condition-effects"
          >
            {effects.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
            {effects.ac !== 0 && (
              <li className="text-destructive">
                КД сейчас {effects.ac} — учтите при защите
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
