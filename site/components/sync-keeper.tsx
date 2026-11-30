"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { loadLink, linkExpired } from "@/lib/server-link";
import { planSync, nextCheckMs, settleSync, type AutoSyncState } from "@/lib/sync-auto";
import { DIRTY_EVENT, syncOnce } from "@/lib/sync-client";

/**
 * Обмен с сервером без кнопки.
 *
 * Живёт в корне приложения и ничего не рисует. Всё, что решает, когда
 * обмениваться, лежит в lib/sync-auto.ts и проверено тестами; здесь только
 * таймеры, события браузера и сам вызов обмена.
 *
 * Ошибки сети намеренно проглатываются: обмен — вспомогательное дело,
 * приложение работает и без сервера, и валить его сообщением об оборванной
 * сети посреди боя нельзя. Исключение одно: просроченный вход. Он сам не
 * починится, а молчание значит «данные не уезжают, и никто не знает». Об этом
 * говорим один раз за запуск и перестаём стучаться, пока не войдут заново.
 */
export function SyncKeeper() {
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => { routerRef.current = router; }, [router]);

  const state = useRef<AutoSyncState>({
    lastAt: 0,
    dirtyAt: null,
    busy: false,
    linked: false,
  });
  // Токен, на который сервер уже ответил отказом: с ним больше не стучимся.
  const deadToken = useRef<string | null>(null);
  const warned = useRef(false);
  const dirtyRevision = useRef(0);

  useEffect(() => {
    state.current.lastAt = Date.now();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const notifyExpired = () => {
      if (warned.current) return;
      warned.current = true;
      toast.error("Синхронизация остановлена: сессия истекла", {
        description: "Данные на устройстве целы. Войдите заново, и обмен продолжится.",
        duration: 15_000,
        action: {
          label: "Войти",
          onClick: () => routerRef.current.push("/settings/server"),
        },
      });
    };

    const run = async (leaving = false) => {
      const link = loadLink();
      state.current.linked =
        link !== null && !linkExpired(link) && link.token !== deadToken.current;
      if (link && !state.current.linked) notifyExpired();
      const plan = planSync(state.current, Date.now(), { leaving });
      if (!plan.run) return;

      state.current.busy = true;
      const startedRevision = dirtyRevision.current;
      let failed = true;
      let pendingOnly = false;
      try {
        const outcomes = await syncOnce();
        failed = outcomes.some((o) => Boolean(o.error));
        pendingOnly = failed && outcomes.every((o) => !o.error || Boolean(o.conflictId));
        if (outcomes.some((o) => o.authExpired)) {
          // A response from the previous login must not disable a new session.
          if (loadLink()?.token === link?.token) {
            deadToken.current = link?.token ?? null;
            notifyExpired();
          }
        } else {
          warned.current = false;
        }
      } catch {
        // Нет связи — попробуем в следующий раз, ничего не ломая.
      } finally {
        state.current = settleSync(state.current, startedRevision, dirtyRevision.current, failed, Date.now(), pendingOnly);
      }
    };

    const schedule = () => {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      // Не реже раза в десять секунд: этого хватает, чтобы вовремя заметить
      // и отлежавшиеся правки, и наступивший плановый срок.
      const wait = Math.min(10_000, Math.max(1000, nextCheckMs(state.current, Date.now())));
      timer = setTimeout(async () => {
        await run();
        schedule();
      }, wait);
    };

    const onDirty = () => {
      dirtyRevision.current++;
      state.current.dirtyAt = Date.now();
      state.current.retryAt = undefined;
    };

    const onHidden = () => {
      if (document.visibilityState === "hidden") void run(true);
    };
    const onPageHide = () => { void run(true); };

    window.addEventListener(DIRTY_EVENT, onDirty);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onPageHide);

    // При запуске сначала забираем чужое: на другом устройстве могло
    // измениться что угодно, пока это было выключено.
    const first = setTimeout(() => {
      state.current.lastAt = 0;
      void run();
    }, 2000);

    schedule();

    return () => {
      stopped = true;
      clearTimeout(first);
      if (timer) clearTimeout(timer);
      window.removeEventListener(DIRTY_EVENT, onDirty);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
}
