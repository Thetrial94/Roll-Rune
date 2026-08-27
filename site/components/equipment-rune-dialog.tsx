"use client";

import { useState } from "react";
import { weaponRuneSlots, armorRuneSlots } from "@/lib/data";
import { RuneSelector } from "@/components/rune-selector";
import { Button } from "@/components/ui/button";
import type { InventoryItem, EquipmentSlot } from "@/lib/models";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface EquipmentRuneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem;
  slot: EquipmentSlot;
  runes: Record<string, string>;
  onSave: (runes: Record<string, string>) => void;
}

export function EquipmentRuneDialog({
  open,
  onOpenChange,
  item,
  slot: _slot,
  runes: initialRunes,
  onSave,
}: EquipmentRuneDialogProps) {
  const [runes, setRunes] = useState<Record<string, string>>(initialRunes);

  const isWeapon = item.category === "weapon";
  const isArmor = item.category === "armor";
  const runeSlots = isWeapon ? weaponRuneSlots : isArmor ? armorRuneSlots : [];

  if (runeSlots.length === 0) return null;

  const hasChanges = JSON.stringify(runes) !== JSON.stringify(initialRunes);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setRunes(initialRunes);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Руны — {item.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {isWeapon
              ? "Выберите руны для оружия:"
              : "Выберите руны для брони:"}
          </p>
          <RuneSelector
            slots={runeSlots}
            selections={runes}
            onChange={setRunes}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setRunes(initialRunes);
              onOpenChange(false);
            }}
          >
            Отмена
          </Button>
          <Button onClick={() => onSave(runes)} disabled={!hasChanges}>
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
