"use client";

/**
 * «Показать игрокам»: стол мастера.
 *
 * Мастер играет за своим компьютером, игроки — за своими. Раньше карту можно
 * было только выгрузить картинкой и переслать; теперь она уезжает на сервер
 * под коротким кодом, а игроки открывают её у себя и видят, как двигаются
 * фишки.
 *
 * Обновления идут сами: как только карта поменялась, панель ждёт паузу и
 * отправляет свежую выжимку. Пауза нужна, чтобы шаг фишки не превращался в
 * поток запросов — за секунду мастер успевает передвинуть полдюжины.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Radio, RadioTower, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PUBLISH_GAP_MS,
  closeTable,
  hostServerSnapshot,
  hostSnapshot,
  publishDelay,
  publishTable,
  saveHost,
  subscribeHost,
} from "@/lib/table-client";
import {
  newTableCode,
  type TableArea,
  type TableBattle,
} from "@/lib/table-share";
import type { BattleMap } from "@/lib/map-store";

export function GmTablePanel({
  map,
  title,
  battle,
  area,
}: {
  map: BattleMap;
  title?: string;
  /** Ход боя: очередь и раунд едут игрокам вместе с картой. */
  battle?: TableBattle;
  /** Область заклинания, поставленная мастером. */
  area?: TableArea;
}) {
  // Стол живёт в хранилище устройства, а не в состоянии экрана: мастер закрыл
  // приложение, открыл заново — код тот же, и игрокам ничего переподключать.
  const host = useSyncExternalStore(subscribeHost, hostSnapshot, hostServerSnapshot);
  const code = host?.code ?? null;

  const [at, setAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastAt = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const send = useCallback(
    async (target: string) => {
      lastAt.current = Date.now();
      const result = await publishTable(target, map, title, battle, area);
      if (result.ok) {
        setAt(result.data.at);
        setError(null);
      } else {
        setError(result.error);
      }
      return result.ok;
    },
    [map, title, battle, area],
  );

  // Карта поменялась — выкладываем заново, выдержав паузу. Зависимость от кода,
  // а не от всей записи стола: иначе каждая отправка заводила бы следующую.
  useEffect(() => {
    if (!code) return;
    if (timer.current) clearTimeout(timer.current);
    const wait = publishDelay(lastAt.current, Date.now(), PUBLISH_GAP_MS);
    timer.current = setTimeout(() => void send(code), wait);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [map, battle, area, code, send]);

  const open = useCallback(
    async (target: string) => {
      setBusy(true);
      const ok = await send(target);
      setBusy(false);
      if (ok) saveHost({ code: target, mapId: map.id, at: new Date().toISOString() });
    },
    [map.id, send],
  );

  const close = useCallback(async () => {
    if (!code) return;
    setBusy(true);
    await closeTable(code);
    setBusy(false);
    saveHost(null);
    setAt(null);
    setError(null);
  }, [code]);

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
            onClick={() => void open(newTableCode())}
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
              onClick={() => void send(code)}
            >
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Обновить
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              aria-label="Закрыть стол"
              onClick={() => void close()}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="mt-1 t-caption text-muted-foreground" data-testid="table-status">
            {error ? (
              <span className="text-destructive">{error}</span>
            ) : (at ?? host?.at) ? (
              <>
                <Radio className="mr-1 inline h-3 w-3" />
                Игроки видят карту, обновлено в{" "}
                {new Date((at ?? host?.at)!).toLocaleTimeString("ru-RU")}. Правки уезжают сами.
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
