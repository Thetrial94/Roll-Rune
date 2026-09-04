"use client";

import { Map as MapIcon } from "lucide-react";

import { TableBoard } from "@/components/table-board";
import type { BattleMap, MapToken } from "@/lib/map-store";

/**
 * Карта внутри боевого экрана.
 *
 * И у игрока, и у мастера это одно и то же поле — то самое, что мастер рисует
 * в разделе «Карты». Двигать фишки отсюда пока нельзя: сперва нужно, чтобы обе
 * стороны вообще увидели поле боя рядом с очередью хода. Пустое состояние
 * говорит, откуда карта берётся, а не показывает пустоту.
 */
export function BattleMapPanel({
  map,
  highlightId = null,
  empty,
  onMove,
  canMove,
  onSelect,
  selectedId = null,
}: {
  map: BattleMap | null;
  /** Фишка, которую нужно подсветить — обычно тот, чей сейчас ход. */
  highlightId?: string | null;
  /** Что написать, когда карты нет: у игрока и мастера причины разные. */
  empty: string;
  /** Задан — фишки двигаются прямо отсюда, без ухода в раздел «Карты». */
  onMove?: (tokenId: string, x: number, y: number) => void;
  canMove?: (token: MapToken) => boolean;
  onSelect?: (tokenId: string) => void;
  selectedId?: string | null;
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
        onMove={onMove}
        canMove={canMove}
        onSelect={onSelect}
        selectedId={selectedId}
      />
    </div>
  );
}
