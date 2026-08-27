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

/**
 * Фокус-заклинания, оставшиеся от прежнего набора. Часть из них — не из второй
 * редакции, поэтому они помечены как переходные: выбранное игроком не пропадёт,
 * но заменить их на выверенные — следующий шаг этапа A.
 */
const LEGACY_FOCUS_SPELLS: FocusSpell[] = [
  {
    id: "focus-bard-1",
    name: "Вдохновение (Inspire Courage)",
    description: "Союзники получают +1 к атаке, урону и спасброскам от страха.",
    classes: ["бард"],
  },
  {
    id: "focus-bard-2",
    name: "Успокаивающая песнь (Soothing Song)",
    description: "Восстанавливает 1d8 ОЗ союзнику.",
    classes: ["бард"],
  },
  {
    id: "focus-cleric-1",
    name: "Божественный луч (Divine Lance)",
    description: "Луч света, 1d4+мод урона.",
    classes: ["жрец"],
  },
  {
    id: "focus-cleric-2",
    name: "Благословение домена (Domain Blessing)",
    description: "Доменный эффект, усиливающий союзника.",
    classes: ["жрец"],
  },
  {
    id: "focus-druid-1",
    name: "Дикий облик (Wild Shape)",
    description: "Принимает облик животного на 1 минуту.",
    classes: ["друид"],
  },
  {
    id: "focus-druid-2",
    name: "Природное исцеление (Natural Healing)",
    description: "Союзник восстанавливает 1d8 ОЗ.",
    classes: ["друид"],
  },
  {
    id: "focus-wizard-1",
    name: "Школьная сила (School Power)",
    description: "Усиливает заклинание выбранной школы.",
    classes: ["волшебник"],
  },
  {
    id: "focus-wizard-2",
    name: "Магический щит (Arcane Shield)",
    description: "Магический щит +1 к КД на 1 раунд.",
    classes: ["волшебник"],
  },
  {
    id: "focus-sorcerer-1",
    name: "Кровавая вспышка (Bloodline Surge)",
    description: "Усиливает заклинание вашей крови.",
    classes: ["чародей"],
  },
  {
    id: "focus-sorcerer-2",
    name: "Магическая устойчивость (Arcane Resistance)",
    description: "Сопротивление магии 5 на 1 минуту.",
    classes: ["чародей"],
  },
  {
    id: "focus-paladin-1",
    name: "Святая кара (Holy Smite)",
    description: "Наносит 1d6 священного урона врагу.",
    classes: ["чемпион"],
  },
  {
    id: "focus-paladin-2",
    name: "Несокрушимая доблесть (Unbreakable Valor)",
    description: "Союзник получает +1 к спасброскам на 1 раунд.",
    classes: ["чемпион"],
  },
  {
    id: "focus-ranger-1",
    name: "Оружие гравитации (Gravity Weapon)",
    description:
      "Следующая успешная атака по замеченной цели получает +2 к урону.",
    classes: ["следопыт"],
  },
  {
    id: "focus-ranger-2",
    name: "Удар стража (Warden's Stance)",
    description:
      "Получаете бонус к атакам по целям, с которыми столкнулись в этом бою.",
    classes: ["следопыт"],
  },
];

export function getSpellsByLevelAndTraditions(
  level: number,
  traditions: string[],
): Spell[] {
  return (spellsByLevel[level] ?? []).filter((s) =>
    s.traditions.some((t) => traditions.includes(t)),
  );
}

/** Фокус-заклинания: выверенные из общего списка плюс переходные. */
export const focusSpells: FocusSpell[] = [
  ...SPELLS.filter((s) => s.kind === "focus").map((s) => ({
    id: s.id,
    name: s.name,
    description: s.short,
    classes: s.classes ?? [],
  })),
  ...LEGACY_FOCUS_SPELLS,
];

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
  return focusSpells.find((s) => s.id === id);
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
