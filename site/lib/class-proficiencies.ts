export type ProficiencyRank =
  "untrained" | "trained" | "expert" | "master" | "legendary";

export interface ClassSaveProficiencies {
  perception: ProficiencyRank;
  fortitude: ProficiencyRank;
  reflex: ProficiencyRank;
  will: ProficiencyRank;
  classDc: ProficiencyRank;
  /** Владение КС и атакой заклинаний. У незаклинателей — «нетренирован». */
  spellDc: ProficiencyRank;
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
  /** Заклинательство: КС и броски заклинаний. У незаклинателей все −1. */
  spellDc: Tiers;
}

/**
 * Таблицы владений по правилам Second Edition (Core Rulebook): Восприятие,
 * Стойкость (fortitude), Реакция (reflex), Воля (will), КС класса (classDc) и
 * заклинательство (spellDc). Проставляются уровни, на которых ранг растёт.
 *
 * КС класса и КС заклинаний — разные вещи, и раньше они были свалены в одну
 * трассу: у заклинателей в classDc стояла прогрессия заклинательства, а у
 * боевых классов — завышенный ранг с первого уровня. Сверено по страницам
 * классов pf2.ru (legacy): у боевых КС класса изученный с 1 уровня и растёт
 * именной особенностью («Воин-эксперт» на 11, «Легендарная универсальность»
 * на 19), у заклинателей КС класса остаётся изученным, а растёт
 * заклинательство (7/15/19, у жреца — доктринами на 11 и 19).
 */
const CLASS_PROFICIENCY_TABLE: Record<string, ClassProficiencyTable> = {
  бард: {
    perception: [1, 1, 11, -1],
    fortitude: [1, 9, -1, -1],
    reflex: [1, 3, -1, -1],
    will: [1, 1, 9, 17],
    classDc: [1, -1, -1, -1],
    spellDc: [1, 7, 15, 19],
  },
  варвар: {
    perception: [1, 1, 17, -1],
    fortitude: [1, 1, 7, 13],
    reflex: [1, 9, -1, -1],
    will: [1, 1, 15, -1],
    classDc: [1, 11, 19, -1],
    spellDc: [-1, -1, -1, -1],
  },
  воин: {
    // Проверено по официальному справочнику правил: восприятие и Стойкость/Реакция — эксперт
    // с 1 уровня, Воля — тренирован (эксперт на 3 через Храбрость).
    perception: [1, 1, 7, -1], // эксперт@1, мастер@7 (Battlefield Surveyor)
    fortitude: [1, 1, 9, -1], // эксперт@1, мастер@9 (Juggernaut)
    reflex: [1, 1, 15, -1], // эксперт@1, мастер@15 (Evasion)
    will: [1, 3, -1, -1], // тренирован@1, эксперт@3 (Bravery)
    classDc: [1, 11, 19, -1], // изученный@1, эксперт@11, мастер@19
    spellDc: [-1, -1, -1, -1],
  },
  волшебник: {
    perception: [1, 11, -1, -1],
    fortitude: [1, 9, -1, -1],
    reflex: [1, 5, -1, -1],
    will: [1, 1, 17, -1],
    classDc: [1, -1, -1, -1],
    spellDc: [1, 7, 15, 19],
  },
  друид: {
    perception: [1, 3, -1, -1],
    fortitude: [1, 3, -1, -1],
    reflex: [1, 5, -1, -1],
    will: [1, 1, 11, -1],
    classDc: [1, -1, -1, -1],
    spellDc: [1, 7, 15, 19],
  },
  // Базовая таблица жреца — без доктрины. Раньше здесь стояли числа капеллана
  // (Стойкость эксперт с 1, мастер на 15, заклинательство 11/19), и затворник
  // получал чужие числа: у него Стойкость эксперт только на 3, зато
  // заклинательство идёт 7/15/19 и доходит до легенды, которой у капеллана нет
  // вовсе. Доктрина накладывается сверху, см. CLERIC_DOCTRINE_TABLE.
  жрец: {
    perception: [1, 5, -1, -1],
    fortitude: [1, -1, -1, -1],
    reflex: [1, 11, -1, -1],
    will: [1, 1, 9, -1],
    classDc: [1, -1, -1, -1],
    spellDc: [1, -1, -1, -1],
  },
  монах: {
    // Восприятие эксперт на 5; все спасброски эксперт с 1. Мастер/легенда
    // спасбросков — выбор игрока (Путь к совершенству 7/11/15), автоматически
    // не проставляется.
    perception: [1, 5, -1, -1],
    fortitude: [1, 1, -1, -1],
    reflex: [1, 1, -1, -1],
    will: [1, 1, -1, -1],
    classDc: [1, 9, 17, -1],
    spellDc: [-1, -1, -1, -1],
  },
  чемпион: {
    perception: [1, 11, -1, -1],
    fortitude: [1, 1, 9, -1],
    reflex: [1, 9, -1, -1],
    will: [1, 1, 11, -1],
    classDc: [1, 9, 17, -1],
    spellDc: [-1, -1, -1, -1],
  },
  плут: {
    perception: [1, 1, 7, 13],
    fortitude: [1, 9, -1, -1],
    reflex: [1, 1, 7, 13],
    will: [1, 1, 17, -1],
    classDc: [1, 11, 19, -1],
    spellDc: [-1, -1, -1, -1],
  },
  следопыт: {
    perception: [1, 1, 7, 15],
    fortitude: [1, 1, 11, -1],
    reflex: [1, 1, 7, 15],
    will: [1, 3, -1, -1],
    classDc: [1, 9, 17, -1],
    spellDc: [-1, -1, -1, -1],
  },
  // Изобретатель, Guns & Gears: Стойкость и Воля с эксперта, Ловкость с
  // обученного. Ступени — по таблице класса: Молниеносная реакция на 7,
  // Решимость на 11, Настороженность на 13, Несокрушимость на 17,
  // Мастерство изобретателя на 9 и Мастерство изобретения на 17.
  изобретатель: {
    perception: [1, 13, -1, -1],
    fortitude: [1, 1, 17, -1],
    reflex: [1, 7, -1, -1],
    will: [1, 1, 11, -1],
    classDc: [1, 9, 17, -1],
    spellDc: [-1, -1, -1, -1],
  },
  чародей: {
    perception: [1, 11, -1, -1],
    fortitude: [1, 5, -1, -1],
    reflex: [1, 9, -1, -1],
    will: [1, 1, 17, -1],
    classDc: [1, -1, -1, -1],
    spellDc: [1, 7, 15, 19],
  },
};

/**
 * Доктрина жреца — не украшение, а половина его таблицы владений: она задаёт
 * Стойкость и всё заклинательство. Ключи — идентификаторы вариантов выбора
 * `cleric-doctrine` из `lib/class-choices.ts`.
 */
const CLERIC_DOCTRINE_TABLE: Record<string, Partial<ClassProficiencyTable>> = {
  // Затворник: Стойкость эксперт на 3, заклинательство 7 / 15 / 19.
  "doctrine-cloistered": {
    fortitude: [1, 3, -1, -1],
    spellDc: [1, 7, 15, 19],
  },
  // Капеллан: Стойкость эксперт с 1 и мастер на 15, заклинательство 11 / 19,
  // легенды нет.
  "doctrine-warpriest": {
    fortitude: [1, 1, 15, -1],
    spellDc: [1, 11, 19, -1],
  },
};

export const CLERIC_DOCTRINE_KEY = "cleric-doctrine";

/**
 * Доктрина по умолчанию — затворник.
 *
 * В книге жрец выбирает доктрину на первом уровне, выбора «без доктрины» не
 * существует. А в приложении такое состояние достижимо: у только что созданного
 * жреца и после «Сбросить уровни» classChoices пустые. Раньше в этом случае
 * бралась базовая таблица, где заклинательство остаётся изученным до двадцатого
 * уровня, — КС заклинаний и броски выходили занижены на 4 с седьмого уровня и на
 * 6 с пятнадцатого. Ноль на месте выбора — это незаполненный лист, а не жрец без
 * заклинательства, поэтому берётся затворник: он и есть базовый заклинатель.
 */
const DEFAULT_CLERIC_DOCTRINE = "doctrine-cloistered";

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
  level: number,
  /** Классовые выборы персонажа: у жреца доктрина меняет таблицу. */
  choices?: Record<string, string> | null,
): ClassSaveProficiencies {
  const base =
    CLASS_PROFICIENCY_TABLE[characterClass.toLowerCase()] ??
    CLASS_PROFICIENCY_TABLE["следопыт"];
  const isCleric = characterClass.toLowerCase() === "жрец";
  const chosen = choices?.[CLERIC_DOCTRINE_KEY];
  const doctrine =
    chosen && CLERIC_DOCTRINE_TABLE[chosen]
      ? chosen
      : isCleric
        ? DEFAULT_CLERIC_DOCTRINE
        : undefined;
  const table =
    doctrine && CLERIC_DOCTRINE_TABLE[doctrine]
      ? { ...base, ...CLERIC_DOCTRINE_TABLE[doctrine] }
      : base;
  return {
    perception: rankAtLevel(table.perception, level),
    fortitude: rankAtLevel(table.fortitude, level),
    reflex: rankAtLevel(table.reflex, level),
    will: rankAtLevel(table.will, level),
    classDc: rankAtLevel(table.classDc, level),
    spellDc: rankAtLevel(table.spellDc, level),
  };
}

/* ------------------------------------------------------------------ */
/* Черты, поднимающие ранг защиты по выбору игрока                     */
/* ------------------------------------------------------------------ */

/** «Острый ум» (Canny Acumen): эксперт в выбранной защите, мастер на 17. */
export const CANNY_ACUMEN_FEAT_ID = "canny-acumen";

/** Что можно выбрать «Острым умом». Ключи совпадают с полями таблицы. */
export type AcumenTrack = "perception" | "fortitude" | "reflex" | "will";

export const ACUMEN_TRACK_LABELS: Record<AcumenTrack, string> = {
  perception: "Внимание",
  fortitude: "Спасбросок Стойкости",
  reflex: "Спасбросок Реакции",
  will: "Спасбросок Воли",
};

export function isAcumenTrack(value: string): value is AcumenTrack {
  return value in ACUMEN_TRACK_LABELS;
}

const RANK_ORDER: ProficiencyRank[] = [
  "untrained", "trained", "expert", "master", "legendary",
];

/** Больший из двух рангов: черта поднимает, но никогда не опускает. */
function bestRank(a: ProficiencyRank, b: ProficiencyRank): ProficiencyRank {
  return RANK_ORDER.indexOf(a) >= RANK_ORDER.indexOf(b) ? a : b;
}

/**
 * Ранги владения персонажа: таблица класса плюс то, что подняли черты.
 *
 * «Острый ум» лежал в наборе черт и ни на что не влиял: игрок брал его,
 * получал строку в списке и ровно ноль к числам, хотя эксперт — это +2 на
 * каждом уровне. Выбор защиты хранится в `featChoices` под id черты.
 */
export function getCharacterProficiencies(character: {
  characterClass: string;
  level: number;
  classChoices?: Record<string, string> | null;
  feats?: string[];
  featChoices?: Record<string, string> | null;
}): ClassSaveProficiencies {
  const base = getClassSaveProficiencies(
    character.characterClass,
    character.level,
    character.classChoices,
  );
  if (!(character.feats ?? []).includes(CANNY_ACUMEN_FEAT_ID)) return base;
  const track = character.featChoices?.[CANNY_ACUMEN_FEAT_ID];
  if (!track || !isAcumenTrack(track)) return base;
  // «You become an expert in it. At 17th level, you become a master in it.»
  const granted: ProficiencyRank = character.level >= 17 ? "master" : "expert";
  return { ...base, [track]: bestRank(base[track], granted) };
}
