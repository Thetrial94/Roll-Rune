import type { Pf2eArmorProficiency } from "./models";

type ArmorProfRank =
  | "untrained"
  | "trained"
  | "expert"
  | "master"
  | "legendary";

const RANK_INDEX: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

/**
 * Уровни, на которых ранг владения повышается для каждого типа брони.
 * Порядок: [trained, expert, master, legendary]. Значение -1 означает, что
 * такой ранг классу недоступен.
 */
type Tiers = [number, number, number, number];

interface ClassArmorProfs {
  [armorType: string]: Tiers;
}

const ARMOR_PROF_BY_CLASS: Record<string, ClassArmorProfs> = {
  бард: {
    "Без брони": [1, 13, -1, -1],
    "Лёгкая броня": [1, 13, -1, -1],
    "Средняя броня": [-1, -1, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  варвар: {
    "Без брони": [1, 13, 19, -1],
    "Лёгкая броня": [1, 13, 19, -1],
    "Средняя броня": [1, 13, 19, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  воин: {
    "Без брони": [1, 11, 17, -1],
    "Лёгкая броня": [1, 11, 17, -1],
    "Средняя броня": [1, 11, 17, -1],
    "Тяжёлая броня": [1, 11, 17, -1],
  },
  волшебник: {
    "Без брони": [1, 13, -1, -1],
    "Лёгкая броня": [-1, -1, -1, -1],
    "Средняя броня": [-1, -1, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  друид: {
    "Без брони": [1, 13, -1, -1],
    "Лёгкая броня": [1, 13, -1, -1],
    "Средняя броня": [1, 13, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  // Жрец без доктрины броню не носит вовсе: лёгкая и средняя — это капеллан.
  // Доктрина накладывается сверху, см. CLERIC_DOCTRINE_ARMOR.
  жрец: {
    "Без брони": [1, 13, -1, -1],
    "Лёгкая броня": [-1, -1, -1, -1],
    "Средняя броня": [-1, -1, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  монах: {
    "Без брони": [1, 1, 13, 17],
    "Лёгкая броня": [-1, -1, -1, -1],
    "Средняя броня": [-1, -1, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  // Чемпион носит броню раньше воина: эксперт на 7, мастер на 13, легенда на
  // 17. Раньше здесь стояла воинская лестница 11 / 17, и легенды не было вовсе.
  чемпион: {
    "Без брони": [1, 7, 13, 17],
    "Лёгкая броня": [1, 7, 13, 17],
    "Средняя броня": [1, 7, 13, 17],
    "Тяжёлая броня": [1, 7, 13, 17],
  },
  плут: {
    "Без брони": [1, 13, 19, -1],
    "Лёгкая броня": [1, 13, 19, -1],
    "Средняя броня": [-1, -1, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  // Экспертное владение средней бронёй у следопыта на 11, а не на 13.
  следопыт: {
    "Без брони": [1, 11, 19, -1],
    "Лёгкая броня": [1, 11, 19, -1],
    "Средняя броня": [1, 11, 19, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  // Экспертное владение средней бронёй на 11 уровне, мастерское — на 19.
  изобретатель: {
    "Без брони": [1, 11, 19, -1],
    "Лёгкая броня": [1, 11, 19, -1],
    "Средняя броня": [1, 11, 19, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
  чародей: {
    "Без брони": [1, 13, -1, -1],
    "Лёгкая броня": [-1, -1, -1, -1],
    "Средняя броня": [-1, -1, -1, -1],
    "Тяжёлая броня": [-1, -1, -1, -1],
  },
};

/** Доктрина капеллана даёт жрецу лёгкую и среднюю броню с первого уровня. */
const CLERIC_DOCTRINE_ARMOR: Record<string, ClassArmorProfs> = {
  "doctrine-warpriest": {
    "Лёгкая броня": [1, -1, -1, -1],
    "Средняя броня": [1, -1, -1, -1],
  },
};

function rankAtLevel(tiers: Tiers, level: number): ArmorProfRank {
  let rank: ArmorProfRank = "untrained";
  if (tiers[3] > 0 && level >= tiers[3]) rank = "legendary";
  else if (tiers[2] > 0 && level >= tiers[2]) rank = "master";
  else if (tiers[1] > 0 && level >= tiers[1]) rank = "expert";
  else if (tiers[0] > 0 && level >= tiers[0]) rank = "trained";
  return rank;
}

/** Возвращает изученные типы владения бронёй для класса в зависимости от уровня. */
export function getArmorProficienciesForClass(
  characterClass: string,
  level: number,
  /** Классовые выборы персонажа: доктрина жреца добавляет броню. */
  choices?: Record<string, string> | null,
): Pf2eArmorProficiency[] {
  const base = ARMOR_PROF_BY_CLASS[characterClass.toLowerCase()] ?? {};
  const doctrine = choices?.["cleric-doctrine"];
  const table =
    doctrine && CLERIC_DOCTRINE_ARMOR[doctrine]
      ? { ...base, ...CLERIC_DOCTRINE_ARMOR[doctrine] }
      : base;
  return Object.entries(table).map(([name, tiers]) => ({
    name,
    proficiencyLevel: rankAtLevel(tiers, level),
  }));
}

function maxRank(a: ArmorProfRank, b: ArmorProfRank): ArmorProfRank {
  return RANK_INDEX[a] >= RANK_INDEX[b] ? a : b;
}

/**
 * Объединяет сохранённые владения бронёй персонажа с вычисленными по таблице
 * класса. Типы вне таблицы сохраняются как есть; расчётные не понижаются ниже
 * уже выбранного игроком ранга.
 */
export function mergeArmorProficiencies(
  existing: Pf2eArmorProficiency[] | undefined,
  computed: Pf2eArmorProficiency[]
): Pf2eArmorProficiency[] {
  const existingList = existing ?? [];
  const computedByName = new Map(
    computed.map((c) => [c.name, c.proficiencyLevel])
  );

  const merged = new Map<string, Pf2eArmorProficiency>();
  for (const prof of existingList) {
    const tableRank = computedByName.get(prof.name);
    const rank = tableRank
      ? maxRank(prof.proficiencyLevel, tableRank as ArmorProfRank)
      : prof.proficiencyLevel;
    merged.set(prof.name, { name: prof.name, proficiencyLevel: rank });
  }
  for (const prof of computed) {
    if (!merged.has(prof.name)) {
      merged.set(prof.name, prof);
    }
  }
  return Array.from(merged.values());
}
