"use client";

import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { MapTerrainCanvas } from "@/components/map-terrain-canvas";
import { tokenImageUrl } from "@/lib/token-art";
import { conditionMarks, sameName } from "@/lib/token-marks";
import {
  areaCells,
  areaCoverage,
  gridFeet,
  conePoints,
  lineEnd,
  needsDirection,
  type Point,
  type SpellArea,
} from "@/lib/spell-area";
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

export interface PlacedArea {
  area: SpellArea;
  /** Точка начала в клетках поля. */
  origin: Point;
  /** Куда смотрит фигура: для взрыва и эманации совпадает с началом. */
  towards: Point;
}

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
  activeName = null,
  conditions,
  ruler = false,
  pings,
  onPick,
  onMove,
  canMove,
  onSelect,
  selectedId = null,
  area = null,
  placedArea = null,
  onAreaChange,
}: {
  map: BattleMap;
  zoom?: number;
  /** Фишка игрока: её обводим, чтобы не искать себя на поле. */
  highlightId?: string | null;
  /** Имя того, чей сейчас ход: его фишка получает кольцо. */
  activeName?: string | null;
  /** Состояния по именам участников — значками на фишках. */
  conditions?: Record<string, string[]>;
  /** Линейка: Shift с перетаскиванием меряет расстояние по правилам. */
  ruler?: boolean;
  /** Метки «сюда» от игроков: вспыхивают и гаснут. */
  pings?: { x: number; y: number; by?: string; at: string }[];
  /**
   * Задан — щелчок по полю отдаёт клетку наружу вместо наводки области. Так
   * игрок ставит метку «сюда»: выбрал режим, ткнул в клетку, и всё.
   */
  onPick?: (cell: Point) => void;
  /** Задан — фишки можно перетаскивать. В хранилище уходит конечная клетка. */
  onMove?: (tokenId: string, x: number, y: number) => void;
  /** Кого именно можно двигать: мастеру всех, игроку — только себя. */
  canMove?: (token: MapToken) => boolean;
  onSelect?: (tokenId: string) => void;
  selectedId?: string | null;
  /** Выбранная область заклинания: её ставят щелчком по полю. */
  area?: SpellArea | null;
  /** Уже поставленная область — её видно, пока не убрали. */
  placedArea?: PlacedArea | null;
  /** Куда поставили область: точка начала и точка направления, в клетках. */
  onAreaChange?: (placed: PlacedArea | null) => void;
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

  /*
   * Наводка области заклинания. Взрыв и эманацию ставят щелчком, конусу и
   * линии нужно направление — их тянут: нажал в начале, потянул в сторону,
   * отпустил. Держим в местном состоянии, наружу отдаём только поставленную.
   */
  const [aiming, setAiming] = useState<PlacedArea | null>(null);
  const aimingRef = useRef<PlacedArea | null>(null);
  const setAimBoth = useCallback((next: PlacedArea | null) => {
    aimingRef.current = next;
    setAiming(next);
  }, []);

  const cellAt = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>): Point => {
      const rect = event.currentTarget.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / (CELL * zoom),
        y: (event.clientY - rect.top) / (CELL * zoom),
      };
    },
    [zoom],
  );

  /*
   * Линейка. За столом чаще всего спорят не «где я», а «дострелю ли я», и
   * спрашивают об этом вслух. Меряем по книге: первая диагональ — пять футов,
   * вторая — десять, дальше через одну (`gridFeet`), тем же кодом, что считает
   * клетки под областью.
   *
   * Ведётся с Shift, чтобы не отнимать обычное перетаскивание: фишку двигают
   * куда чаще, чем меряют.
   */
  const [measure, setMeasure] = useState<{ from: Point; to: Point } | null>(null);
  const measuring = useRef(false);

  const measureDown = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (!ruler || !event.shiftKey) return false;
      const at = cellAt(event);
      measuring.current = true;
      setMeasure({ from: at, to: at });
      event.currentTarget.setPointerCapture?.(event.pointerId);
      return true;
    },
    [ruler, cellAt],
  );

  const measureMove = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (!measuring.current) return false;
      setMeasure((prev) => (prev ? { ...prev, to: cellAt(event) } : prev));
      return true;
    },
    [cellAt],
  );

  const measureUp = useCallback(() => {
    if (!measuring.current) return false;
    measuring.current = false;
    setMeasure(null);
    return true;
  }, []);

  const aimDown = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (measureDown(event)) return;
      if (onPick) {
        const at = cellAt(event);
        onPick({ x: Math.floor(at.x), y: Math.floor(at.y) });
        return;
      }
      if (!area || !onAreaChange) return;
      const at = cellAt(event);
      setAimBoth({ area, origin: at, towards: at });
    },
    [area, onAreaChange, cellAt, setAimBoth, measureDown, onPick],
  );

  const aimMove = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (measureMove(event)) return;
      const active = aimingRef.current;
      if (!active) return;
      setAimBoth({ ...active, towards: cellAt(event) });
    },
    [cellAt, setAimBoth, measureMove],
  );

  const aimUp = useCallback(() => {
    if (measureUp()) return;
    const placed = aimingRef.current;
    setAimBoth(null);
    if (!placed) return;
    // Взрыв и эманацию тянуть незачем: направление им не нужно, и случайное
    // движение мыши не должно их перекашивать.
    onAreaChange?.(
      needsDirection(placed.area.shape)
        ? placed
        : { ...placed, towards: placed.origin },
    );
  }, [onAreaChange, setAimBoth, measureUp]);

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
          onPointerDown={aimDown}
          onPointerMove={aimMove}
          onPointerUp={aimUp}
          onPointerCancel={aimUp}
          style={area ? { cursor: "crosshair", touchAction: "none" } : undefined}
        >
          {lines}
          {tokensOnLevel(map).map((token: MapToken) => {
            const cells = tokenCells(token);
            const size = cells * CELL;
            const glyph = tokenGlyph(token.icon);
            const mine = token.id === highlightId;
            // Чей ход — видно на карте, а не только в очереди сбоку.
            const acting = !!activeName && sameName(token.name, activeName);
            const marks = conditionMarks(
              conditions?.[token.name.trim().toLowerCase()] ?? [],
            );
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
                {/* Кровь под павшим. Пятно нарисовано от идентификатора фишки,
                    поэтому у каждого трупа оно своё и не пляшет при
                    перерисовке. Лежит под самой фишкой — это след на полу, а
                    не метка поверх. */}
                {token.dead && <BloodStain seed={token.id} size={size} />}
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
                {/* Кольцо того, чей сейчас ход. Сплошное и снаружи фишки —
                    пунктир уже занят выбором, и два пунктира рядом читались бы
                    как одно и то же. */}
                {acting && !token.dead && (
                  <circle
                    data-testid={`turn-ring-${token.id}`}
                    cx={size / 2}
                    cy={size / 2}
                    r={size / 2 + 2}
                    fill="none"
                    stroke="#e99d70"
                    strokeWidth={3}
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
                {/* Состояния значками. Две-три буквы — всё, что читается на
                    фишке в сорок восемь точек; значение и полный список
                    остаются в подсказке. */}
                {marks.marks.length > 0 && (
                  <g data-testid={`token-marks-${token.id}`}>
                    <title>{marks.title}</title>
                    {marks.marks.map((mark, index) => (
                      <g key={mark.full} transform={`translate(${1 + index * 15} ${-3})`}>
                        <rect
                          width={14}
                          height={11}
                          rx={2}
                          fill={
                            mark.tone === "good"
                              ? "#1f6b4a"
                              : mark.tone === "bad"
                                ? "#8c2f1a"
                                : "#4a5550"
                          }
                          stroke="#0d120f"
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
                    {marks.extra > 0 && (
                      <text
                        x={1 + marks.marks.length * 15 + 2}
                        y={5.5}
                        fontSize={8}
                        fontWeight="700"
                        fill="var(--color-foreground)"
                      >
                        +{marks.extra}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
          {/* Область заклинания поверх поля: подсвеченные клетки и контур
              фигуры. Клетки считаются по правилу диагонали (см. lib/spell-area),
              контур остаётся, потому что по нему видно, куда фигуру навели. */}
          {(aiming ?? placedArea) && (
            <AreaShapeSvg
              placed={(aiming ?? placedArea) as PlacedArea}
              cellFeet={map.cellFeet}
              cols={map.cols}
              rows={map.rows}
            />
          )}
          {/* Метки «сюда». Круг с именем: за столом важнее «кто показывает»,
              чем «на что» — на что и так видно по клетке. */}
          {pings?.map((ping) => (
            <g
              key={`${ping.at}-${ping.x}-${ping.y}`}
              data-testid="table-ping"
              pointerEvents="none"
              transform={`translate(${(Math.floor(ping.x) + 0.5) * CELL} ${(Math.floor(ping.y) + 0.5) * CELL})`}
            >
              <circle r={CELL * 0.45} fill="none" stroke="#f2c14e" strokeWidth={3}>
                <animate attributeName="r" from={CELL * 0.2} to={CELL * 0.45} dur="0.5s" fill="freeze" />
              </circle>
              <circle r={4} fill="#f2c14e" />
              {ping.by && (
                <text
                  y={CELL * 0.45 + 13}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight="700"
                  fill="#f2c14e"
                  stroke="#1c231e"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {ping.by}
                </text>
              )}
            </g>
          ))}
          {/* Линейка поверх всего: её ведут поверх фишек и тумана, и цифра
              должна читаться на любом фоне. */}
          {measure && (
            <g data-testid="ruler" pointerEvents="none">
              <line
                x1={measure.from.x * CELL}
                y1={measure.from.y * CELL}
                x2={measure.to.x * CELL}
                y2={measure.to.y * CELL}
                stroke="#f2c14e"
                strokeWidth={2.5}
                strokeDasharray="6 4"
              />
              {(() => {
                const feet = gridFeet(
                  Math.floor(measure.to.x) - Math.floor(measure.from.x),
                  Math.floor(measure.to.y) - Math.floor(measure.from.y),
                  map.cellFeet,
                );
                const mx = (measure.from.x + measure.to.x) / 2 * CELL;
                const my = (measure.from.y + measure.to.y) / 2 * CELL;
                return (
                  <>
                    <rect x={mx - 26} y={my - 12} width={52} height={20} rx={4} fill="#1c231e" opacity={0.9} />
                    <text
                      x={mx}
                      y={my + 2}
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight="700"
                      fill="#f2c14e"
                      data-testid="ruler-feet"
                    >
                      {feet} фт
                    </text>
                  </>
                );
              })()}
            </g>
          )}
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

/** Фигура области в координатах поля. */
function AreaShapeSvg({
  placed,
  cellFeet,
  cols,
  rows,
}: {
  placed: PlacedArea;
  cellFeet: number;
  cols: number;
  rows: number;
}) {
  const size = areaCells(placed.area, cellFeet);
  const o = { x: placed.origin.x * CELL, y: placed.origin.y * CELL };
  const t = { x: placed.towards.x * CELL, y: placed.towards.y * CELL };
  const r = size * CELL;
  const fill = "rgba(233,157,112,.22)";
  const stroke = "#e99d70";
  // Вспышка при появлении: за столом область ставят посреди разговора, и без
  // движения её просто не замечают. Одна короткая пульсация, не бесконечная —
  // мигающая фигура поверх карты мешала бы весь бой.
  const flash = (
    <animate
      attributeName="opacity"
      from="0.9"
      to="1"
      dur="0.45s"
      fill="freeze"
    />
  );

  /*
   * Подсвеченные клетки — это ответ на вопрос «я в области или нет». Контур
   * фигуры остаётся поверх: по нему видно, куда навели, а по клеткам — кого
   * накрыло. Обводки у клеток нет намеренно: сетка карты и так нарисована, а
   * вторая сетка поверх неё рябит.
   */
  const covered = (
    <g data-testid="area-cells">
      {areaCoverage(placed, cellFeet, cols, rows).map((c) => (
        <rect
          key={`area-${c.x}-${c.y}`}
          data-testid={`area-cell-${c.x}-${c.y}`}
          x={c.x * CELL}
          y={c.y * CELL}
          width={CELL}
          height={CELL}
          fill={fill}
        />
      ))}
    </g>
  );

  if (placed.area.shape === "cone") {
    const pts = conePoints(o, t, r).map((p) => `${p.x},${p.y}`).join(" ");
    return (
      <g>
        {covered}
        <polygon points={pts} fill="none" stroke={stroke} strokeWidth={2}>
          {flash}
        </polygon>
      </g>
    );
  }

  if (placed.area.shape === "line" || placed.area.shape === "wall") {
    const end = lineEnd(o, t, r);
    return (
      <g>
        {covered}
        <line
          x1={o.x}
          y1={o.y}
          x2={end.x}
          y2={end.y}
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="butt"
        />
      </g>
    );
  }

  // Взрыв, эманация и цилиндр — круг заданного радиуса поверх клеток.
  return (
    <g>
      {covered}
      <circle cx={o.x} cy={o.y} r={r} fill="none" stroke={stroke} strokeWidth={2}>
        <animate
          attributeName="r"
          from={r * 0.3}
          to={r}
          dur="0.35s"
          fill="freeze"
        />
        {flash}
      </circle>
    </g>
  );
}

/**
 * Пятно крови под павшей фишкой.
 *
 * Форма выводится из идентификатора: одна и та же фишка всегда получает одно и
 * то же пятно, а разные трупы не выглядят штампованными. Случайности при
 * отрисовке нет намеренно — иначе пятно дёргалось бы на каждой перерисовке
 * поля, а поле перерисовывается на каждый шаг чужой фишки.
 */
function BloodStain({ seed, size }: { seed: string; size: number }) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const rand = (n: number) => ((hash >> (n * 3)) & 7) / 7;

  const cx = size / 2;
  const cy = size / 2;
  const blobs = [0, 1, 2, 3, 4].map((i) => ({
    x: cx + (rand(i) - 0.5) * size * 0.62,
    y: cy + (rand(i + 2) - 0.5) * size * 0.62,
    r: size * (0.12 + rand(i + 4) * 0.16),
  }));

  return (
    <g opacity={0.55} pointerEvents="none">
      {blobs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#7a1f14" />
      ))}
    </g>
  );
}
