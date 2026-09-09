/**
 * Хранилище врождённых заклинаний персонажа.
 *
 * Отдельное от `magic-store`, и намеренно: врождённые заклинания дают расовые
 * черты, а не класс. Воин с «Ангельской магией» заклинателем не становится —
 * `initMagicState` для него возвращает null, и запись, положенная внутрь
 * состояния магии, ему бы не досталась вовсе.
 *
 * Состав списка задаётся чертами и пересобирается при каждой загрузке: взял
 * черту — заклинание появилось, сбросил уровни — исчезло. Переживает
 * перезагрузку только расход и сделанный игроком выбор.
 */

import {
  dailyResetInnate,
  weeklyResetInnate,
  type InnateSpell,
} from "@/lib/spellcasting";
import { innateGrantsForFeats } from "@/lib/feat-innate-spells";

export interface InnateState {
  characterId: string;
  spells: InnateSpell[];
}

/**
 * Собирает список под текущие черты, сохраняя расход и выбор по совпадающим
 * идентификаторам. Записи от снятых черт исчезают, новые появляются пустыми.
 */
export function reconcileInnate(
  characterId: string,
  feats: string[] | undefined,
  previous?: InnateState | null,
): InnateState {
  const before = new Map((previous?.spells ?? []).map((s) => [s.id, s]));
  const spells = innateGrantsForFeats(feats).map((grant) => {
    const old = before.get(grant.id);
    const spell: InnateSpell = {
      id: grant.id,
      characterId,
      featId: grant.featId,
      name: grant.name,
      used: old?.used ?? 0,
      ...(grant.englishName ? { englishName: grant.englishName } : {}),
      ...(grant.rank != null ? { rank: grant.rank } : {}),
      ...(grant.tradition ? { tradition: grant.tradition } : {}),
      ...(grant.perPeriod != null ? { usesPerDay: grant.perPeriod } : {}),
      ...(grant.period ? { period: grant.period } : {}),
      ...(grant.note ? { note: grant.note } : {}),
      ...(old?.chosen ? { chosen: old.chosen } : {}),
    };
    // Черту могли поправить: расход не должен пережить снижение предела.
    if (spell.usesPerDay != null && spell.used > spell.usesPerDay) {
      spell.used = spell.usesPerDay;
    }
    return spell;
  });
  return { characterId, spells };
}

/** Записывает выбранное игроком заклинание там, где черта даёт выбор. */
export function setInnateChoice(
  state: InnateState,
  id: string,
  chosen: string,
): InnateState {
  return {
    ...state,
    spells: state.spells.map((s) =>
      s.id === id ? { ...s, chosen: chosen.trim() || undefined } : s,
    ),
  };
}

/** Меняет расход одной записи (сотворить или вернуть). */
export function updateInnate(
  state: InnateState,
  id: string,
  change: (spell: InnateSpell) => InnateSpell,
): InnateState {
  return {
    ...state,
    spells: state.spells.map((s) => (s.id === id ? change(s) : s)),
  };
}

/** Ночной отдых: дневные возвращаются, недельные — нет. */
export function dailyResetInnateState(state: InnateState): InnateState {
  return { ...state, spells: dailyResetInnate(state.spells) };
}

/** Начало недели: возвращаются все. */
export function weeklyResetInnateState(state: InnateState): InnateState {
  return { ...state, spells: weeklyResetInnate(state.spells) };
}

/* --- Персистентность --- */

const KEY_PREFIX = "rnr-innate-";

export function innateKeyFor(characterId: string): string {
  return `${KEY_PREFIX}${characterId}`;
}

export function loadInnate(characterId: string): InnateState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(innateKeyFor(characterId));
    return raw ? (JSON.parse(raw) as InnateState) : null;
  } catch {
    return null;
  }
}

export function saveInnate(state: InnateState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      innateKeyFor(state.characterId),
      JSON.stringify(state),
    );
  } catch {
    /* переполнение хранилища — не повод ронять экран */
  }
}

export function clearInnate(characterId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(innateKeyFor(characterId));
  } catch {
    /* нечего чистить */
  }
}

/**
 * Загрузить, пересобрать под черты и сохранить — то, что нужно экрану.
 *
 * `undefined` в чертах означает «лист ещё не загрузился», а не «черт нет».
 * Разница важная: экран магии тянет лист запросом, и первый рендер приходит с
 * пустотой. Пересобрав по ней, мы записали бы пустой список — и вместе с ним
 * стёрли расход за день и сделанный игроком выбор. Поэтому неизвестные черты
 * оставляют хранилище нетронутым.
 */
export function syncInnate(
  characterId: string,
  feats: string[] | undefined,
): InnateState | null {
  const previous = loadInnate(characterId);
  if (feats === undefined) return previous;
  const next = reconcileInnate(characterId, feats, previous);
  saveInnate(next);
  return next;
}
