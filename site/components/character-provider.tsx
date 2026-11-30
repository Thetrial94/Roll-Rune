"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  type ReactNode,
} from "react";

import type { Pf2eSkill } from "@/lib/models";

export interface ActiveCharacter {
  id: string;
  name: string;
  heritage: string;
  characterClass: string;
  level: number;
  skills?: Pf2eSkill[];
  /** Нужен кружку с лицом: портрет подбирается в том числе по полу. */
  gender?: "male" | "female";
  /** Наследие поверх народа — тоже участвует в подборе лица. */
  versatileHeritage?: string;
  /**
   * Классовый выбор: муза, инстинкт, ремесло и прочее.
   *
   * Нужен требованиям черт: справочник развития работает по краткой записи
   * активного персонажа, а не по полному листу, и без этого поля барду с
   * музой-загадкой молча предлагались черты маэстро.
   */
  classChoices?: Record<string, string>;
}

export interface CharacterContextValue {
  activeCharacter: ActiveCharacter | null;
  setActiveCharacter: (character: ActiveCharacter) => void;
  clearActiveCharacter: () => void;
  isLoading: boolean;
}

const CharacterContext = createContext<CharacterContextValue | null>(null);

const STORAGE_KEY = "pf2e_active_character";

function getInitialCharacter(): ActiveCharacter | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    //
  }
  return null;
}

function persistLocal(character: ActiveCharacter | null): void {
  try {
    if (character) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(character));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    //
  }
}

async function syncServer(character: ActiveCharacter | null): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    if (character) {
      await fetch("/api/active-character", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ characterId: character.id }),
        signal: controller.signal,
      });
    } else {
      await fetch("/api/active-character", { method: "DELETE", signal: controller.signal });
    }
  } catch {
    //
  } finally {
    clearTimeout(timeout);
  }
}

export function CharacterProvider({ children }: { children: ReactNode }) {
  const [activeCharacter, setActiveCharacterState] =
    useState<ActiveCharacter | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const selectionRevision = useRef(0);
  const pendingWrite = useRef(Promise.resolve());

  useEffect(() => {
    const stored = getInitialCharacter();
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveCharacterState(stored);
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const startedRevision = selectionRevision.current;
    async function loadFromServer() {
      try {
        const res = await fetch("/api/active-character", { signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || startedRevision !== selectionRevision.current) return;
        const serverCharacter = data?.character ?? null;
        setActiveCharacterState(serverCharacter);
        persistLocal(serverCharacter);
      } catch {
        //
      } finally {
        clearTimeout(timeout);
        if (!cancelled) setIsLoading(false);
      }
    }
    loadFromServer();

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  const setActiveCharacter = useCallback((character: ActiveCharacter) => {
    selectionRevision.current++;
    setActiveCharacterState(character);
    persistLocal(character);
    pendingWrite.current = pendingWrite.current.then(() => syncServer(character));
  }, []);

  const clearActiveCharacter = useCallback(() => {
    selectionRevision.current++;
    setActiveCharacterState(null);
    persistLocal(null);
    pendingWrite.current = pendingWrite.current.then(() => syncServer(null));
  }, []);

  const context = useMemo(() => ({ activeCharacter, setActiveCharacter, clearActiveCharacter, isLoading }),
    [activeCharacter, setActiveCharacter, clearActiveCharacter, isLoading]);

  return (
    <CharacterContext.Provider
      value={context}
    >
      {children}
    </CharacterContext.Provider>
  );
}

export function useActiveCharacter() {
  const context = useContext(CharacterContext);
  if (!context) {
    throw new Error(
      "useActiveCharacter must be used within a CharacterProvider"
    );
  }
  return context;
}
