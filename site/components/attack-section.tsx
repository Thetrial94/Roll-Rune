"use client";

import { Swords, Crosshair } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ValueTooltip } from "@/components/value-tooltip";
import { RollableValue } from "@/components/roll-panel";
import type { Pf2eAttack } from "@/lib/models";
import { getProficiencyBonus } from "@/lib/models";

const PROFICIENCY_NAMES: Record<string, string> = {
  untrained: "Неизучено",
  trained: "Изучено",
  expert: "Эксперт",
  master: "Мастер",
  legendary: "Легенда",
};

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

function signed(value: number): string {
  return `${value >= 0 ? "+" : ""}${value}`;
}

const ELEMENT_NAMES: Record<string, string> = {
  fire: "огонь",
  cold: "холод",
  electricity: "электричество",
  acid: "кислота",
  sound: "звук",
};

/**
 * Применяет руну мощи (Разящую): умножает кости урона в строке вида «1к8+3»
 * на указанное количество. extraDice — число дополнительных костей (1/2/3),
 * поэтому итоговое число костей = 1 + extraDice.
 */
function applyStrikingDice(damage: string, extraDice: number): string {
  if (!extraDice || extraDice <= 0) return damage;
  const multiplier = 1 + extraDice;
  const replaced = damage.replace(/^(\d+)\s*к\s*(\d+)/i, (_m, count, sides) => {
    return `${parseInt(count, 10) * multiplier}к${sides}`;
  });
  return replaced;
}

interface AttackSectionProps {
  title: string;
  icon: "melee" | "ranged";
  attacks: Pf2eAttack[];
  abilityLabel: string;
  abilityShort: string;
  ability: number;
  proficiency: keyof typeof PROFICIENCY_NAMES;
  level: number;
  attackRuneBonus: number;
  damageRuneBonus: number;
  elementRune?: string | null;
}

interface AttackItemProps {
  atk: Pf2eAttack;
  /** Дальний бой мешает Неуклюжий, ближний — Ослаблен. */
  ranged: boolean;
  abilityLabel: string;
  abilityShort: string;
  abilityModValue: number;
  proficiency: keyof typeof PROFICIENCY_NAMES;
  level: number;
  attackRuneBonus: number;
  damageRuneBonus: number;
  elementRune?: string | null;
}

function AttackItem({
  atk,
  ranged,
  abilityLabel,
  abilityShort,
  abilityModValue,
  proficiency,
  level,
  attackRuneBonus,
  damageRuneBonus,
  elementRune,
}: AttackItemProps) {
  const profBonus = getProficiencyBonus(level, proficiency);
  const itemBonus = atk.bonus - abilityModValue - profBonus;
  const totalHit = atk.bonus + attackRuneBonus;

  const hitLines = [
    {
      label: `${abilityLabel} (${signed(abilityModValue)})`,
      value: signed(abilityModValue),
    },
    {
      label: `Владение (${PROFICIENCY_NAMES[proficiency]})`,
      value: `+${profBonus}`,
    },
    { label: "Предмет", value: signed(itemBonus) },
    ...(attackRuneBonus > 0
      ? [{ label: "Руны точности", value: `+${attackRuneBonus}` }]
      : []),
  ];

  return (
    <div className="rounded-md border bg-card/40 px-2.5 py-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="font-medium">{atk.name}</span>
        {atk.traits && (
          <span className="text-[10px] text-muted-foreground">
            {atk.traits}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground">Попадание</span>
          <ValueTooltip
            formula="модификатор + владение + предмет + руны"
            lines={hitLines}
            total={signed(totalHit)}
          >
            <RollableValue
              label={atk.name}
              slot={{ type: "attack", ranged }}
              modifier={totalHit}
            >
              <span className="text-sm font-bold text-primary">
                {signed(totalHit)}
              </span>
            </RollableValue>
          </ValueTooltip>
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
        <span>
          <span className="mr-1">база ({abilityShort}):</span>
          <span className="font-semibold text-foreground">
            {signed(abilityModValue)}
          </span>
        </span>
        <span>
          <span className="mr-1">владение:</span>
          <span className="font-semibold text-foreground">+{profBonus}</span>
        </span>
        <span>
          <span className="mr-1">предмет:</span>
          <span className="font-semibold text-foreground">
            {signed(itemBonus)}
          </span>
        </span>
        {attackRuneBonus > 0 && (
          <span>
            <span className="mr-1">руны:</span>
            <span className="font-semibold text-primary">
              +{attackRuneBonus}
            </span>
          </span>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
        <span className="text-muted-foreground">Урон</span>
        <span className="font-semibold">
          {applyStrikingDice(atk.damage, damageRuneBonus)}
          {elementRune ? " + 1к6" : ""}
        </span>
        {damageRuneBonus > 0 && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
            ×{1 + damageRuneBonus} костей (руна мощи)
          </span>
        )}
        {elementRune && (
          <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] text-destructive">
            +1к6 {ELEMENT_NAMES[elementRune] ?? elementRune} (стихийная руна)
          </span>
        )}
      </div>
    </div>
  );
}

export function AttackSection({
  title,
  icon,
  attacks,
  abilityLabel,
  abilityShort,
  ability,
  proficiency,
  level,
  attackRuneBonus,
  damageRuneBonus,
  elementRune,
}: AttackSectionProps) {
  const Icon = icon === "melee" ? Swords : Crosshair;
  const iconColor = icon === "melee" ? "text-destructive" : "text-chart-3";

  return (
    <Card className="ring-1 ring-border">
      <CardContent className="p-3">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
          {title}
        </h3>
        <div className="space-y-1.5">
          {attacks.length === 0 ? (
            <div className="text-[11px] text-muted-foreground px-1">
              Нет атак
            </div>
          ) : (
            attacks.map((atk, i) => (
              <AttackItem
                key={i}
                atk={atk}
                ranged={icon === "ranged"}
                abilityLabel={abilityLabel}
                abilityShort={abilityShort}
                abilityModValue={abilityMod(ability)}
                proficiency={proficiency}
                level={level}
                attackRuneBonus={attackRuneBonus}
                damageRuneBonus={damageRuneBonus}
                elementRune={elementRune}
              />
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
