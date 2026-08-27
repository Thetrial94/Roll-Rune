"use client";

import type { Creature } from "@/lib/encounter";
import { signedValue, type Adjustment, adjustmentHint } from "@/lib/creature-statblock";

/**
 * Справка по существу прямо в очереди боя: спасброски, удары, способности.
 * Числа книжные — если существо подстроено, об этом говорит отдельная строка.
 */
export function CreatureStatblock({
  creature,
  adjustment = null,
}: {
  creature: Creature;
  adjustment?: Adjustment;
}) {
  const hint = adjustmentHint(adjustment);

  return (
    <div className="space-y-2" data-testid="creature-statblock">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 t-caption text-muted-foreground">
        <span className="font-semibold text-foreground">Статблок</span>
        {creature.traits.length > 0 && <span>{creature.traits.join(", ")}</span>}
        {creature.source && <span>{creature.source}</span>}
      </div>

      {hint && (
        <p className="t-caption text-[var(--copper-600)]" data-testid="statblock-adjust">
          {hint}
        </p>
      )}

      {creature.saves && (
        <div className="flex flex-wrap gap-3 t-caption">
          <span>
            Стойкость{" "}
            <span className="font-semibold">
              {signedValue(creature.saves.fortitude)}
            </span>
          </span>
          <span>
            Реакция{" "}
            <span className="font-semibold">
              {signedValue(creature.saves.reflex)}
            </span>
          </span>
          <span>
            Воля{" "}
            <span className="font-semibold">
              {signedValue(creature.saves.will)}
            </span>
          </span>
        </div>
      )}

      {creature.strikes && creature.strikes.length > 0 && (
        <ul className="space-y-1" data-testid="statblock-strikes">
          {creature.strikes.map((strike) => (
            <li
              key={strike.name}
              className="rounded-lg bg-muted/60 px-2 py-1 t-caption"
            >
              <span className="font-semibold">{strike.name}</span>{" "}
              <span className="text-primary font-semibold">
                {signedValue(strike.bonus)}
              </span>{" "}
              <span>{strike.damage}</span>
              {strike.traits && (
                <span className="block text-muted-foreground">
                  {strike.traits}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {creature.abilities && creature.abilities.length > 0 && (
        <ul className="space-y-1" data-testid="statblock-abilities">
          {creature.abilities.map((ability) => (
            <li key={ability.name} className="t-caption">
              <span className="font-semibold">{ability.name}.</span>{" "}
              <span className="text-muted-foreground">{ability.text}</span>
            </li>
          ))}
        </ul>
      )}

      {(creature.immunities ||
        creature.resistances ||
        creature.weaknesses ||
        creature.languages) && (
        <div className="space-y-0.5 t-caption text-muted-foreground">
          {creature.immunities && <div>Иммунитеты: {creature.immunities}</div>}
          {creature.resistances && (
            <div>Сопротивления: {creature.resistances}</div>
          )}
          {creature.weaknesses && <div>Уязвимости: {creature.weaknesses}</div>}
          {creature.languages && <div>Языки: {creature.languages}</div>}
        </div>
      )}

      {creature.skills && creature.skills.length > 0 && (
        <div className="t-caption text-muted-foreground">
          Навыки:{" "}
          {creature.skills
            .map((s) => `${s.name} ${signedValue(s.value)}`)
            .join(", ")}
        </div>
      )}

      {creature.note && (
        <p className="t-caption text-muted-foreground">{creature.note}</p>
      )}
    </div>
  );
}
