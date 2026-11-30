"use client";

/**
 * Стол игрока: карта, которую показывает мастер.
 *
 * Игрок вводит код один раз — дальше приложение само спрашивает сервер о новой
 * версии. Вход не нужен: код и есть пропуск, а лезть в учётную запись мастера
 * ради картинки незачем.
 *
 * Экран рассчитан на компьютер. На телефоне карта не нужна: там лист персонажа
 * и свой ход в бою, поэтому вместо поля показывается объяснение.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  LogOut,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TableBoard } from "@/components/table-board";
import { placedFromTable } from "@/components/battle-map-panel";
import { activeName, conditionsByName } from "@/lib/token-marks";
import { isTableAvailable } from "@/lib/app-mode";
import { useActiveCharacter } from "@/components/character-provider";
import {
  POLL_MS,
  fetchTable,
  guestDefaultUrl,
  loadGuest,
  saveGuest,
  sendTableMove,
} from "@/lib/table-client";
import { PING_LIFE_MS } from "@/components/use-table-broadcast";
import {
  isTableCode,
  normalizeTableCode,
  type TableSnapshot,
} from "@/lib/table-share";
import type { MapToken } from "@/lib/map-store";

export default function TablePage() {
  const { activeCharacter } = useActiveCharacter();
  const [ready, setReady] = useState(false);
  const [big, setBig] = useState(true);
  const [code, setCode] = useState("");
  const [url, setUrl] = useState("");
  const [joined, setJoined] = useState<{ url: string; code: string } | null>(
    null,
  );
  const [snapshot, setSnapshot] = useState<TableSnapshot | null>(null);
  const seen = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Своя фишка, которую игрок только что подвинул. Пока мастер не прислал
  // новую карту, показываем её там, куда её поставили: опрос идёт раз в три
  // секунды, а фишка должна ехать за пальцем сразу.
  const [moved, setMoved] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  // Метка «сюда»: игрок включает режим, тычет в клетку — и мастер видит
  // вспышку с его именем. Свою метку показываем тут же: иначе непонятно,
  // сработало ли, а обратно к игроку она не приходит.
  const [pinging, setPinging] = useState(false);
  const [myPings, setMyPings] = useState<
    { x: number; y: number; by?: string; at: string }[]
  >([]);

  useEffect(() => {
    // Availability and saved guest settings exist only in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBig(isTableAvailable());
    const guest = loadGuest();
    setUrl(guest?.url ?? guestDefaultUrl());
    setCode(guest?.code ?? "");
    setJoined(guest ? { url: guest.url, code: guest.code } : null);
    setReady(true);
  }, []);

  const pull = useCallback(
    async (target: { url: string; code: string }, quiet: boolean) => {
      if (!quiet) setBusy(true);
      // Говорим серверу, какую версию уже видели: если она текущая, карта не
      // приедет вовсе — вернётся короткий ответ. Раньше при каждом опросе
      // скачивалась вся карта, даже когда мастер ничего не трогал.
      const result = await fetchTable(target.url, target.code, seen.current);
      if (!quiet) setBusy(false);
      if (result.ok) {
        // Та же версия — карта не менялась. Перерисовывать поле незачем:
        // холст на большой карте рисуется не мгновенно, а опрос идёт каждые
        // три секунды.
        if (
          !result.data.unchanged &&
          result.data.snapshot &&
          result.data.version !== seen.current
        ) {
          seen.current = result.data.version;
          setSnapshot(result.data.snapshot);
          const incoming = result.data.snapshot;
          setMoved((pending) => {
            if (!pending) return null;
            const token = incoming.map.tokens.find((t) => t.id === pending.id);
            return !token || (token.x === pending.x && token.y === pending.y) ? null : pending;
          });
        }
        setError(null);
      } else if (!quiet || !snapshot) {
        setError(result.error);
      }
    },
    [snapshot],
  );

  // Опрос сервера: мастер двигает фишки у себя, у игроков карта догоняет.
  useEffect(() => {
    if (!joined || !big) return;
    let alive = true;
    const tick = async () => {
      if (!alive) return;
      await pull(joined, true);
      if (!alive) return;
      timer.current = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      alive = false;
      if (timer.current) clearTimeout(timer.current);
    };
    // pull меняется вместе со снимком, а перезапускать опрос из-за этого не надо.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined, big]);

  const join = useCallback(async () => {
    const clean = normalizeTableCode(code);
    if (!isTableCode(clean)) {
      setError("Код стола — шесть букв и цифр");
      return;
    }
    const target = { url: url.trim() || guestDefaultUrl(), code: clean };
    setBusy(true);
    const result = await fetchTable(target.url, target.code);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    saveGuest(target);
    setJoined(target);
    seen.current = result.data.version;
    setSnapshot(result.data.snapshot);
    setMoved(null);
    setError(null);
  }, [code, url]);

  /*
   * Своя фишка. Мастер не знает, кто сидит за каким компьютером, поэтому
   * связь одна — по имени: фишка игрока с именем активного персонажа. Так же
   * ищется «я» в очереди боя, и второго правила заводить не надо.
   */
  const playerName = activeCharacter?.name;
  const mine = useCallback(
    (token: MapToken) =>
      token.kind === "player" &&
      !!playerName &&
      token.name.trim().toLowerCase() ===
        playerName.trim().toLowerCase(),
    [playerName],
  );

  const move = useCallback(
    async (tokenId: string, x: number, y: number) => {
      if (!joined) return;
      setMoved({ id: tokenId, x, y });
      const result = await sendTableMove(
        joined.url,
        joined.code,
        tokenId,
        x,
        y,
        activeCharacter?.name,
      );
      if (!result.ok) {
        setMoved(null);
        setError(result.error);
      } else {
        setError(null);
      }
    },
    [joined, activeCharacter?.name],
  );

  /*
   * Пока мастер не подхватил шаг, фишка стоит там, куда её поставил игрок:
   * карта приезжает раз в три секунды, и без этого фишка прыгала бы назад и
   * обратно. Как только в присланной карте фишка оказывается на месте, своя
   * поправка снимается.
   */
  const shown = useMemo(() => {
    if (!snapshot) return null;
    if (!moved) return snapshot.map;
    const token = snapshot.map.tokens.find((t) => t.id === moved.id);
    if (!token || (token.x === moved.x && token.y === moved.y))
      return snapshot.map;
    return {
      ...snapshot.map,
      tokens: snapshot.map.tokens.map((t) =>
        t.id === moved.id ? { ...t, x: moved.x, y: moved.y } : t,
      ),
    };
  }, [snapshot, moved]);

  const ping = useCallback(
    async (cell: { x: number; y: number }) => {
      if (!joined) return;
      setPinging(false);
      const at = new Date().toISOString();
      setMyPings((prev) => [
        ...prev,
        { ...cell, by: activeCharacter?.name, at },
      ]);
      const result = await sendTableMove(
        joined.url,
        joined.code,
        "ping",
        cell.x,
        cell.y,
        activeCharacter?.name,
        "ping",
      );
      if (!result.ok) setError(result.error);
    },
    [joined, activeCharacter?.name],
  );

  // Своя метка гаснет по тому же сроку, что и у мастера.
  useEffect(() => {
    if (!myPings.length) return;
    const timer = setTimeout(() => {
      const cutoff = Date.now() - PING_LIFE_MS;
      setMyPings((prev) => prev.filter((p) => Date.parse(p.at) > cutoff));
    }, 1000);
    return () => clearTimeout(timer);
  }, [myPings]);

  const leave = useCallback(() => {
    saveGuest(null);
    setJoined(null);
    setSnapshot(null);
    setMoved(null);
    seen.current = 0;
  }, []);

  if (!ready) return null;

  if (!big) {
    return (
      <div className="min-h-screen px-4 pt-2">
        <h1 className="t-screen-title mb-3">Стол</h1>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Карта — для большого экрана
            </CardTitle>
            <CardDescription>
              Поле боя тридцать на двадцать клеток в телефоне не читается.
              Откройте стол на компьютере, а здесь ведите лист персонажа и свой
              ход в бою.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              render={<Link href="/combat" />}
              nativeButton={false}
              variant="outline"
              className="w-full"
            >
              Мой ход в бою
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 pb-8 pt-2">
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        {joined && (
          <>
            <span
              className="rounded-full bg-muted px-3 py-1 font-mono t-body"
              data-testid="table-code"
            >
              {joined.code}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Уменьшить"
              onClick={() => setZoom((z) => Math.max(0.4, z - 0.15))}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Увеличить"
              onClick={() => setZoom((z) => Math.min(2, z + 0.15))}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant={pinging ? "default" : "ghost"}
              size="icon"
              aria-label="Поставить метку"
              title="Показать мастеру клетку"
              onClick={() => setPinging((v) => !v)}
            >
              <MapPin className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Обновить"
              disabled={busy}
              onClick={() => void pull(joined, false)}
            >
              <RefreshCw
                className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"}
              />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Отключиться"
              onClick={leave}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {!joined ? (
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <CardTitle className="text-base">Подключиться к столу</CardTitle>
            <CardDescription>
              Мастер откроет стол у себя и продиктует код из шести знаков.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="table-code-input">Код стола</Label>
              <Input
                id="table-code-input"
                value={code}
                autoComplete="off"
                placeholder="например, K7QX2M"
                className="font-mono text-lg tracking-widest"
                onChange={(e) => setCode(normalizeTableCode(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void join();
                }}
              />
            </div>
            <details className="t-body text-muted-foreground">
              <summary className="tap-mini flex cursor-pointer items-center">
                Другой сервер
              </summary>
              <Input
                aria-label="Адрес сервера стола"
                value={url}
                className="mt-2"
                onChange={(e) => setUrl(e.target.value)}
              />
            </details>
            {error && <p className="t-body text-destructive">{error}</p>}
            <Button
              className="w-full"
              disabled={busy}
              onClick={() => void join()}
            >
              <MapIcon className="mr-2 h-4 w-4" />
              {busy ? "Подключаюсь…" : "Смотреть карту"}
            </Button>
            {/* Что будет после подключения. Раньше здесь была форма посреди
                пустого экрана: игрок, открывший «Стол» до игры, не узнавал ни
                что это, ни зачем ему код. */}
            <ul className="space-y-1.5 border-t border-border pt-3 t-caption text-muted-foreground">
              <li>Карта мастера: поле, стены и фишки — как он их расставил.</li>
              <li>Очередь хода и раунд: видно, когда ходить вам.</li>
              <li>Свою фишку можно двигать — мастер увидит шаг у себя.</li>
              <li>Метка и линейка: показать клетку и померить расстояние.</li>
            </ul>
          </CardContent>
        </Card>
      ) : snapshot ? (
        <div>
          <div className="mb-2 flex items-baseline gap-3 t-body text-muted-foreground">
            <span className="font-semibold text-foreground">
              {snapshot.title ? `${snapshot.title} · ` : ""}
              {snapshot.map.name}
            </span>
            <span>
              обновлено {new Date(snapshot.at).toLocaleTimeString("ru-RU")}
            </span>
            {snapshot.map.tokens.some(mine) && (
              <span data-testid="table-move-hint">
                свою фишку можно двигать
              </span>
            )}
            <span data-testid="table-ruler-hint">
              Shift с перетаскиванием — линейка
            </span>
            {pinging && (
              <span className="text-foreground" data-testid="table-ping-hint">
                ткните в клетку — мастер увидит метку
              </span>
            )}
            {error && <span className="text-destructive">{error}</span>}
          </div>
          <TableBoard
            map={shown ?? snapshot.map}
            zoom={zoom}
            placedArea={placedFromTable(snapshot.area)}
            canMove={mine}
            onMove={(id, x, y) => void move(id, x, y)}
            activeName={activeName(snapshot.battle)}
            conditions={conditionsByName(snapshot.battle?.order ?? [])}
            ruler
            pings={myPings}
            onPick={pinging ? (cell) => void ping(cell) : undefined}
          />
        </div>
      ) : (
        <p className="t-body text-muted-foreground">
          {error ?? "Загружаю карту…"}
        </p>
      )}
    </div>
  );
}
