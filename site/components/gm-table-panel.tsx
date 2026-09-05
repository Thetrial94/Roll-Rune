"use client";

/**
 * «Показать игрокам»: панель стола на экране карт.
 *
 * Здесь только видимая часть — код, кнопки и подпись о состоянии. Сама работа
 * (выкладка с паузой, опрос шагов игроков, память о применённом) живёт в
 * `useTableBroadcast` и не привязана к экрану: боевой экран подключает тот же
 * слой без панели, и стол не замирает, пока мастер ведёт бой.
 */

import { Radio, RadioTower, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTableBroadcast } from "@/components/use-table-broadcast";
import { newTableCode, type TableArea, type TableBattle } from "@/lib/table-share";
import type { TableMove } from "@/lib/table-moves";
import type { BattleMap } from "@/lib/map-store";

export function GmTablePanel({
  map,
  title,
  battle,
  area,
  onPlayerMove,
}: {
  map: BattleMap;
  title?: string;
  /** Ход боя: очередь и раунд едут игрокам вместе с картой. */
  battle?: TableBattle;
  /** Область заклинания, поставленная мастером. */
  area?: TableArea;
  /**
   * Игрок подвинул свою фишку у себя. Без этого стол односторонний: мастер
   * выкладывает, игроки смотрят, и «подвинь меня на две клетки» звучит вслух
   * каждый раунд.
   */
  onPlayerMove?: (move: TableMove) => void;
}) {
  const table = useTableBroadcast({ map, title, battle, area, onPlayerMove });
  const { code, at, error, busy, walked, pings } = table;
  const lastPing = pings[pings.length - 1];

  return (
    <section className="rounded-xl border p-3" data-testid="table-panel">
      <div className="mb-2 t-body font-semibold">Показать игрокам</div>

      {!code ? (
        <>
          <Button
            size="sm"
            className="w-full"
            disabled={busy}
            aria-label="Открыть стол для игроков"
            onClick={() => void table.open(newTableCode())}
          >
            <RadioTower className="mr-1.5 h-4 w-4" />
            {busy ? "Открываю…" : "Открыть стол"}
          </Button>
          <p className="mt-1 t-caption text-muted-foreground" data-testid="table-status">
            {error ? (
              <span className="text-destructive">{error}</span>
            ) : (
              <>
                Игроки за своими компьютерами откроют «Стол» и введут код. Фишки
                под туманом и хиты противников к ним не уедут.
              </>
            )}
          </p>
        </>
      ) : (
        <>
          <div
            className="mb-2 rounded-lg bg-muted px-3 py-2 text-center font-mono text-2xl tracking-[0.3em]"
            data-testid="table-code"
          >
            {code}
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              disabled={busy}
              aria-label="Обновить у игроков"
              onClick={() => void table.refresh()}
            >
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Обновить
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              aria-label="Закрыть стол"
              onClick={() => void table.close()}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="mt-1 t-caption text-muted-foreground" data-testid="table-status">
            {error ? (
              <span className="text-destructive">{error}</span>
            ) : at ? (
              <>
                <Radio className="mr-1 inline h-3 w-3" />
                Игроки видят карту, обновлено в{" "}
                {new Date(at).toLocaleTimeString("ru-RU")}. Правки уезжают сами, и
                во время боя тоже.
                {onPlayerMove ? (
                  <>
                    {" "}
                    Свою фишку игрок двигает сам
                    {walked ? `, последним ходил ${walked}` : ""}.
                  </>
                ) : null}
                {lastPing ? (
                  <>
                    {" "}
                    <span className="text-foreground" data-testid="table-ping-note">
                      {lastPing.by ?? "Игрок"} показывает на клетку{" "}
                      {Math.floor(lastPing.x) + 1}:{Math.floor(lastPing.y) + 1}.
                    </span>
                  </>
                ) : null}
              </>
            ) : (
              "Выкладываю карту…"
            )}
          </p>
        </>
      )}
    </section>
  );
}
