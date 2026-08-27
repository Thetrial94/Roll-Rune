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
  MODE_EVENT,
  effectiveMode,
  isGmModeAvailable,
  readMode,
  writeMode,
  type AppMode,
} from "@/lib/app-mode";

interface ModeContextValue {
  /** Режим с учётом платформы: на телефоне всегда «игрок». */
  mode: AppMode;
  /** Доступен ли режим мастера на этом устройстве. */
  gmAvailable: boolean;
  /** Выбирал ли пользователь режим хоть раз. */
  chosen: boolean;
  /** Готов ли контекст (на сервере и до гидрации — нет). */
  ready: boolean;
  setMode: (mode: AppMode) => void;
}

const ModeContext = createContext<ModeContextValue>({
  mode: "player",
  gmAvailable: false,
  chosen: true,
  ready: false,
  setMode: () => {},
});

export function ModeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<AppMode | null>(null);
  const [ready, setReady] = useState(false);
  const [gmAvailable, setGmAvailable] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(readMode());
     
    setGmAvailable(isGmModeAvailable());
     
    setReady(true);

    const onChange = () => setStored(readMode());
    window.addEventListener(MODE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(MODE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const setMode = useCallback((next: AppMode) => {
    writeMode(next);
    setStored(next);
  }, []);

  const value = useMemo<ModeContextValue>(
    () => ({
      mode: effectiveMode(stored),
      gmAvailable,
      chosen: stored !== null,
      ready,
      setMode,
    }),
    [stored, gmAvailable, ready, setMode]
  );

  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useAppMode(): ModeContextValue {
  return useContext(ModeContext);
}
