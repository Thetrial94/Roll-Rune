export type ProficiencyRank =
  "untrained" | "trained" | "expert" | "master" | "legendary";

export interface ClassSaveProficiencies {
  perception: ProficiencyRank;
  fortitude: ProficiencyRank;
  reflex: ProficiencyRank;
  will: ProficiencyRank;
  classDc: ProficiencyRank;
}

/**
 * Пороговые уровни владения для каждой трассы. Порядок массива:
 * [trained, expert, master, legendary]. Значение -1 означает, что такой ранг
 * классу недоступен; эксперт на 1 уровне задаётся как expert=1.
 */
type Tiers = [number, number, number, number];

interface ClassProficiencyTable {
  perception: Tiers;
  fortitude: Tiers;
  reflex: Tiers;
  will: Tiers;
  classDc: Tiers;
}

/**
 * Таблицы владений для 12 классов по правилам Second Edition (Core Rulebook):
 * Восприятие, Стойкость (fortitude), Реакция (reflex), Воля (will) и КС класса
 * (classDc). Проставляются уровни, на которых ранг повышается.
 */
const CLASS_PROFICIENCY_TABLE: Record<string, ClassProficiencyTable> = {
  бард: {
    perception: [1, 1, 11, -1],
    fortitude: [1, 9, -1, -1],
    reflex: [1, 3, -1, -1],
    will: [1, 1, 9, 17],
    classDc: [1, 5, 15, 19],
  },
  варвар: {
    perception: [1, 1, 17, -1],
    fortitude: [1, 1, 7, 13],
    reflex: [1, 9, -1, -1],
    will: [1, 1, 15, -1],
    classDc: [-1, 1, 7, 15],
  },
  воин: {
    // Проверено по официальному справочнику правил: восприятие и Стойкость/Реакция — эксперт
    // с 1 уровня, Воля — тренирован (эксперт на 3 через Храбрость).
    perception: [1, 1, 7, -1], // эксперт@1, мастер@7 (Battlefield Surveyor)
    fortitude: [1, 1, 9, -1], // эксперт@1, мастер@9 (Juggernaut)
    reflex: [1, 1, 15, -1], // эксперт@1, мастер@15 (Evasion)
    will: [1, 3, -1, -1], // тренирован@1, эксперт@3 (Bravery)
    classDc: [-1, 1, 9, 17], // не выверялось в этом проходе
  },
  волшебник: {
    perception: [1, 11, -1, -1],
    fortitude: [1, 9, -1, -1],
    reflex: [1, 5, -1, -1],
    will: [1, 1, 17, -1],
    classDc: [1, 9, 17, -1],
  },
  друид: {
    perception: [1, 3, -1, -1],
    fortitude: [1, 3, -1, -1],
    reflex: [1, 5, -1, -1],
    will: [1, 1, 11, -1],
    classDc: [1, 5, 15, 17],
  },
  жрец: {
    // Доктрина воинствующего священника (warpriest): Стойкость эксперт с 1,
    // мастер на 15; Реакция эксперт на 11.
    perception: [1, 5, -1, -1],
    fortitude: [1, 1, 15, -1],
    reflex: [1, 11, -1, -1],
    will: [1, 1, 9, -1],
    classDc: [1, 9, 17, -1],
  },
  монах: {
    // Восприятие эксперт на 5; все спасброски эксперт с 1. Мастер/легенда
    // спасбросков — выбор игрока (Путь к совершенству 7/11/15), автоматически
    // не проставляется.
    perception: [1, 5, -1, -1],
    fortitude: [1, 1, -1, -1],
    reflex: [1, 1, -1, -1],
    will: [1, 1, -1, -1],
    classDc: [-1, 1, 7, 15],
  },
  чемпион: {
    perception: [1, 11, -1, -1],
    fortitude: [1, 1, 9, -1],
    reflex: [1, 9, -1, -1],
    will: [1, 1, 11, -1],
    classDc: [1, 5, 11, 17],
  },
  плут: {
    perception: [1, 1, 7, 13],
    fortitude: [1, 9, -1, -1],
    reflex: [1, 1, 7, 13],
    will: [1, 1, 17, -1],
    classDc: [-1, 1, 9, 17],
  },
  следопыт: {
    perception: [1, 1, 7, 15],
    fortitude: [1, 1, 11, -1],
    reflex: [1, 1, 7, 15],
    will: [1, 3, -1, -1],
    classDc: [1, 9, 17, -1],
  },
  чародей: {
    perception: [1, 11, -1, -1],
    fortitude: [1, 5, -1, -1],
    reflex: [1, 9, -1, -1],
    will: [1, 1, 17, -1],
    classDc: [1, 9, 17, 19],
  },
};

function rankAtLevel(tiers: Tiers, level: number): ProficiencyRank {
  if (tiers[3] > 0 && level >= tiers[3]) return "legendary";
  if (tiers[2] > 0 && level >= tiers[2]) return "master";
  if (tiers[1] > 0 && level >= tiers[1]) return "expert";
  if (tiers[0] > 0 && level >= tiers[0]) return "trained";
  return "untrained";
}

/** Возвращает ранги владения класса для восприятия, спасбросков и КС класса. */
export function getClassSaveProficiencies(
  characterClass: string,
  level: number
): ClassSaveProficiencies {
  const table =
    CLASS_PROFICIENCY_TABLE[characterClass.toLowerCase()] ??
    CLASS_PROFICIENCY_TABLE["следопыт"];
  return {
    perception: rankAtLevel(table.perception, level),
    fortitude: rankAtLevel(table.fortitude, level),
    reflex: rankAtLevel(table.reflex, level),
    will: rankAtLevel(table.will, level),
    classDc: rankAtLevel(table.classDc, level),
  };
}
