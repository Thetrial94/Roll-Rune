"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Lightbulb } from "lucide-react";

/**
 * Подсказка «что можно сделать в свой ход».
 *
 * В ходу три действия, и новичок за столом чаще всего застревает не на том,
 * куда бить, а на том, что вообще бывает: что стоит одного действия, что двух,
 * и чем отличается реакция. Раньше на боевом экране этого не было нигде —
 * приходилось листать книгу или спрашивать мастера.
 *
 * Здесь только базовые действия, одинаковые для всех классов: классовые и
 * навыковые остаются в справочнике «Развитие» и на ширме мастера.
 */

interface ActionHint {
  cost: string;
  name: string;
  note: string;
}

const HINTS: ActionHint[] = [
  { cost: "1", name: "Удар", note: "Атака оружием. Вторая за ход −5, третья −10; ловким оружием −4 и −8." },
  { cost: "1", name: "Шаг", note: "5 футов без провокации." },
  { cost: "1", name: "Перемещение", note: "До своей скорости. Провоцирует." },
  { cost: "1", name: "Поднять щит", note: "Бонус щита к КД до начала вашего следующего хода." },
  { cost: "1", name: "Укрыться", note: "+2 к КД за препятствием; с поднятым башенным щитом +4." },
  { cost: "1", name: "Взаимодействие", note: "Выхватить оружие, открыть дверь, достать предмет." },
  { cost: "1", name: "Прицеливание", note: "Определить, что рядом; часть действий её требует." },
  { cost: "1", name: "Вставание", note: "Подняться из положения лёжа. Провоцирует." },
  { cost: "1", name: "Указание", note: "Показать союзникам на спрятавшегося противника." },
  { cost: "2", name: "Сотворение заклинания", note: "Обычно два действия; бывают в одно и в три." },
  { cost: "R", name: "Реакция", note: "Одна между своими ходами: провоцированный удар, блок щитом и прочее." },
];

export function ActionHints() {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-[20px] p-3" style={{ background: "rgba(0,0,0,.18)" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Что можно сделать в свой ход"
        className="press tap-mini flex w-full items-center gap-2 text-left"
      >
        <Lightbulb className="h-4 w-4 shrink-0" style={{ color: "var(--color-accent)" }} />
        <span className="flex-1 t-caption font-semibold" style={{ color: "var(--text-secondary)" }}>
          Что можно сделать в свой ход
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
        ) : (
          <ChevronDown className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
        )}
      </button>

      {open && (
        <ul className="mt-2 space-y-2">
          {HINTS.map((hint) => (
            <li key={hint.name} className="flex gap-2">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md t-caption font-bold"
                style={{
                  background:
                    hint.cost === "R"
                      ? "color-mix(in srgb, var(--color-accent) 22%, transparent)"
                      : "color-mix(in srgb, var(--color-primary) 22%, transparent)",
                  color: hint.cost === "R" ? "var(--color-accent)" : "var(--color-primary)",
                }}
              >
                {hint.cost}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block t-caption font-semibold" style={{ color: "var(--text-primary)" }}>
                  {hint.name}
                </span>
                <span className="block t-caption" style={{ color: "var(--text-muted)" }}>
                  {hint.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
