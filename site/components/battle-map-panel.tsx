"use client";

import { Map as MapIcon } from "lucide-react";

import { TableBoard, type PlacedArea } from "@/components/table-board";
import type { Point, SpellArea } from "@/lib/spell-area";
import type { BattleMap, MapToken } from "@/lib/map-store";

/**
 * Карта внутри боевого экрана.
 *
 * И у игрока, и у мастера это одно и то же поле — то самое, что мастер рисует
 * в разделе «Карты». Двигать фишки отсюда пока нельзя: сперва нужно, чтобы обе
 * стороны вообще увидели поле боя рядом с очередью хода. Пустое состояние
 * говорит, откуда карта берётся, а не показывает пустоту.
 */
/** Область из выжимки стола — в фигуру, которую рисует поле. */
export function placedFromTable(
  area:
    | { shape: string; feet: number; origin: Point; towards: Point }
    | undefined
    | null,
): PlacedArea | null {
  if (!area) return null;
  return {
    area: { shape: area.shape as SpellArea["shape"], feet: area.feet },
    origin: area.origin,
    towards: area.towards,
  };
}

export function BattleMapPanel({
  map,
  highlightId = null,
  activeName = null,
  conditions,
  ruler = false,
  pings,
  onPick,
  empty,
  onMove,
  canMove,
  onSelect,
  selectedId = null,
  area = null,
  placedArea = null,
  onAreaChange,
}: {
  map: BattleMap | null;
  /** Фишка, которую нужно подсветить — обычно своя. */
  highlightId?: string | null;
  /** Имя того, чей сейчас ход: его фишка получает кольцо. */
  activeName?: string | null;
  /** Состояния по именам участников — значками на фишках. */
  conditions?: Record<string, string[]>;
  /** Линейка по Shift: «дострелю ли я» без вопроса вслух. */
  ruler?: boolean;
  /** Метки «сюда» от игроков. */
  pings?: { x: number; y: number; by?: string; at: string }[];
  /** Задан — щелчок по полю отдаёт клетку: так игрок ставит метку. */
  onPick?: (cell: { x: number; y: number }) => void;
  /** Что написать, когда карты нет: у игрока и мастера причины разные. */
  empty: string;
  /** Задан — фишки двигаются прямо отсюда, без ухода в раздел «Карты». */
  onMove?: (tokenId: string, x: number, y: number) => void;
  canMove?: (token: MapToken) => boolean;
  onSelect?: (tokenId: string) => void;
  selectedId?: string | null;
  area?: SpellArea | null;
  placedArea?: PlacedArea | null;
  onAreaChange?: (placed: PlacedArea | null) => void;
}) {
  if (!map) {
    return (
      <div className="flex min-h-[14rem] flex-col items-center justify-center gap-2 p-8 text-center">
        <MapIcon className="h-8 w-8 text-muted-foreground/60" />
        <p className="max-w-sm t-body text-muted-foreground">{empty}</p>
      </div>
    );
  }

  return (
    // Карта — главное на экране, поэтому ей отдана вся высота, какая есть:
    // раньше потолок в 60% высоты оставлял под ней пустую полосу.
    <div className="max-h-[calc(100dvh-11rem)] overflow-auto">
      <TableBoard
        map={map}
        highlightId={highlightId}
        activeName={activeName}
        conditions={conditions}
        ruler={ruler}
        pings={pings}
        onPick={onPick}
        onMove={onMove}
        canMove={canMove}
        onSelect={onSelect}
        selectedId={selectedId}
        area={area}
        placedArea={placedArea}
        onAreaChange={onAreaChange}
      />
    </div>
  );
}
