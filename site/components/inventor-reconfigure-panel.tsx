"use client";

import { useState } from "react";
import { Check, Wrench } from "lucide-react";

import {
  canReconfigure,
  reconfigurableSlots,
  reconfigure,
} from "@/lib/inventor-reconfigure";
import type { Pf2eCharacter } from "@/lib/models";

/**
 * «Перенастройка» изобретателя на экране редактирования.
 *
 * Классовая особенность третьего уровня говорит: «потратив 1 день свободного
 * времени и сделав проверку Ремесла, вы заменяете одну модификацию инновации
 * на другую того же ранга». До сих пор это была строка в списке особенностей:
 * выбранная на повышении модификация оставалась с персонажем навсегда.
 *
 * Панель живёт в редактировании, а не на боевом экране: перенастройка — дело
 * свободного времени между приключениями. Бросок Ремесла приложение не делает
 * и делать не должно — его бросают за столом; здесь записывается результат.
 */
export function InventorReconfigurePanel({
  character,
  onChange,
}: {
  character: Pf2eCharacter;
  onChange: (choices: Record<string, string>) => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);

  if (!canReconfigure(character.characterClass, character.level)) return null;
  const slots = reconfigurableSlots(character.classChoices);
  if (slots.length === 0) return null;

  return (
    <section
      className="rounded-xl border p-4"
      data-testid="inventor-reconfigure"
    >
      <h3 className="mb-1 flex items-center gap-2 t-body font-semibold">
        <Wrench className="h-4 w-4 text-accent" />
        Перенастройка
      </h3>
      <p className="mb-3 t-caption text-muted-foreground">
        День свободного времени и проверка Ремесла по высокому КС вашего уровня.
        При успехе одна модификация меняется на другую того же ранга. Бросок за
        столом — здесь записывается результат.
      </p>

      <div className="space-y-3">
        {slots.map((slot) => (
          <div key={slot.key}>
            <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
              <span className="t-caption uppercase tracking-wide text-muted-foreground">
                {slot.title}
              </span>
              <span className="t-body font-medium">{slot.current.name}</span>
              <button
                type="button"
                aria-label={`Перенастроить: ${slot.title}`}
                onClick={() =>
                  setOpenKey(openKey === slot.key ? null : slot.key)
                }
                className="tap-mini t-caption font-medium text-accent hover:underline"
              >
                {openKey === slot.key ? "Отмена" : "Заменить"}
              </button>
            </div>

            {openKey === slot.key && (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {slot.alternatives.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={`Поставить модификацию: ${option.name}`}
                    title={option.short}
                    onClick={() => {
                      onChange(
                        reconfigure(
                          character.classChoices,
                          slot.key,
                          option.id,
                        ),
                      );
                      setOpenKey(null);
                    }}
                    className="flex items-start justify-between gap-2 rounded-lg border border-input bg-card p-2.5 text-left transition-colors hover:border-accent"
                  >
                    <span className="min-w-0">
                      <span className="block t-body font-medium">
                        {option.name}
                      </span>
                      <span className="block line-clamp-2 t-caption text-muted-foreground">
                        {option.short}
                      </span>
                    </span>
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
