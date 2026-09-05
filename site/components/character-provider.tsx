"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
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
  try {
    if (character) {
      await fetch("/api/active-character", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ characterId: character.id }),
      });
    } else {
      await fetch("/api/active-character", { method: "DELETE" });
    }
  } catch {
    //
  }
}

export function CharacterProvider({ children }: { children: ReactNode }) {
  const [activeCharacter, setActiveCharacterState] =
    useState<ActiveCharacter | null>(null);

  useEffect(() => {
    const stored = getInitialCharacter();
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveCharacterState(stored);
    }

    let cancelled = false;
    async function loadFromServer() {
      try {
        const res = await fetch("/api/active-character");
        const data = await res.json();
        if (cancelled) return;
        const serverCharacter = data?.character ?? null;
        if (serverCharacter) {
          setActiveCharacterState(serverCharacter);
          persistLocal(serverCharacter);
        }
      } catch {
        //
      }
    }
    loadFromServer();

    return () => {
      cancelled = true;
    };
  }, []);

  const setActiveCharacter = useCallback((character: ActiveCharacter) => {
    setActiveCharacterState(character);
    persistLocal(character);
    void syncServer(character);
  }, []);

  const clearActiveCharacter = useCallback(() => {
    setActiveCharacterState(null);
    persistLocal(null);
    void syncServer(null);
  }, []);

  return (
    <CharacterContext.Provider
      value={{
        activeCharacter,
        setActiveCharacter,
        clearActiveCharacter,
        isLoading: false,
      }}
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
