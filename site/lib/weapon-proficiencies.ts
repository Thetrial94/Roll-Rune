import type { Pf2eWeaponProficiency } from "./models";

type WeaponProfRank =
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
 * Уровни, на которых ранг владения повышается для каждой категории оружия.
 * Порядок: [trained, expert, master, legendary]. Значение -1 означает, что
 * такой ранг классу недоступен.
 */
type Tiers = [number, number, number, number];

interface ClassWeaponProfs {
  [category: string]: Tiers;
}

// Владение оружием по Core Rulebook (проверено по официальному справочнику правил).
// Порядок tiers: [trained, expert, master, legendary]; -1 — недоступно.
const WEAPON_PROF_BY_CLASS: Record<string, ClassWeaponProfs> = {
  // Заклинатели: эксперт простым оружием на 11, мастера нет.
  бард: {
    "Простое оружие": [1, 11, -1, -1],
  },
  варвар: {
    // Свирепость (5) — эксперт, Оружейная ярость (13) — мастер; легенды нет.
    "Простое оружие": [1, 5, 13, -1],
    "Воинское оружие": [1, 5, 13, -1],
  },
  воин: {
    // Единственный класс с экспертом на 1 уровне; общий ранг простого/воинского
    // растёт до мастера на 13 (Weapon Legend); легенда — только для одной группы.
    "Простое оружие": [1, 1, 13, 19],
    "Воинское оружие": [1, 1, 13, 19],
  },
  // Волшебник владеет не «простым оружием», а пятью названными предметами:
  // Core Rulebook, «Trained in the club, crossbow, dagger, heavy crossbow, and
  // staff». Раньше стояла категория целиком — игрок владел копьём и пращой,
  // которых книга ему не даёт. Экспертное владение оружием волшебника (11)
  // поднимает ровно этот же список.
  волшебник: {
    "Оружие: Дубина": [1, 11, -1, -1],
    "Оружие: Арбалет": [1, 11, -1, -1],
    "Оружие: Кинжал": [1, 11, -1, -1],
    "Оружие: Тяжёлый арбалет": [1, 11, -1, -1],
    "Оружие: Посох": [1, 11, -1, -1],
    "Безоружные атаки": [1, 11, -1, -1],
  },
  друид: {
    "Простое оружие": [1, 11, -1, -1],
  },
  // Жрец без доктрины простым оружием так и остаётся обученным: эксперт даёт
  // доктрина — затворнику на 11, капеллану на 7. Воинское оружие есть только у
  // капеллана. См. CLERIC_DOCTRINE_WEAPONS.
  жрец: {
    "Простое оружие": [1, -1, -1, -1],
  },
  монах: {
    // Мастерские удары (13) — мастер; легенды оружия нет.
    "Простое оружие": [1, 5, 13, -1],
    "Безоружные атаки": [1, 5, 13, -1],
  },
  чемпион: {
    // Champion: Weapon Expertise (5) — эксперт, Weapon Mastery (13) — мастер.
    "Простое оружие": [1, 5, 13, -1],
    "Воинское оружие": [1, 5, 13, -1],
  },
  плут: {
    // Weapon Tricks (5) — эксперт, Master Tricks (13) — мастер.
    //
    // «Ручного оружия» в книге нет — это была наша выдумка вместо четырёх
    // названных предметов: Core Rulebook, «Trained in simple weapons; Trained
    // in the rapier, sap, shortbow, and shortsword».
    "Простое оружие": [1, 5, 13, -1],
    "Оружие: Рапира": [1, 5, 13, -1],
    "Оружие: Дубинка": [1, 5, 13, -1],
    "Оружие: Короткий лук": [1, 5, 13, -1],
    "Оружие: Короткий меч": [1, 5, 13, -1],
    "Безоружные атаки": [1, 5, 13, -1],
  },
  следопыт: {
    "Простое оружие": [1, 5, 13, -1],
    "Воинское оружие": [1, 5, 13, -1],
  },
  // Экспертное владение оружием изобретателя на 5 уровне, мастерское — на 13.
  изобретатель: {
    "Простое оружие": [1, 5, 13, -1],
    "Воинское оружие": [1, 5, 13, -1],
  },
  чародей: {
    "Простое оружие": [1, 11, -1, -1],
  },
};

/** Доктрина жреца: когда простое оружие доходит до эксперта и есть ли воинское. */
const CLERIC_DOCTRINE_WEAPONS: Record<string, ClassWeaponProfs> = {
  "doctrine-cloistered": {
    "Простое оружие": [1, 11, -1, -1],
  },
  "doctrine-warpriest": {
    "Простое оружие": [1, 7, -1, -1],
    "Воинское оружие": [3, -1, -1, -1],
  },
};

function rankAtLevel(tiers: Tiers, level: number): WeaponProfRank {
  let rank: WeaponProfRank = "untrained";
  if (tiers[3] > 0 && level >= tiers[3]) rank = "legendary";
  else if (tiers[2] > 0 && level >= tiers[2]) rank = "master";
  else if (tiers[1] > 0 && level >= tiers[1]) rank = "expert";
  else if (tiers[0] > 0 && level >= tiers[0]) rank = "trained";
  return rank;
}

/** Идентификатор общей черты «Владение оружием». */
export const WEAPON_PROFICIENCY_FEAT_ID = "weapon-proficiency";

/**
 * Лестница оружия для этой черты.
 *
 * Книга: «Вы получаете обучение всему простому оружию. Если вы уже обучены
 * всему простому — всему воинскому. Если уже обучены всему воинскому — одному
 * продвинутому оружию на ваш выбор». Черту можно брать несколько раз.
 *
 * Третья ступень — не категория, а одно конкретное оружие, поэтому она идёт не
 * по этой лестнице, а трассой «Оружие: <название>»: игрок выбирает оружие в
 * мастере повышения, выбор ложится в `featChoices`, и расчёт атаки подхватывает
 * его наравне с категорией и группой.
 */
const WEAPON_LADDER = ["Простое оружие", "Воинское оружие"] as const;

/**
 * Сколько раз взята черта: повторное взятие пишется тем же идентификатором с
 * суффиксом — так уже устроен «Живучий».
 */
function timesTaken(feats: string[] | undefined | null, id: string): number {
  return (feats ?? []).filter((f) => f === id || f.startsWith(`${id}-`)).length;
}

/** Возвращает изученные категории владения оружием для класса в зависимости от уровня. */
export function getWeaponProficienciesForClass(
  characterClass: string,
  level: number,
  /** Классовые выборы персонажа: доктрина жреца меняет оружие. */
  choices?: Record<string, string> | null,
  /** Черты персонажа: «Владение оружием» поднимает на ступень выше. */
  feats?: string[] | null,
  /** Выбор внутри черты: какое продвинутое оружие взято третьей ступенью. */
  featChoices?: Record<string, string> | null,
): Pf2eWeaponProficiency[] {
  const base = WEAPON_PROF_BY_CLASS[characterClass.toLowerCase()] ?? {};
  const doctrine = choices?.["cleric-doctrine"];
  const table =
    doctrine && CLERIC_DOCTRINE_WEAPONS[doctrine]
      ? { ...base, ...CLERIC_DOCTRINE_WEAPONS[doctrine] }
      : base;
  const result = Object.entries(table).map(([name, tiers]) => ({
    name,
    proficiencyLevel: rankAtLevel(tiers, level),
  }));

  let takes = timesTaken(feats, WEAPON_PROFICIENCY_FEAT_ID);
  if (takes === 0) return result;
  const byName = new Map(result.map((r) => [r.name, r]));
  for (const name of WEAPON_LADDER) {
    if (takes === 0) break;
    const row = byName.get(name);
    if (row && row.proficiencyLevel !== "untrained") continue;
    takes -= 1;
    if (row) row.proficiencyLevel = "trained";
    else {
      const fresh = { name, proficiencyLevel: "trained" as const };
      result.push(fresh);
      byName.set(name, fresh);
    }
  }

  // Обе категории пройдены — третье взятие даёт одно продвинутое оружие,
  // названное игроком. Без выбора не даём ничего: «какое-нибудь продвинутое»
  // в книге не существует.
  if (takes > 0) {
    const chosen = featChoices?.[WEAPON_PROFICIENCY_FEAT_ID];
    if (chosen) {
      const track = `Оружие: ${chosen}`;
      if (!byName.has(track)) {
        result.push({ name: track, proficiencyLevel: "trained" });
      }
    }
  }
  return result;
}

function maxRank(a: WeaponProfRank, b: WeaponProfRank): WeaponProfRank {
  return RANK_INDEX[a] >= RANK_INDEX[b] ? a : b;
}

/**
 * Объединяет сохранённые владения персонажа с вычисленными по таблице класса.
 * Категории вне таблицы сохраняются как есть; расчётные не понижаются ниже
 * уже выбранного игроком ранга.
 */
export function mergeWeaponProficiencies(
  existing: Pf2eWeaponProficiency[] | undefined,
  computed: Pf2eWeaponProficiency[]
): Pf2eWeaponProficiency[] {
  const existingList = existing ?? [];
  const computedByName = new Map(
    computed.map((c) => [c.name, c.proficiencyLevel])
  );

  const merged = new Map<string, Pf2eWeaponProficiency>();
  for (const prof of existingList) {
    const tableRank = computedByName.get(prof.name);
    const rank = tableRank
      ? maxRank(prof.proficiencyLevel, tableRank as WeaponProfRank)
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
