/**
 * Хранилище состояния магии для активного персонажа.
 *
 * Держит запись заклинательства (SpellcastingEntry), выбранные кантрипы,
 * подготовленные слоты / спонтанные пулы, репертуар и фокус-пул. Сохраняется
 * в localStorage по ключу персонажа, поэтому переживает перезапуск процесса
 * (важно для расходуемых ячеек во время игровой сессии).
 */
import { getClassSaveProficiencies } from "@/lib/class-proficiencies";
import {
  type SpellcastingEntry,
  type PreparedSlot,
  type SpontaneousPool,
  type RepertoireSpell,
  type FocusPool,
  type CastingType,
  type Tradition,
  type CastAbility,
  type ProfRank,
  type DayTemplate,
  type StaffState,
  type WandState,
  buildPreparedSlots,
  buildSpontaneousPools,
  makeFocusPool,
  dailyResetPrepared,
  dailyResetSpontaneous,
  dailyResetFocus,
} from "@/lib/spellcasting";

export interface MagicState {
  characterId: string;
  entry: SpellcastingEntry;
  cantrips: string[];
  prepared: PreparedSlot[];
  spont: SpontaneousPool[];
  repertoire: RepertoireSpell[];
  focus: FocusPool;
  focusSpells: string[];
  templates?: DayTemplate[];
  /** Посохи из инвентаря: заряды переживают перезапуск. */
  staves?: StaffState[];
  /** Жезлы из инвентаря: расход «раз в день». */
  wands?: WandState[];
}

/* --- Профиль класса: модель, традиция, характеристика --- */

interface ClassProfile {
  castingType: CastingType;
  tradition: Tradition;
  ability: CastAbility;
  /** Полный заклинатель получает ячейки по таблице; фокусёр — только фокус. */
  fullCaster: boolean;
  /** Стартовые очки фокуса (0, если нет фокус-заклинаний по умолчанию). */
  focus: number;
}

/** Класс (в нижнем регистре, рус.) → профиль. */
const CLASS_PROFILES: Record<string, ClassProfile> = {
  волшебник: {
    castingType: "prepared",
    tradition: "arcane",
    ability: "intelligence",
    fullCaster: true,
    focus: 0,
  },
  жрец: {
    castingType: "prepared",
    tradition: "divine",
    ability: "wisdom",
    fullCaster: true,
    focus: 1,
  },
  друид: {
    castingType: "prepared",
    tradition: "primal",
    ability: "wisdom",
    fullCaster: true,
    focus: 1,
  },
  ведьма: {
    castingType: "prepared",
    tradition: "occult",
    ability: "intelligence",
    fullCaster: true,
    focus: 1,
  },
  магус: {
    castingType: "prepared",
    tradition: "arcane",
    ability: "intelligence",
    fullCaster: false,
    focus: 1,
  },
  чародей: {
    castingType: "spontaneous",
    tradition: "arcane",
    ability: "charisma",
    fullCaster: true,
    focus: 1,
  },
  бард: {
    castingType: "spontaneous",
    tradition: "occult",
    ability: "charisma",
    fullCaster: true,
    focus: 1,
  },
  оракул: {
    castingType: "spontaneous",
    tradition: "divine",
    ability: "charisma",
    fullCaster: true,
    focus: 1,
  },
  следопыт: {
    castingType: "focus",
    tradition: "primal",
    ability: "wisdom",
    fullCaster: false,
    focus: 0,
  },
  чемпион: {
    castingType: "focus",
    tradition: "divine",
    ability: "charisma",
    fullCaster: false,
    focus: 1,
  },
  монах: {
    castingType: "focus",
    tradition: "occult",
    ability: "wisdom",
    fullCaster: false,
    focus: 0,
  },
};

export function classProfile(characterClass: string): ClassProfile | null {
  const key = characterClass.trim().toLowerCase();
  return CLASS_PROFILES[key] ?? null;
}

/**
 * Ячейки полного заклинателя по уровню (круг → число). Кантрипы фиксированы (не
 * здесь). Таблица PF2 Legacy: два слота высшего доступного круга появляются на
 * нечётном уровне, третий — на чётном.
 *
 * У чародея ячеек на одну больше в каждом круге — это его отличие от прочих
 * полных заклинателей: он знает мало заклинаний, но бросает их чаще. Сверено
 * по таблицам классов на pf2.ru (legacy): чародей 3/4, бард и друид 2/3.
 */
export function fullCasterSlots(
  level: number,
  characterClass?: string,
): Record<number, number> {
  const extra = (characterClass ?? "").trim().toLowerCase() === "чародей" ? 1 : 0;
  const slots: Record<number, number> = {};
  const highestRank = Math.min(10, Math.ceil(level / 2));
  for (let r = 1; r <= highestRank; r++) {
    // круг доступен, когда level >= 2r-1
    if (level >= 2 * r - 1) {
      // 2 слота на первом уровне доступа, 3 — начиная со следующего
      slots[r] = (level >= 2 * r ? 3 : 2) + extra;
    }
  }
  // 10-й круг всегда 1 слот — и у чародея тоже
  if (level >= 19) slots[10] = 1;
  return slots;
}

/**
 * Ранг владения заклинаниями по уровню и классу. Раньше здесь стояла общая
 * эвристика 7/15/19, из-за чего жрец получал экспертное заклинательство на
 * четыре уровня раньше книги: у него ранг растёт доктринами на 11 и 19.
 */
export function spellProficiency(
  level: number,
  characterClass?: string,
  /** Классовые выборы: у жреца заклинательство растёт доктриной. */
  choices?: Record<string, string> | null,
): ProfRank {
  const rank = getClassSaveProficiencies(
    characterClass ?? "",
    level,
    choices,
  ).spellDc;
  // Незаклинателя сюда приводит только архетип или предмет: у него владение
  // заклинаниями всё равно начинается с обученного.
  return rank === "untrained" ? "trained" : rank;
}

/** Собирает дефолтную запись заклинательства из класса и уровня. */
export function buildEntryForCharacter(
  characterId: string,
  characterClass: string,
  level: number,
  /**
   * Традиция, заданная выбором внутри класса. У чародея её задаёт кровь:
   * ангельский чародей творит сакральные заклинания, а не мистические, и без
   * этого он открывал бы чужой список.
   */
  traditionOverride?: Tradition,
  choices?: Record<string, string> | null,
): SpellcastingEntry | null {
  const p = classProfile(characterClass);
  if (!p) return null;
  const slotsPerRank = p.fullCaster
    ? fullCasterSlots(level, characterClass)
    : {};
  return {
    id: `${characterId}-primary`,
    characterId,
    tradition: traditionOverride ?? p.tradition,
    castingType: p.castingType,
    ability: p.ability,
    proficiency: spellProficiency(level, characterClass, choices),
    slotsPerRank,
  };
}

/** Инициализирует состояние магии для персонажа. */
export function initMagicState(
  characterId: string,
  characterClass: string,
  level: number,
  traditionOverride?: Tradition,
  choices?: Record<string, string> | null,
): MagicState | null {
  const entry = buildEntryForCharacter(
    characterId,
    characterClass,
    level,
    traditionOverride,
    choices,
  );
  if (!entry) return null;
  const p = classProfile(characterClass)!;
  return {
    characterId,
    entry,
    cantrips: [],
    prepared: entry.castingType === "prepared" ? buildPreparedSlots(entry) : [],
    spont:
      entry.castingType === "spontaneous" ? buildSpontaneousPools(entry) : [],
    repertoire: [],
    focus: makeFocusPool(characterId, p.focus),
    focusSpells: [],
    staves: [],
    wands: [],
  };
}

/**
 * Пересобирает слоты/пулы под текущий уровень, СОХРАНЯЯ расход и назначения там,
 * где возможно (на случай, если персонаж повысил уровень между сессиями).
 */
export function reconcileToLevel(
  state: MagicState,
  characterClass: string,
  level: number,
  traditionOverride?: Tradition,
  choices?: Record<string, string> | null,
): MagicState {
  const fresh = buildEntryForCharacter(
    state.characterId,
    characterClass,
    level,
    traditionOverride,
    choices,
  );
  if (!fresh) return state;
  const entry = fresh;

  if (entry.castingType === "prepared") {
    const rebuilt = buildPreparedSlots(entry);
    const merged = rebuilt.map((slot) => {
      const old = state.prepared.find(
        (s) => s.rank === slot.rank && s.index === slot.index,
      );
      return old
        ? { ...slot, spellId: old.spellId, expended: old.expended }
        : slot;
    });
    return { ...state, entry, prepared: merged };
  }
  if (entry.castingType === "spontaneous") {
    const rebuilt = buildSpontaneousPools(entry);
    const merged = rebuilt.map((pool) => {
      const old = state.spont.find((p) => p.rank === pool.rank);
      return old ? { ...pool, used: Math.min(old.used, pool.total) } : pool;
    });
    return { ...state, entry, spont: merged };
  }
  return { ...state, entry };
}

/**
 * Ежедневная подготовка: ячейки и фокус восстанавливаются полностью.
 *
 * Посохи и жезлы здесь не трогаем — их заряды зависят от инвентаря, и этим
 * занимается экран магии, где инвентарь под рукой. Зато ночной отдых на листе
 * персонажа теперь тоже возвращает заклинания: раньше игрок отдыхал на одном
 * экране, а ячейки восстанавливал на другом и часто про это забывал.
 */
export function dailyPreparations(state: MagicState): MagicState {
  return {
    ...state,
    prepared: dailyResetPrepared(state.prepared),
    spont: dailyResetSpontaneous(state.spont),
    focus: dailyResetFocus(state.focus),
  };
}

/* --- Персистентность --- */

const KEY_PREFIX = "rnr-magic-";

function keyFor(characterId: string): string {
  return `${KEY_PREFIX}${characterId}`;
}

export function loadMagicState(characterId: string): MagicState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(keyFor(characterId));
    return raw ? (JSON.parse(raw) as MagicState) : null;
  } catch {
    return null;
  }
}

export function saveMagicState(state: MagicState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      keyFor(state.characterId),
      JSON.stringify(state),
    );
  } catch {
    /* переполнение/приватный режим — молча игнорируем */
  }
}

export function clearMagicState(characterId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(keyFor(characterId));
  } catch {
    /* noop */
  }
}
