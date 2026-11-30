"use client";

import { useCallback, useEffect, useState } from "react";
import { Flame, Sparkles, Wand2 } from "lucide-react";

import { getSpellById } from "@/lib/spells-data";
import {
  loadMagicState,
  saveMagicState,
  type MagicState,
} from "@/lib/magic-store";
import { castPreparedSlot, castSpontaneous } from "@/lib/spellcasting";

/**
 * Заклинания на боевом экране.
 *
 * Раньше их там не было вовсе: у игрока в бою только удары, хотя половина
 * партии — заклинатели. Ячейки, фокус и КС заклинаний лежали в
 * `lib/magic-store.ts` и выводились на лист, но во время боя игрок открывал
 * отдельный экран «Магия» и тратил ячейку там, а в журнал боя это не попадало.
 *
 * Здесь только то, что нужно в бою: что можно сотворить и что от этого
 * осталось. Подготовка на день по-прежнему на своём экране — в бою её не
 * делают.
 */
export function CombatSpells({
  characterId,
  spellDc,
  onCast,
}: {
  characterId: string;
  /** КС заклинаний с листа: считать его здесь заново незачем. */
  spellDc?: number | null;
  /** Запись в журнал боя: что сотворили и что потратили. */
  onCast: (text: string) => void;
}) {
  const [magic, setMagic] = useState<MagicState | null>(null);

  useEffect(() => {
    // Character spell state is localStorage-backed and unavailable during SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMagic(loadMagicState(characterId));
  }, [characterId]);

  const apply = useCallback((next: MagicState) => {
    saveMagicState(next);
    setMagic(next);
  }, []);

  if (!magic) return null;

  const nameOf = (spellId: string | null) =>
    (spellId && getSpellById(spellId)?.name) || "пустая ячейка";

  const cantrips = magic.cantrips ?? [];
  const prepared = (magic.prepared ?? []).filter((s) => s.rank > 0);
  const spont = (magic.spont ?? []).filter((p) => p.rank > 0);
  const focus = magic.focus;
  const hasAnything =
    cantrips.length > 0 ||
    prepared.length > 0 ||
    spont.length > 0 ||
    (focus?.max ?? 0) > 0;
  if (!hasAnything) return null;

  const ranks = [...new Set(prepared.map((s) => s.rank))].sort((a, b) => a - b);

  return (
    <section className="pb-3">
      <div className="mb-2 flex items-baseline gap-2.5">
        <span className="t-rubric flex-1" style={{ color: "var(--text-muted)" }}>
          Заклинания
        </span>
        {spellDc != null && (
          <span className="t-caption" style={{ color: "var(--text-muted)" }}>
            КС {spellDc}
          </span>
        )}
      </div>

      {cantrips.length > 0 && (
        <div className="mb-2">
          <p className="mb-1 t-caption" style={{ color: "var(--text-muted)" }}>
            Кантрипы — без затрат
          </p>
          <div className="flex flex-wrap gap-1.5">
            {cantrips.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onCast(`Кантрип: ${nameOf(id)}`)}
                className="press tap-mini rounded-full px-2.5 t-caption font-medium"
                style={{ background: "rgba(255,255,255,.1)", color: "var(--text-secondary)" }}
              >
                <Sparkles className="mr-1 inline h-3 w-3" />
                {nameOf(id)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Подготовленные: каждая ячейка — своё заклинание, и тратится именно она */}
      {ranks.map((rank) => {
        const slots = prepared.filter((s) => s.rank === rank);
        return (
          <div key={`p${rank}`} className="mb-2">
            <p className="mb-1 t-caption" style={{ color: "var(--text-muted)" }}>
              {rank} круг
            </p>
            <div className="flex flex-wrap gap-1.5">
              {slots.map((slot) => (
                <button
                  key={`${slot.rank}-${slot.index}`}
                  type="button"
                  disabled={slot.expended || !slot.spellId}
                  aria-label={`Сотворить: ${nameOf(slot.spellId)}`}
                  onClick={() => {
                    apply({
                      ...magic,
                      prepared: castPreparedSlot(
                        magic.prepared,
                        slot.rank,
                        slot.index,
                      ),
                    });
                    onCast(`${nameOf(slot.spellId)} — ${rank} круг`);
                  }}
                  className="press tap-mini rounded-full px-2.5 t-caption font-medium disabled:opacity-40"
                  style={{
                    background: slot.expended
                      ? "rgba(255,255,255,.05)"
                      : "color-mix(in srgb, var(--color-primary) 20%, transparent)",
                    color: slot.expended ? "rgba(255,255,255,.4)" : "var(--text-secondary)",
                  }}
                >
                  <Wand2 className="mr-1 inline h-3 w-3" />
                  {nameOf(slot.spellId)}
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* Спонтанные: ячейки круга общие, заклинание выбирается при сотворении */}
      {spont.map((pool) => (
        <div key={`s${pool.rank}`} className="mb-2 flex items-center gap-2">
          <span className="t-caption" style={{ color: "var(--text-muted)" }}>
            {pool.rank} круг
          </span>
          <span className="flex flex-1 gap-1">
            {Array.from({ length: pool.total }).map((_, i) => (
              <span
                key={i}
                className="h-2 flex-1 rounded-full"
                style={{
                  background:
                    i < pool.total - pool.used
                      ? "var(--color-primary)"
                      : "rgba(255,255,255,.14)",
                }}
              />
            ))}
          </span>
          <button
            type="button"
            disabled={pool.used >= pool.total}
            aria-label={`Потратить ячейку ${pool.rank} круга`}
            onClick={() => {
              apply({ ...magic, spont: castSpontaneous(magic.spont, pool.rank) });
              onCast(`Ячейка ${pool.rank} круга потрачена`);
            }}
            className="press tap-mini rounded-full px-2.5 t-caption font-medium disabled:opacity-40"
            style={{ background: "color-mix(in srgb, var(--color-primary) 20%, transparent)", color: "var(--text-secondary)" }}
          >
            Потратить
          </button>
        </div>
      ))}

      {focus && focus.max > 0 && (
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
          <span className="flex-1 t-caption" style={{ color: "var(--text-muted)" }}>
            Фокус {focus.current} из {focus.max}
          </span>
          <button
            type="button"
            disabled={focus.current <= 0}
            aria-label="Потратить очко фокуса"
            onClick={() => {
              apply({
                ...magic,
                focus: { ...focus, current: Math.max(0, focus.current - 1) },
              });
              onCast("Потрачено очко фокуса");
            }}
            className="press tap-mini rounded-full px-2.5 t-caption font-medium disabled:opacity-40"
            style={{ background: "color-mix(in srgb, var(--color-accent) 22%, transparent)", color: "var(--color-accent)" }}
          >
            Потратить
          </button>
        </div>
      )}
    </section>
  );
}
