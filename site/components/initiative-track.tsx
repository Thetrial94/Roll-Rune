"use client";

import { Skull } from "lucide-react";
import type { Combatant } from "@/lib/combat-session";

/**
 * Полоса инициативы: очередь ходов всей группы.
 *
 * Порядок общий для стола, поэтому он вверху экрана и всегда виден.
 * Активный жетон крупнее и обведён, враги — медью, союзники — зеленью,
 * потерявшие связь приглушены.
 */

export interface InitiativeTrackProps {
  order: Combatant[];
  turnIndex: number;
  onJump: (index: number) => void;
}

export function InitiativeTrack({
  order,
  turnIndex,
  onJump,
}: InitiativeTrackProps) {
  return (
    <div
      className="flex gap-2.5 overflow-x-auto px-[18px] pb-1"
      style={{ scrollbarWidth: "none" }}
      role="list"
      aria-label="Очередь инициативы"
    >
      {order.map((c, i) => {
        const active = i === turnIndex;
        const foe = c.kind === "foe";

        return (
          <button
            key={c.id}
            type="button"
            role="listitem"
            onClick={() => onJump(i)}
            aria-current={active ? "true" : undefined}
            className={`press flex w-16 shrink-0 flex-col items-center gap-1.5 transition-opacity ${
              c.offline ? "opacity-45" : ""
            }`}
          >
            {/* Слот фиксированной высоты: активный жетон растёт, не сдвигая подписи */}
            <span className="flex h-[58px] items-center justify-center">
              <span
                className={`flex items-center justify-center rounded-full font-bold transition-all ${
                  active ? "h-14 w-14 text-[22px]" : "h-11 w-11 text-[17px]"
                }`}
                style={{
                  background: active
                    ? foe
                      ? "var(--color-accent-strong)"
                      : "var(--color-primary)"
                    : foe
                      ? "color-mix(in srgb, var(--color-accent-strong) 22%, transparent)"
                      : "rgba(255,255,255,.12)",
                  color: active
                    ? foe
                      ? "#fff"
                      : "var(--text-inverse)"
                    : foe
                      ? "var(--color-accent)"
                      : "var(--text-secondary)",
                  border: active
                    ? "3px solid #fff"
                    : "1px solid rgba(255,255,255,.16)",
                }}
              >
                {foe ? (
                  <Skull className="h-[21px] w-[21px]" />
                ) : (
                  c.name.charAt(0).toUpperCase()
                )}
              </span>
            </span>

            <span
              className="t-caption whitespace-nowrap font-semibold"
              style={{ color: active ? "#fff" : foe ? "var(--color-accent)" : "var(--text-secondary)" }}
            >
              {c.name}
            </span>
            <span
              className="whitespace-nowrap t-caption"
              style={{ color: foe ? "var(--color-accent)" : "var(--text-muted)" }}
            >
              {c.offline ? "нет связи" : `${c.hp}/${c.hpMax}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
