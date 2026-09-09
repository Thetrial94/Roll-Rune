"use client";

/**
 * Что рисуется поверх фишки: кольцо хода и значки состояний.
 *
 * Поля два — мастерское в разделе «Карты» и общее на боевом экране и столе, —
 * и рисуют они одни и те же фишки. Первый заход сделал кольцо и значки только
 * на втором поле, и мастер за своей картой их не видел. Чтобы не заводить одно
 * и то же дважды (эту болезнь мы ловили уже пять раз), отрисовка живёт здесь.
 */

import { conditionMarks } from "@/lib/token-marks";

/** Кольцо того, чей сейчас ход. Снаружи фишки: пунктир занят выбором. */
export function TurnRing({ size, tokenId }: { size: number; tokenId: string }) {
  return (
    <circle
      data-testid={`turn-ring-${tokenId}`}
      cx={size / 2}
      cy={size / 2}
      r={size / 2 + 2}
      fill="none"
      stroke="var(--map-ring)"
      strokeWidth={3}
      pointerEvents="none"
    />
  );
}

const TONE_FILL: Record<string, string> = {
  good: "var(--map-good)",
  bad: "var(--map-hp-low)",
  flat: "var(--map-flat)",
};

/**
 * Значки состояний. Две-три буквы — всё, что читается на кружке в сорок восемь
 * точек; значение и полный список уходят в подсказку.
 */
export function ConditionMarks({
  labels,
  tokenId,
}: {
  labels: string[];
  tokenId: string;
}) {
  const { marks, extra, title } = conditionMarks(labels);
  if (!marks.length) return null;

  return (
    <g data-testid={`token-marks-${tokenId}`} pointerEvents="none">
      <title>{title}</title>
      {marks.map((mark, index) => (
        <g key={mark.full} transform={`translate(${1 + index * 15} ${-3})`}>
          <rect
            width={14}
            height={11}
            rx={2}
            fill={TONE_FILL[mark.tone] ?? TONE_FILL.flat}
            stroke="var(--map-ink-strong)"
            strokeWidth={0.75}
          />
          <text
            x={7}
            y={8.5}
            textAnchor="middle"
            fontSize={8}
            fontWeight="700"
            fill="#fff"
          >
            {mark.short}
          </text>
        </g>
      ))}
      {extra > 0 && (
        <text
          x={1 + marks.length * 15 + 2}
          y={5.5}
          fontSize={8}
          fontWeight="700"
          fill="var(--color-foreground)"
        >
          +{extra}
        </text>
      )}
    </g>
  );
}
