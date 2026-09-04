"use client";

import { type RuneSlotDef, type RuneSelections } from "@/lib/data";

/**
 * Выбранная руна заливается акцентом, невыбранная — спокойный контур.
 *
 * Раньше у каждого гнезда был свой цвет: стихийные руны рисовались красным
 * (`destructive`), то есть тем же цветом, которым в приложении помечены урон
 * и удаление, — ряд «Огня / Холода / Электричества» читался как список
 * опасных действий. Гнёзда и без того подписаны слева, так что цвет теперь
 * говорит только одно: выбрано или нет.
 */
const RUNE_CHIP =
  "border-border-strong text-foreground hover:bg-accent/10 " +
  "data-[active=true]:border-accent data-[active=true]:bg-accent " +
  "data-[active=true]:text-accent-foreground";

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
              className={`font-medium text-muted-foreground ${compact ? "t-caption" : "t-caption"}`}
            >
              {slot.label}
            </span>
            {!compact && (
              <span className="t-caption text-muted-foreground/60">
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
                className={`tap-mini inline-flex items-center rounded-full border px-2.5 py-1 t-caption font-medium transition-colors max-sm:min-h-[40px] ${RUNE_CHIP}`}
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
