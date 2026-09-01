"use client";

import { Sparkles, TrendingUp } from "lucide-react";

import type { Feat } from "@/lib/feats-data";
import { featTypeLabels } from "@/lib/feats-data";
import {
  featNumericEffects,
  featWithoutNumbersReason,
} from "@/lib/feat-summary";
import type { Pf2eCharacter } from "@/lib/models";

/**
 * Подробности черты: что она делает и как это отражается на числах листа.
 *
 * Один блок на три места — мастер повышения, лист персонажа и редактирование,
 * — чтобы описание одной и той же черты нигде не расходилось.
 */
export function FeatDetails({
  feat,
  character,
  compact = false,
}: {
  feat: Feat;
  character?: Pick<Pf2eCharacter, "level" | "speed" | "hpMax"> | null;
  /** Компактный вид: без заголовка с типом и уровнем. */
  compact?: boolean;
}) {
  const numbers = featNumericEffects(feat, character);

  return (
    <div className="space-y-2 text-xs">
      {!compact && (
        <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {featTypeLabels[feat.type]}
          {feat.className
            ? `, ${feat.className.charAt(0).toUpperCase() + feat.className.slice(1)}`
            : feat.raceName
              ? `, ${feat.raceName.charAt(0).toUpperCase() + feat.raceName.slice(1)}`
              : ""}{" "}
          · ур. {feat.level}
        </div>
      )}

      {feat.description ? (
        <p className="text-muted-foreground">{feat.description}</p>
      ) : null}

      {feat.effect ? (
        <div className="rounded border border-border bg-muted/40 p-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            Что делает
          </div>
          <p className="text-foreground/90">{feat.effect}</p>
        </div>
      ) : null}

      {numbers.length > 0 ? (
        <div className="rounded border border-accent/40 bg-accent/5 p-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-accent">
            <TrendingUp className="h-3 w-3" />
            Влияние на числа
          </div>
          <ul className="space-y-1">
            {numbers.map((line, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-muted-foreground">{line.label}:</span>
                <span className="font-semibold text-foreground">
                  {line.value}
                </span>
                {line.forCharacter && (
                  <span className="text-[11px] text-accent">
                    — {line.forCharacter}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded border border-dashed border-border p-2 text-[11px] text-muted-foreground">
          {featWithoutNumbersReason(feat)}
        </p>
      )}
    </div>
  );
}
