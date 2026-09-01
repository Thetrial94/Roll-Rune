"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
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
} from "@/lib/character-conditions";
import {
  conditionsOf,
  setConditions,
  saveConditions,
  subscribeConditions,
  getConditionsSnapshot,
  getConditionsServerSnapshot,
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
}: {
  characterId: string;
  /** Черты персонажа: от них зависит предел умирания («Живучий»). */
  feats?: string[];
}) {
  const state = useSyncExternalStore(
    subscribeConditions,
    getConditionsSnapshot,
    getConditionsServerSnapshot,
  );
  const [pick, setPick] = useState("");

  const conditions = useMemo(
    () => conditionsOf(state, characterId),
    [state, characterId],
  );
  const effects = useMemo(() => conditionEffects(conditions), [conditions]);

  const apply = (next: ActiveCondition[]) => {
    saveConditions(setConditions(state, characterId, next));
  };

  const available = CONDITION_DEFS.filter(
    (def) => !conditions.some((c) => c.key === def.key),
  );

  const dyingCondition = conditions.find((c) => c.key === "dying");
  const doomed = conditions.find((c) => c.key === "doomed");
  const deathAt = dyingThreshold(feats, doomed ? conditionValue(doomed) : 0);

  return (
    <Card className="ring-1 ring-border" data-testid="conditions-panel">
      <CardContent className="p-3 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
          <HeartCrack className="h-3.5 w-3.5 text-destructive" />
          Состояния
        </h3>

        {dyingCondition && (
          // Предел умирания зависит от «Обречён» и черты «Живучий», поэтому
          // показываем его числом: держать его в голове посреди боя тяжело.
          <p className="mb-1.5 rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-[11px]">
            Умирает {conditionValue(dyingCondition)} из {deathAt}. Смерть при{" "}
            {deathAt}.
            {feats?.some((f) => f === "diehard" || f.startsWith("diehard-")) &&
              " Предел поднят чертой «Живучий»."}
          </p>
        )}
        {conditions.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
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
                  className="flex items-center gap-1 rounded-full border bg-destructive/10 px-2 py-0.5 text-[11px]"
                >
                  <span className="font-medium">
                    {conditionLabel(condition)}
                  </span>
                  {def?.valued && (
                    <>
                      <button
                        type="button"
                        aria-label={`Уменьшить: ${def.name}`}
                        onClick={() =>
                          apply(removeCondition(conditions, condition.key))
                        }
                        className="flex h-4 w-4 items-center justify-center rounded-full bg-muted"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Увеличить: ${def.name}`}
                        onClick={() => apply(addCondition(conditions, def.key))}
                        className="flex h-4 w-4 items-center justify-center rounded-full bg-muted"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={`Убрать: ${def?.name ?? condition.key}`}
                    onClick={() =>
                      apply(
                        removeCondition(conditions, condition.key, {
                          whole: true,
                        }),
                      )
                    }
                    className="flex h-4 w-4 items-center justify-center rounded-full bg-muted"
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
              apply(addCondition(conditions, value));
            }}
          >
            <SelectTrigger
              className="h-8 flex-1 text-xs"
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
              className="h-8 px-2 text-xs"
              aria-label="Снять все состояния"
              onClick={() => apply([])}
            >
              Снять все
            </Button>
          )}
        </div>

        {effects.notes.length > 0 && (
          <ul
            className="space-y-0.5 text-[11px] text-muted-foreground"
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
