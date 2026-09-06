import { Feat, FeatType } from "./feats-data";
import {
  bardFeatsByLevel,
  barbarianFeatsByLevel,
  inventorFeatsByLevel,
  fighterFeatsByLevel,
  wizardFeatsByLevel,
  druidFeatsByLevel,
  clericFeatsByLevel,
  monkFeatsByLevel,
  championFeatsByLevel,
  rogueFeatsByLevel,
  sorcererFeatsByLevel,
  rangerFeatsByLevel,
  raceFeatsByRace as raceFeatsByRaceLower,
} from "./feats-data";

export type { Feat };
export type FeatTypeExtended = FeatType | "race";

export const classList = [
  "Бард",
  "Варвар",
  "Воин",
  "Волшебник",
  "Друид",
  "Жрец",
  "Изобретатель",
  "Монах",
  "Плут",
  "Следопыт",
  "Чародей",
  "Чемпион",
] as const;

export type ClassName = (typeof classList)[number];

export const raceList = [
  "Аазимары",
  "Гномы",
  "Гоблины",
  "Дварфы",
  "Кобольды",
  "Кошки-люди",
  "Лешие",
  "Люди",
  "Полуорки",
  "Полурослики",
  "Полуэльфы",
  "Тифлинги",
  "Эльфы",
] as const;

export type RaceName = (typeof raceList)[number];

const lowerToClassName: Record<string, ClassName> = {
  бард: "Бард",
  варвар: "Варвар",
  воин: "Воин",
  волшебник: "Волшебник",
  друид: "Друид",
  жрец: "Жрец",
  изобретатель: "Изобретатель",
  монах: "Монах",
  плут: "Плут",
  следопыт: "Следопыт",
  чародей: "Чародей",
  чемпион: "Чемпион",
};

const classFeatRecords: Record<string, Record<number, Feat[]>> = {
  бард: bardFeatsByLevel,
  варвар: barbarianFeatsByLevel,
  воин: fighterFeatsByLevel,
  волшебник: wizardFeatsByLevel,
  друид: druidFeatsByLevel,
  жрец: clericFeatsByLevel,
  изобретатель: inventorFeatsByLevel,
  монах: monkFeatsByLevel,
  плут: rogueFeatsByLevel,
  следопыт: rangerFeatsByLevel,
  чародей: sorcererFeatsByLevel,
  чемпион: championFeatsByLevel,
};

export const classFeatsByClass: Record<string, Feat[]> = {};
for (const [lowerKey, record] of Object.entries(classFeatRecords)) {
  const className = lowerToClassName[lowerKey];
  classFeatsByClass[className] = Object.values(record).flat();
}

const lowerToRaceName: Record<string, RaceName> = {
  аазимары: "Аазимары",
  гномы: "Гномы",
  гоблины: "Гоблины",
  дварфы: "Дварфы",
  кобольды: "Кобольды",
  "кошки-люди": "Кошки-люди",
  лешие: "Лешие",
  люди: "Люди",
  полуорки: "Полуорки",
  полурослики: "Полурослики",
  полуэльфы: "Полуэльфы",
  тифлинги: "Тифлинги",
  эльфы: "Эльфы",
};

export const raceFeatsByRace: Record<string, Feat[]> = {};
for (const [lowerKey, feats] of Object.entries(raceFeatsByRaceLower)) {
  // Народ, забытый в таблице выше, раньше молча складывался под ключ
  // «undefined»: черты были, а найти их было нельзя. Так и случилось с
  // лешими. Теперь незнакомый ключ хотя бы остаётся собой.
  const raceName = lowerToRaceName[lowerKey] ?? (lowerKey as RaceName);
  raceFeatsByRace[raceName] = feats;
}

export const allClassFeats: Feat[] = Object.values(classFeatsByClass).flat();

export const allRaceFeats: Feat[] = Object.values(raceFeatsByRace).flat();

export const NATURAL_AMBITION_FEAT_ID = "hum-1e";

export function grantsExtraClassFeat(feat: Feat | undefined | null): boolean {
  return (
    !!feat &&
    (feat.id === NATURAL_AMBITION_FEAT_ID ||
      feat.englishName === "Natural Ambition")
  );
}

export const NATURAL_SKILL_FEAT_ID = "hum-1f";

export function grantsNaturalSkill(feat: Feat | undefined | null): boolean {
  return (
    !!feat &&
    (feat.id === NATURAL_SKILL_FEAT_ID || feat.englishName === "Natural Skill")
  );
}

export const TERRAIN_MASTER_FEAT_ID = "terrain-master";
export const TERRAIN_EXPERTISE_FEAT_ID = "terrain-expertise";

export function grantsTerrain(feat: Feat | undefined | null): boolean {
  return (
    !!feat &&
    (feat.id === TERRAIN_MASTER_FEAT_ID ||
      feat.id === TERRAIN_EXPERTISE_FEAT_ID ||
      feat.englishName === "Terrain Master" ||
      feat.englishName === "Terrain Expertise" ||
      feat.englishName === "Favored Terrain")
  );
}

export interface TerrainOption {
  id: string;
  name: string;
  englishName: string;
  description: string;
}

/**
 * Вид добычи вместо местности — домашнее правило.
 *
 * «Хозяин местности» и «Знание местности» в книге привязаны к типу местности:
 * лес, пустыня, подземелье. Мастер этого стола предложил привязывать их к виду
 * противника — люди, драконы, гоблины, — потому что охотник за головами ходит
 * не по болотам, а за людьми, и в игре бонус к Выживанию за «городскую
 * местность» ему не помогает никогда.
 *
 * Правило домашнее и помечено таковым: механика бонуса не меняется, меняется
 * только то, к чему он привязан. Дескрипторы взяты из признаков бестиария, а
 * не выдуманы: если существо в справочнике помечено «дракон», выбранный
 * «дракон» на него и распространяется.
 */
export const PREY_OPTIONS: TerrainOption[] = [
  {
    id: "prey-humanoid",
    name: "Люди и родня",
    englishName: "Humanoid",
    description:
      "Люди, эльфы, дварфы, орки и прочие разумные народы. Добыча охотника за головами.",
  },
  {
    id: "prey-goblin",
    name: "Гоблиноиды",
    englishName: "Goblin",
    description: "Гоблины, хобгоблины, багбиры — те, кто нападает числом.",
  },
  {
    id: "prey-dragon",
    name: "Драконы",
    englishName: "Dragon",
    description: "Драконы всех цветов и возрастов, включая драконью родню.",
  },
  {
    id: "prey-beast",
    name: "Звери",
    englishName: "Beast",
    description:
      "Разумные чудовища: мантикоры, грифоны, оборотни и им подобные.",
  },
  {
    id: "prey-animal",
    name: "Животные",
    englishName: "Animal",
    description: "Волки, медведи, змеи и другие обычные звери.",
  },
  {
    id: "prey-undead",
    name: "Нежить",
    englishName: "Undead",
    description: "Скелеты, зомби, упыри, призраки и всё, что встало из могилы.",
  },
  {
    id: "prey-fiend",
    name: "Исчадия",
    englishName: "Fiend",
    description: "Демоны, дьяволы и прочие обитатели нижних планов.",
  },
  {
    id: "prey-aberration",
    name: "Аберрации",
    englishName: "Aberration",
    description: "Твари, чья природа не вписывается ни в один порядок вещей.",
  },
  {
    id: "prey-giant",
    name: "Великаны",
    englishName: "Giant",
    description: "Огры, тролли, циклопы и настоящие великаны.",
  },
  {
    id: "prey-elemental",
    name: "Элементали",
    englishName: "Elemental",
    description: "Воплощения огня, воды, земли и воздуха.",
  },
  {
    id: "prey-fey",
    name: "Феи",
    englishName: "Fey",
    description: "Обитатели Первого мира: от пикси до древних владык рощ.",
  },
  {
    id: "prey-construct",
    name: "Конструкты",
    englishName: "Construct",
    description: "Големы, механизмы и оживлённые предметы.",
  },
];

export const TERRAIN_OPTIONS: TerrainOption[] = [
  {
    id: "aquatic",
    name: "Водная местность",
    englishName: "Aquatic",
    description:
      "Реки, озёра, моря и океаны. Вы уверенно чувствуете себя в воде и на берегу.",
  },
  {
    id: "arctic",
    name: "Арктическая местность",
    englishName: "Arctic",
    description:
      "Ледяные пустоши, тундра и заснеженные просторы. Вы выносливы к холоду.",
  },
  {
    id: "desert",
    name: "Пустыня",
    englishName: "Desert",
    description:
      "Знойные пески и скалистые пустоши. Вы умеете находить путь и воду в пустыне.",
  },
  {
    id: "forest",
    name: "Лес",
    englishName: "Forest",
    description:
      "Густые леса и чащи. Вы бесшумно передвигаетесь среди деревьев и хорошо ориентируетесь.",
  },
  {
    id: "mountain",
    name: "Горы",
    englishName: "Mountain",
    description:
      "Скалы, перевалы и высокогорья. Вы ловко карабкаетесь и ориентируетесь на высоте.",
  },
  {
    id: "plains",
    name: "Равнины",
    englishName: "Plains",
    description:
      "Открытые степи и луга. Вы используете обзор на открытой местности с выгодой.",
  },
  {
    id: "swamp",
    name: "Болото",
    englishName: "Swamp",
    description:
      "Топи, болота и трясины. Вы знаете безопасные тропы и умеете затаиться.",
  },
  {
    id: "underground",
    name: "Подземелья",
    englishName: "Underground",
    description:
      "Пещеры, туннели и подземные залы. Вы уверенно действуете во тьме под землёй.",
  },
  {
    id: "sky",
    name: "Небо",
    englishName: "Sky",
    description:
      "Небеса и воздушные просторы. Вы уверенно ориентируетесь в полёте и над облаками.",
  },
  {
    id: "urban",
    name: "Город",
    englishName: "Urban",
    description:
      "Городские улицы, крыши и переулки. Вы знаете, как перемещаться по городу незаметно.",
  },
];
