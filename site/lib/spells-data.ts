/**
 * Слой совместимости поверх единого списка заклинаний.
 *
 * Раньше списков было два и они жили порознь: этот файл читали лист персонажа,
 * мастер повышения уровня и поиск, а экран «Магия» — `lib/magic-spells.ts`.
 * Наборы не совпадали, поэтому выбранное на листе заклинание могло
 * отсутствовать на экране магии.
 *
 * Теперь источник один — `lib/magic-spells.ts`. Здесь только приведение к
 * прежней форме (`level` вместо `rank`, `description` вместо `short`) и разбор
 * старых идентификаторов вида `spell-1a`, чтобы у игроков не пропали
 * заклинания, выбранные до слияния.
 */
import { SPELLS, type Spell as RichSpell } from "@/lib/magic-spells";

export interface Spell {
  id: string;
  name: string;
  level: number;
  traditions: string[];
  description: string;
}

export interface FocusSpell {
  id: string;
  name: string;
  description: string;
  classes: string[];
}

function toLegacyShape(spell: RichSpell): Spell {
  return {
    id: spell.id,
    name: spell.name,
    level: spell.rank,
    traditions: spell.traditions,
    description: spell.short,
  };
}

/** Заклинания по кругам: кантрипы лежат под нулём, как и раньше. */
export const spellsByLevel: Record<number, Spell[]> = (() => {
  const byLevel: Record<number, Spell[]> = {};
  for (const spell of SPELLS) {
    if (spell.kind === "focus") continue;
    (byLevel[spell.rank] ??= []).push(toLegacyShape(spell));
  }
  return byLevel;
})();

export function getSpellsByLevelAndTraditions(
  level: number,
  traditions: string[],
): Spell[] {
  return (spellsByLevel[level] ?? []).filter((s) =>
    s.traditions.some((t) => traditions.includes(t)),
  );
}

/**
 * Фокус-заклинания. Раньше рядом лежал переходный список из четырнадцати
 * записей, половина которых была выдумана («Школьная сила», «Магическая
 * устойчивость», «Благословение домена» — таких заклинаний во второй редакции
 * нет). Теперь все они настоящие и живут в общем списке; старый выбор игрока
 * переводится на замену того же класса через `legacyIds`, поэтому занятый слот
 * не опустеет.
 */
export const focusSpells: FocusSpell[] = SPELLS.filter(
  (s) => s.kind === "focus",
).map((s) => ({
  id: s.id,
  name: s.name,
  description: s.short,
  classes: s.classes ?? [],
}));

/** Старый идентификатор фокус-заклинания → заклинание из общего списка. */
const FOCUS_BY_LEGACY_ID: Record<string, FocusSpell> = (() => {
  const map: Record<string, FocusSpell> = {};
  for (const spell of SPELLS) {
    if (spell.kind !== "focus") continue;
    for (const legacyId of spell.legacyIds ?? []) {
      map[legacyId] = {
        id: spell.id,
        name: spell.name,
        description: spell.short,
        classes: spell.classes ?? [],
      };
    }
  }
  return map;
})();

/** Старый идентификатор → заклинание из общего списка. */
const BY_LEGACY_ID: Record<string, Spell> = (() => {
  const map: Record<string, Spell> = {};
  for (const spell of SPELLS) {
    for (const legacyId of spell.legacyIds ?? []) {
      map[legacyId] = toLegacyShape(spell);
    }
  }
  return map;
})();

export function getFocusSpellsByClass(className: string): FocusSpell[] {
  return focusSpells.filter((s) => s.classes.includes(className));
}

export function getSpellById(id: string): Spell | undefined {
  const spell = SPELLS.find((s) => s.id === id && s.kind !== "focus");
  if (spell) return toLegacyShape(spell);
  // Заклинание, выбранное до слияния списков.
  return BY_LEGACY_ID[id];
}

export function getFocusSpellById(id: string): FocusSpell | undefined {
  return focusSpells.find((s) => s.id === id) ?? FOCUS_BY_LEGACY_ID[id];
}

export function getClassTraditions(className: string): string[] {
  const map: Record<string, string[]> = {
    волшебник: ["arcane"],
    чародей: ["arcane"],
    бард: ["occult"],
    жрец: ["divine"],
    чемпион: ["divine"],
    друид: ["primal"],
    следопыт: ["primal"],
  };
  return map[className] ?? ["arcane"];
}

export function isFocusGrantingFeature(name: string): boolean {
  return /spellcasting|заклинательство/i.test(name);
}

export function getFocusCountForFeature(name: string): number {
  if (/spellcasting|заклинательство/i.test(name)) return 2;
  return 1;
}

export function getSpellsForFeat(
  featLevel: number,
  className: string,
): Spell[] {
  const traditions = getClassTraditions(className);
  return getSpellsByLevelAndTraditions(featLevel, traditions);
}

/**
 * Полная запись заклинания по идентификатору — с дистанцией, областью,
 * спасброском и длительностью.
 *
 * `getSpellById` отдаёт урезанную форму (имя, круг, традиции, текст): она
 * осталась от прежнего списка и её ждут старые экраны. Для подробностей нужна
 * запись целиком, поэтому берём её из справочника, а по устаревшему
 * идентификатору находим замену там же.
 */
export function getRichSpellById(id: string): RichSpell | undefined {
  const direct = SPELLS.find((s) => s.id === id);
  if (direct) return direct;
  return SPELLS.find((s) => (s.legacyIds ?? []).includes(id));
}
