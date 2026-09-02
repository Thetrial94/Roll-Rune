"use client";

import { useState } from "react";

import {
  type ShopItem,
  type RuneSelections,
  getRuneSlotsForCategory,
} from "@/lib/data";
import { RuneSelector } from "@/components/rune-selector";
import { AddToInventoryButton } from "@/components/add-to-inventory-button";

export function DetailRuneSelector({ item }: { item: ShopItem }) {
  const [runes, setRunes] = useState<RuneSelections>({});

  const slots = getRuneSlotsForCategory(item.category);
  const hasRuneSlots = slots.length > 0;
  const hasRunes = Object.keys(runes).length > 0;

  return (
    <div className="space-y-3">
      {hasRuneSlots && (
        <>
          <h3 className="t-body font-semibold text-foreground">Руны</h3>
          {hasRunes && (
            <p className="t-caption text-muted-foreground">
              Предмет будет добавлен с выбранными рунами
            </p>
          )}
          <RuneSelector slots={slots} selections={runes} onChange={setRunes} />
        </>
      )}
      <div className="pt-2">
        <AddToInventoryButton
          item={item}
          runes={hasRunes ? runes : undefined}
        />
      </div>
    </div>
  );
}
