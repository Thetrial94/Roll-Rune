"use client";

import type { Spell } from "@/lib/magic-spells";
import { TRADITION_LABEL, type Tradition } from "@/lib/spellcasting";

/**
 * Подробности заклинания: то, что нужно за столом, когда очередь дошла до вас.
 *
 * На листе персонажа заклинания и фокусы были просто списком названий —
 * «Огненный столп (ур. 5)», — и чтобы вспомнить дистанцию или спасбросок,
 * приходилось уходить в справочник. Теперь строка раскрывается на месте, как
 * это уже сделано у черт.
 */
export function SpellDetails({
  spell,
  compact = false,
}: {
  spell: Spell;
  compact?: boolean;
}) {
  const rows: Array<[string, string]> = [];
  if (spell.actions) rows.push(["Действия", spell.actions]);
  if (spell.range) rows.push(["Дистанция", spell.range]);
  if (spell.area) rows.push(["Область", spell.area]);
  if (spell.targets) rows.push(["Цель", spell.targets]);
  if (spell.save) rows.push(["Спасбросок", spell.save]);
  if (spell.duration) rows.push(["Длительность", spell.duration]);

  const traditions = spell.traditions
    .map((t) => TRADITION_LABEL[t as Tradition] ?? t)
    .join(", ");

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <p className="t-caption text-muted-foreground">{spell.short}</p>

      {/* Игра у нас по книге, а справочники игроки читают и новые. Без этой
          строки «Обморожение» в списке не найдётся: там «Луч холода». */}
      {spell.remasterName && (
        <p className="t-caption text-muted-foreground" data-testid="spell-remaster-name">
          В ремастере — {spell.remasterName}
        </p>
      )}

      {rows.length > 0 && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-1 t-caption">
              <span className="shrink-0 text-muted-foreground">{label}:</span>
              <span className="min-w-0">{value}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1">
        {spell.kind !== "focus" && traditions && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 t-caption text-primary">
            {traditions}
          </span>
        )}
        {spell.classes?.map((cls) => (
          <span
            key={cls}
            className="rounded bg-primary/10 px-1.5 py-0.5 t-caption text-primary"
          >
            {cls}
          </span>
        ))}
        {spell.traits.map((trait) => (
          <span
            key={trait}
            className="rounded bg-accent/10 px-1.5 py-0.5 t-caption text-accent"
          >
            {trait}
          </span>
        ))}
      </div>
    </div>
  );
}
