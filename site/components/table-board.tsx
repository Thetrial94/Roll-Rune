"use client";

import { MapTerrainCanvas } from "@/components/map-terrain-canvas";
import { tokenImageUrl } from "@/lib/token-art";
import {
  activeLevel,
  isHidden,
  tokenCells,
  tokenGlyph,
  tokensOnLevel,
  type BattleMap,
  type MapToken,
  type TokenKind,
} from "@/lib/map-store";

/**
 * Поле стола глазами игрока: то же, что у мастера, но смотреть — и только.
 *
 * Мастерское поле обвешано кистями, перетаскиванием и выделением, и тащить
 * всё это на экран игрока незачем: лишний повод случайно подвинуть чужую
 * фишку. Рисунок местности берётся тем же холстом, что и у мастера, поэтому
 * карта совпадает клетка в клетку.
 */

const CELL = 48;

const KIND_FILL: Record<TokenKind, string> = {
  player: "var(--color-primary)",
  ally: "var(--color-accent)",
  foe: "var(--color-destructive)",
  hazard: "#b45309",
  marker: "var(--color-muted-foreground)",
};

function initial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

export function TableBoard({
  map,
  zoom = 1,
  highlightId = null,
}: {
  map: BattleMap;
  zoom?: number;
  /** Фишка игрока: её обводим, чтобы не искать себя на поле. */
  highlightId?: string | null;
}) {
  const width = map.cols * CELL;
  const height = map.rows * CELL;

  const lines = [];
  for (let c = 0; c <= map.cols; c++) {
    lines.push(
      <line
        key={`v${c}`}
        x1={c * CELL}
        y1={0}
        x2={c * CELL}
        y2={height}
        stroke="currentColor"
        strokeWidth={c % 5 === 0 ? 1.4 : 0.6}
        opacity={c % 5 === 0 ? 0.45 : 0.22}
      />,
    );
  }
  for (let r = 0; r <= map.rows; r++) {
    lines.push(
      <line
        key={`h${r}`}
        x1={0}
        y1={r * CELL}
        x2={width}
        y2={r * CELL}
        stroke="currentColor"
        strokeWidth={r % 5 === 0 ? 1.4 : 0.6}
        opacity={r % 5 === 0 ? 0.45 : 0.22}
      />,
    );
  }

  const fogCells: { x: number; y: number }[] = [];
  if (activeLevel(map).fog) {
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (isHidden(map, x, y)) fogCells.push({ x, y });
      }
    }
  }

  return (
    <div className="overflow-auto rounded-xl border bg-muted/30 p-2" data-testid="table-canvas">
      <div className="relative" style={{ width: width * zoom, height: height * zoom }}>
        <MapTerrainCanvas map={map} cell={CELL} zoom={zoom} className="absolute left-0 top-0" />
        <svg
          width={width * zoom}
          height={height * zoom}
          viewBox={`0 0 ${width} ${height}`}
          className="absolute left-0 top-0 select-none text-muted-foreground"
        >
          {lines}
          {tokensOnLevel(map).map((token: MapToken) => {
            const cells = tokenCells(token);
            const size = cells * CELL;
            const glyph = tokenGlyph(token.icon);
            const mine = token.id === highlightId;
            return (
              <g
                key={token.id}
                data-testid={`token-${token.id}`}
                data-cell={`${token.x},${token.y}`}
                transform={`translate(${token.x * CELL} ${token.y * CELL})`}
              >
                {tokenImageUrl(token) ? (
                  <>
                    <clipPath id={`table-clip-${token.id}`}>
                      <circle cx={size / 2} cy={size / 2} r={size / 2 - 3} />
                    </clipPath>
                    <image
                      href={tokenImageUrl(token)}
                      x={3}
                      y={3}
                      width={size - 6}
                      height={size - 6}
                      clipPath={`url(#table-clip-${token.id})`}
                      opacity={token.dead ? 0.35 : 1}
                      preserveAspectRatio="xMidYMid slice"
                    />
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={size / 2 - 3}
                      fill="none"
                      stroke={mine ? "#f2c14e" : token.color || KIND_FILL[token.kind]}
                      strokeWidth={mine ? 4 : 2.5}
                    />
                  </>
                ) : (
                  <>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={size / 2 - 3}
                  fill={token.color || KIND_FILL[token.kind]}
                  opacity={token.dead ? 0.35 : 0.9}
                  stroke={mine ? "#f2c14e" : "none"}
                  strokeWidth={mine ? 3 : 0}
                />
                <text
                  x={size / 2}
                  y={size / 2 + (glyph ? 6 : 5)}
                  textAnchor="middle"
                  fontSize={glyph ? Math.min(26, 18 * cells) : Math.min(20, 13 * cells)}
                  fontWeight="700"
                  fill="#fff"
                >
                  {glyph ?? initial(token.name)}
                </text>
                  </>
                )}
                {typeof token.hp === "number" && typeof token.hpMax === "number" && (
                  <rect
                    x={3}
                    y={size - 7}
                    width={Math.max(
                      0,
                      (size - 6) * Math.min(1, Math.max(0, token.hp / Math.max(1, token.hpMax))),
                    )}
                    height={4}
                    rx={2}
                    fill={token.hp > token.hpMax / 2 ? "#4d9a5c" : "#c0492c"}
                  />
                )}
              </g>
            );
          })}
          {fogCells.map(({ x, y }) => (
            <rect
              key={`fog-${x}-${y}`}
              data-testid={`fog-${x}-${y}`}
              x={x * CELL}
              y={y * CELL}
              width={CELL}
              height={CELL}
              fill="#141210"
              opacity={0.88}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
