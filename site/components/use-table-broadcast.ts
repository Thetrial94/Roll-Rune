"use client";

/**
 * Стол мастера, отвязанный от экрана.
 *
 * Раньше выкладкой заведовала панель «Показать игрокам», и жила она только на
 * экране карт. Стоило мастеру уйти вести бой — стол замирал: игроки видели
 * последнюю карту, а шаги, которые они делали своими фишками, копились на
 * сервере до его возвращения. Причём именно во время боя стол и нужен.
 *
 * Это уже пятый случай одной и той же болезни: карта у мастера оказалась на
 * двух экранах, а знала о столе только одна. Поэтому вся работа — пауза между
 * отправками, опрос шагов, память о применённом — переехала сюда, а панель
 * осталась тем, чем и должна быть: кнопками и кодом на экране. Боевой экран
 * подключает тот же слой без всякой панели.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  POLL_MS,
  PUBLISH_GAP_MS,
  closeTable,
  fetchTableMoves,
  hostServerSnapshot,
  hostSnapshot,
  publishDelay,
  publishTable,
  saveHost,
  subscribeHost,
} from "@/lib/table-client";
import { markApplied, pendingMoves, type TableMove } from "@/lib/table-moves";
import { loadLink } from "@/lib/server-link";
import type { TableArea, TableBattle } from "@/lib/table-share";
import type { BattleMap } from "@/lib/map-store";

/*
 * Что мастер уже применил, по столам. Держится в модуле, а не в состоянии
 * экрана: мастер уходит в бой и возвращается к карте по десять раз за вечер, а
 * шаг, сделанный игроком в это время, должен примениться, когда мастер
 * вернётся, — но ровно один раз.
 */
const APPLIED = new Map<string, Record<string, string>>();

/** Сколько метка «сюда» держится на карте у мастера. */
export const PING_LIFE_MS = 8000;

function appliedMoves(code: string): Record<string, string> {
  return APPLIED.get(code) ?? {};
}

function rememberApplied(code: string, moves: TableMove[]): void {
  APPLIED.set(code, markApplied(appliedMoves(code), moves));
}

export interface TableBroadcast {
  /** Код открытого стола или null, если стол закрыт. */
  code: string | null;
  /** Когда карта уехала игрокам в последний раз. */
  at: string | null;
  /** Что пошло не так — человеческими словами. */
  error: string | null;
  busy: boolean;
  /** Имя игрока, который ходил последним. */
  walked: string | null;
  /** Свежие метки «сюда» от игроков: гаснут сами. */
  pings: { x: number; y: number; by?: string; at: string }[];
  open: (code: string) => Promise<void>;
  close: () => Promise<void>;
  /** Выложить прямо сейчас, не дожидаясь паузы. */
  refresh: () => Promise<void>;
}

export function useTableBroadcast({
  map,
  title,
  battle,
  area,
  onPlayerMove,
}: {
  map: BattleMap | null;
  title?: string;
  battle?: TableBattle;
  area?: TableArea;
  /**
   * Игрок подвинул свою фишку. Экран, который это умеет применить, передаёт
   * обработчик; остальные — нет, и тогда шаги просто не забираются.
   */
  onPlayerMove?: (move: TableMove) => void;
}): TableBroadcast {
  // Стол живёт в хранилище устройства, а не в состоянии экрана: мастер закрыл
  // приложение, открыл заново — код тот же, и игрокам ничего переподключать.
  const host = useSyncExternalStore(subscribeHost, hostSnapshot, hostServerSnapshot);
  const code = host?.code ?? null;

  const [at, setAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [walked, setWalked] = useState<string | null>(null);
  // Метки живут недолго и сами гаснут: это указание пальцем, а не пометка на
  // карте. Держим их в состоянии экрана, на диск им незачем.
  const [pings, setPings] = useState<TableBroadcast["pings"]>([]);
  const lastAt = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const send = useCallback(
    async (target: string) => {
      if (!map) return false;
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
    if (!code || !map) return;
    if (timer.current) clearTimeout(timer.current);
    const wait = publishDelay(lastAt.current, Date.now(), PUBLISH_GAP_MS);
    timer.current = setTimeout(() => void send(code), wait);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [map, battle, area, code, send]);

  // Шаги игроков. Условный запрос: пока никто не ходил, ответ короткий.
  useEffect(() => {
    if (!code || !onPlayerMove) return;
    const url = loadLink()?.url;
    if (!url) return;

    let alive = true;
    let seen = 0;

    const tick = async () => {
      const result = await fetchTableMoves(url, code, seen);
      if (!alive || !result.ok || result.data.unchanged) return;
      seen = result.data.version;

      const fresh = pendingMoves(result.data.moves, appliedMoves(code));
      rememberApplied(code, result.data.moves);
      for (const move of fresh) {
        if (move.kind === "ping") {
          setPings((prev) => [...prev, { x: move.x, y: move.y, by: move.by, at: move.at }]);
          continue;
        }
        onPlayerMove(move);
      }
      const stepped = fresh.filter((m) => m.kind !== "ping");
      const last = stepped[stepped.length - 1];
      if (last?.by) setWalked(last.by);
    };

    void tick();
    const poll = setInterval(() => void tick(), POLL_MS);
    return () => {
      alive = false;
      clearInterval(poll);
    };
  }, [code, onPlayerMove]);

  // Метка гаснет через несколько секунд — столько, чтобы мастер успел
  // посмотреть, но не столько, чтобы она осталась висеть на весь бой.
  useEffect(() => {
    if (!pings.length) return;
    const timer = setTimeout(() => {
      const cutoff = Date.now() - PING_LIFE_MS;
      setPings((prev) => prev.filter((p) => Date.parse(p.at) > cutoff));
    }, 1000);
    return () => clearTimeout(timer);
  }, [pings]);

  const open = useCallback(
    async (target: string) => {
      if (!map) return;
      setBusy(true);
      const ok = await send(target);
      setBusy(false);
      if (ok) saveHost({ code: target, mapId: map.id, at: new Date().toISOString() });
    },
    [map, send],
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

  const refresh = useCallback(async () => {
    if (code) await send(code);
  }, [code, send]);

  return { code, at: at ?? host?.at ?? null, error, busy, walked, pings, open, close, refresh };
}
