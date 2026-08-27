"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  GM_KEY,
  emptyGmState,
  loadGmState,
  saveGmState,
  type GmState,
} from "@/lib/gm-store";

interface GmContextValue {
  state: GmState;
  /** Меняет состояние и сразу сохраняет его на диск. */
  update: (fn: (prev: GmState) => GmState) => void;
  ready: boolean;
}

const GmContext = createContext<GmContextValue>({
  state: emptyGmState(),
  update: () => {},
  ready: false,
});

export function GmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GmState>(emptyGmState);
  const [ready, setReady] = useState(false);

  // Читаем сохранённое и подписываемся на изменения: если открыть второе окно
  // программы, оба увидят одни и те же кампании.
  useEffect(() => {
    const read = () => {
      setState(loadGmState());
      setReady(true);
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === GM_KEY) read();
    };

    read();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (prev: GmState) => GmState) => {
    setState((prev) => {
      const next = fn(prev);
      saveGmState(next);
      return next;
    });
  }, []);

  const value = useMemo<GmContextValue>(
    () => ({ state, update, ready }),
    [state, update, ready]
  );

  return <GmContext.Provider value={value}>{children}</GmContext.Provider>;
}

export function useGm(): GmContextValue {
  return useContext(GmContext);
}
