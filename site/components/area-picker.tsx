"use client";

import { Circle, Cone, Eraser, Minus } from "lucide-react";

import {
  AREA_LABEL,
  areaLabel,
  type AreaShape,
  type SpellArea,
} from "@/lib/spell-area";

/**
 * Выбор области заклинания для наводки на карте.
 *
 * Область в книге записана словами — «взрыв 20 футов», «конус 60». Прикидывать
 * на глаз, кого накроет, за столом спорят чаще всего. Здесь выбирают фигуру и
 * размер, а дальше ставят её на поле: взрыв щелчком, конус и линию — потянув в
 * нужную сторону.
 */

const SHAPES: { shape: AreaShape; icon: typeof Circle }[] = [
  { shape: "burst", icon: Circle },
  { shape: "cone", icon: Cone },
  { shape: "line", icon: Minus },
];

/** Размеры, которые встречаются в книге чаще всего. */
const FEET = [5, 10, 15, 20, 30, 60];

export function AreaPicker({
  area,
  onChange,
  onClear,
  cellFeet,
  placed,
}: {
  area: SpellArea | null;
  onChange: (area: SpellArea | null) => void;
  onClear: () => void;
  cellFeet: number;
  /** Поставлена ли область на поле — тогда есть что убирать. */
  placed: boolean;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-3">
      <div className="mb-2 flex items-baseline gap-2">
        <h2 className="flex-1 t-rubric text-muted-foreground">
          Область заклинания
        </h2>
        {(area || placed) && (
          <button
            type="button"
            onClick={() => {
              onChange(null);
              onClear();
            }}
            aria-label="Убрать область"
            className="tap-mini inline-flex items-center gap-1 t-caption text-muted-foreground hover:text-accent"
          >
            <Eraser className="h-3.5 w-3.5" />
            Убрать
          </button>
        )}
      </div>

      <div className="mb-2 flex flex-wrap gap-1.5">
        {SHAPES.map(({ shape, icon: Icon }) => (
          <button
            key={shape}
            type="button"
            data-active={area?.shape === shape}
            aria-pressed={area?.shape === shape}
            aria-label={`Фигура: ${AREA_LABEL[shape]}`}
            onClick={() =>
              onChange({ shape, feet: area?.feet ?? (shape === "cone" ? 30 : 20) })
            }
            className="tap-mini inline-flex items-center gap-1 rounded-full border border-border-strong px-2.5 t-caption font-medium transition-colors data-[active=true]:border-accent data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
          >
            <Icon className="h-3.5 w-3.5" />
            {AREA_LABEL[shape]}
          </button>
        ))}
      </div>

      {area && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {FEET.map((feet) => (
              <button
                key={feet}
                type="button"
                data-active={area.feet === feet}
                aria-pressed={area.feet === feet}
                aria-label={`Размер: ${feet} футов`}
                onClick={() => onChange({ ...area, feet })}
                className="tap-mini rounded-full border border-border-strong px-2 t-caption font-medium transition-colors data-[active=true]:border-accent data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
              >
                {feet}
              </button>
            ))}
          </div>
          <p className="mt-2 t-caption text-muted-foreground">
            {areaLabel(area, cellFeet)}.{" "}
            {area.shape === "burst"
              ? "Щёлкните по полю."
              : "Нажмите в начале и потяните в сторону."}
          </p>
        </>
      )}
    </section>
  );
}
