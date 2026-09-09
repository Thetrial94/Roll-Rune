"use client";

/**
 * Стол глазами игрока: карта и ход боя, приходящие от мастера.
 *
 * Раньше это умел только экран «Стол», и только карту. Бой у игрока при этом
 * шёл свой: он вёл собственную очередь, мастер свою, и за столом их сверяли
 * голосом. Теперь очередь одна — мастерская, — а точные хиты противников
 * по-прежнему остаются у мастера: в выжимке у них ступень, а не числа.
 *
 * Опрос идёт условным запросом раз в три секунды: если у мастера ничего не
 * менялось, приходит короткий ответ и поле не перерисовывается. Живого канала
 * здесь намеренно нет — решение владельца.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import {
  fetchTable,
  guestServerSnapshot,
  guestSnapshot,
  subscribeGuest,
} from "@/lib/table-client";
import type { TableSnapshot } from "@/lib/table-share";

export const TABLE_POLL_MS = 3000;

export function useTableSnapshot(): {
  snapshot: TableSnapshot | null;
  /** Подключён ли этот игрок к столу мастера. */
  joined: boolean;
} {
  const [snapshot, setSnapshot] = useState<TableSnapshot | null>(null);
  /*
   * Место игрока за столом читается как внешнее хранилище, а не заводится
   * состоянием, которое потом выставляет действие. Так оно, во-первых, не
   * вызывает лишнюю перерисовку сразу после первой, а во-вторых — само
   * догоняет: игрок вводит код на этой же странице, и опрос начинается тут же,
   * без перезагрузки экрана.
   */
  const guest = useSyncExternalStore(
    subscribeGuest,
    guestSnapshot,
    guestServerSnapshot,
  );
  const seen = useRef(0);

  const pull = useCallback(async (url: string, code: string) => {
    const result = await fetchTable(url, code, seen.current);
    if (!result.ok) return;
    if (
      !result.data.unchanged &&
      result.data.snapshot &&
      result.data.version !== seen.current
    ) {
      seen.current = result.data.version;
      setSnapshot(result.data.snapshot);
    }
  }, []);

  const url = guest?.url ?? null;
  const code = guest?.code ?? null;

  useEffect(() => {
    if (!url || !code) return;
    let alive = true;
    void pull(url, code);
    const timer = setInterval(() => {
      if (alive) void pull(url, code);
    }, TABLE_POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [pull, url, code]);

  return { snapshot, joined: !!guest };
}
