"use client";

import { type RuneSlotDef, type RuneSelections } from "@/lib/data";

const runeColors: Record<string, string> = {
  elemental:
    "data-[active=true]:bg-destructive data-[active=true]:text-destructive-foreground border-destructive text-destructive hover:bg-destructive/10",
  accuracy:
    "data-[active=true]:bg-accent data-[active=true]:text-accent-foreground border-accent text-accent hover:bg-accent/10",
  might:
    "data-[active=true]:bg-accent data-[active=true]:text-accent-foreground border-accent text-accent hover:bg-accent/10",
  resilience:
    "data-[active=true]:bg-chart-1 data-[active=true]:text-white border-chart-1 text-chart-1 hover:bg-chart-1/10",
  protection:
    "data-[active=true]:bg-chart-3 data-[active=true]:text-white border-chart-3 text-chart-3 hover:bg-chart-3/10",
  dexterity:
    "data-[active=true]:bg-primary data-[active=true]:text-primary-foreground border-primary text-primary hover:bg-primary/10",
};

export function RuneSelector({
  slots,
  selections,
  onChange,
  compact,
}: {
  slots: RuneSlotDef[];
  selections: RuneSelections;
  onChange: (selections: RuneSelections) => void;
  compact?: boolean;
}) {
  if (slots.length === 0) return null;

  function handleSelect(slotKey: string, value: string) {
    const next = { ...selections };
    if (next[slotKey] === value) {
      delete next[slotKey];
    } else {
      next[slotKey] = value;
    }
    onChange(next);
  }

  return (
    <div className={`space-y-2 ${compact ? "mt-2" : "mt-4"}`}>
      {slots.map((slot) => (
        <div key={slot.key}>
          <div
            className={`flex items-center gap-2 ${compact ? "mb-1" : "mb-1.5"}`}
          >
            <span
              className={`font-medium text-muted-foreground ${compact ? "text-[10px]" : "text-xs"}`}
            >
              {slot.label}
            </span>
            {!compact && (
              <span className="text-[10px] text-muted-foreground/60">
                {slot.description}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {slot.choices.map((choice) => (
              <button
                key={choice.value}
                data-active={selections[slot.key] === choice.value}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  handleSelect(slot.key, choice.value);
                }}
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors max-sm:min-h-[36px] ${runeColors[slot.key] || ""}`}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
