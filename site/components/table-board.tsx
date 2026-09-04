"use client";

import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { MapTerrainCanvas } from "@/components/map-terrain-canvas";
import { tokenImageUrl } from "@/lib/token-art";
import {
  activeLevel,
  clampToken,
  isHidden,
  tokenCells,
  tokenGlyph,
  tokensOnLevel,
  type BattleMap,
  type MapToken,
  type TokenKind,
} from "@/lib/map-store";

/**
 * Поле боя без инструментов рисования.
 *
 * У мастера в разделе «Карты» поле обвешано кистями, стенами и дверьми — на
 * столе игроков и на боевом экране всё это лишнее. Рисунок местности берётся
 * тем же холстом, что и у мастера, поэтому карта совпадает клетка в клетку.
 *
 * Фишки двигаются, если передан `onMove`. Без него поле только смотрится —
 * так оно и работает на «Столе», где лишний повод случайно подвинуть чужую
 * фишку не нужен. На боевом экране двигать можно: раньше ради одного шага
 * мастер уходил в раздел «Карты» и возвращался обратно.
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
  onMove,
  canMove,
  onSelect,
  selectedId = null,
}: {
  map: BattleMap;
  zoom?: number;
  /** Фишка игрока: её обводим, чтобы не искать себя на поле. */
  highlightId?: string | null;
  /** Задан — фишки можно перетаскивать. В хранилище уходит конечная клетка. */
  onMove?: (tokenId: string, x: number, y: number) => void;
  /** Кого именно можно двигать: мастеру всех, игроку — только себя. */
  canMove?: (token: MapToken) => boolean;
  onSelect?: (tokenId: string) => void;
  selectedId?: string | null;
}) {
  const width = map.cols * CELL;
  const height = map.rows * CELL;

  // Перетаскивание держим в локальном состоянии: наружу уходит только конечная
  // клетка, иначе на каждый пиксель шёл бы новый снимок карты. Источник истины
  // по ходу — ref: он меняется сразу, а состояние React отложенно.
  const dragRef = useRef<{ tokenId: string; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{
    tokenId: string;
    x: number;
    y: number;
  } | null>(null);
  const originRef = useRef<{
    px: number;
    py: number;
    x: number;
    y: number;
  } | null>(null);
  const step = CELL * zoom;

  const setDragBoth = useCallback(
    (next: { tokenId: string; x: number; y: number } | null) => {
      dragRef.current = next;
      setDrag(next);
    },
    [],
  );

  const movable = useCallback(
    (token: MapToken) => !!onMove && (canMove ? canMove(token) : true),
    [onMove, canMove],
  );

  const startDrag = useCallback(
    (event: ReactPointerEvent<SVGGElement>, token: MapToken) => {
      onSelect?.(token.id);
      if (!movable(token)) return;
      event.preventDefault();
      event.stopPropagation();
      try {
        (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
      } catch {
        /* указатель недоступен для захвата — тащим без него */
      }
      originRef.current = {
        px: event.clientX,
        py: event.clientY,
        x: token.x,
        y: token.y,
      };
      setDragBoth({ tokenId: token.id, x: token.x, y: token.y });
    },
    [movable, onSelect, setDragBoth],
  );

  const onDragMove = useCallback(
    (event: ReactPointerEvent<SVGGElement>) => {
      const origin = originRef.current;
      const active = dragRef.current;
      if (!active || !origin) return;
      const token = map.tokens.find((t) => t.id === active.tokenId);
      if (!token) return;
      const dx = (event.clientX - origin.px) / step;
      const dy = (event.clientY - origin.py) / step;
      const spot = clampToken(map, origin.x + dx, origin.y + dy, token.size);
      if (spot.x !== active.x || spot.y !== active.y) {
        setDragBoth({ tokenId: active.tokenId, ...spot });
      }
    },
    [map, step, setDragBoth],
  );

  const endDrag = useCallback(() => {
    const finished = dragRef.current;
    originRef.current = null;
    setDragBoth(null);
    if (finished) onMove?.(finished.tokenId, finished.x, finished.y);
  }, [onMove, setDragBoth]);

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
            const picked = token.id === selectedId;
            const dragging = drag?.tokenId === token.id;
            const px = dragging ? drag.x : token.x;
            const py = dragging ? drag.y : token.y;
            const canDrag = movable(token);
            return (
              <g
                key={token.id}
                data-testid={`token-${token.id}`}
                data-cell={`${px},${py}`}
                transform={`translate(${px * CELL} ${py * CELL})`}
                onPointerDown={(event) => startDrag(event, token)}
                onPointerMove={onDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                style={{
                  cursor: canDrag ? (dragging ? "grabbing" : "grab") : undefined,
                  touchAction: canDrag ? "none" : undefined,
                }}
                opacity={dragging ? 0.85 : 1}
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
                {picked && (
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={size / 2 - 1}
                    fill="none"
                    stroke="#f2c14e"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}
                {/* Мёртвая фишка перечёркнута, а не просто бледная: за столом
                    при беглом взгляде бледность читается как «далеко» или
                    «в тумане», а не как «готов». */}
                {token.dead && (
                  <g stroke="#c0492c" strokeWidth={3} strokeLinecap="round">
                    <line x1={size * 0.28} y1={size * 0.28} x2={size * 0.72} y2={size * 0.72} />
                    <line x1={size * 0.72} y1={size * 0.28} x2={size * 0.28} y2={size * 0.72} />
                  </g>
                )}
                {!token.dead &&
                  typeof token.hp === "number" &&
                  typeof token.hpMax === "number" && (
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
