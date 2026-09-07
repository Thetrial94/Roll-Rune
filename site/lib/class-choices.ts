/**
 * Выбор внутри классовых особенностей: ремесло плута, доктрина жреца, кровь
 * чародея и прочее, что книга предлагает выбрать при получении особенности.
 *
 * Раньше такие особенности выдавались текстом «Выберите ремесло: …», и на этом
 * всё заканчивалось: выбора игроку не давали, а если и давали (покровитель,
 * муза, доктрина), выбранное нигде не применялось — лежало полем в персонаже и
 * ни на что не влияло. Здесь выбор описан данными: у каждого варианта есть
 * механический эффект, который мастер повышения уровня применяет к листу.
 *
 * Применяется только то, что приложение действительно умеет считать: обучение
 * навыкам, владения бронёй и оружием, поднятие спасброска до мастера, традиция
 * заклинаний, фокус-заклинание из нашего справочника и запись божества. Всё
 * прочее (анафема, реакция чемпиона, урон инстинкта) остаётся текстом в
 * подсказке — выдумывать механику ради галочки хуже, чем честно её описать.
 *
 * Названия и эффекты сверены со справочником pf2.ru (legacy-страницы классов).
 */

import type { Tradition } from "@/lib/spellcasting";
import { worldData } from "@/lib/data";
import {
  ARMOR_FORMS,
  INNOVATION_OF_CHOICE,
  modificationsFor,
  type ModificationTier,
} from "@/lib/inventor-innovations";

export type AbilityKey =
  | "strength"
  | "dexterity"
  | "constitution"
  | "intelligence"
  | "wisdom"
  | "charisma";

export type Rank = "trained" | "expert" | "master" | "legendary";

export interface ClassChoiceEffect {
  /** Навыки, которыми персонаж становится обучен. */
  trainedSkills?: string[];
  /** Владение бронёй: название трассы и ранг. */
  armorProficiency?: { name: string; rank: Rank };
  /** Владение оружием: трасса («Группа: меч», «Оружие: Булава») и ранг. */
  weaponProficiency?: { name: string; rank: Rank };
  /** Спасбросок, поднимаемый до мастера. */
  saveMaster?: "fortitude" | "reflex" | "will";
  /**
   * Спасбросок, поднимаемый до легенды.
   *
   * Такой выбор один — третий путь монаха к совершенству: он берёт спасбросок,
   * уже поднятый первым или вторым путём, и доводит его до легенды.
   */
  saveLegendary?: "fortitude" | "reflex" | "will";
  /** Традиция заклинаний — у чародея её задаёт кровь. */
  tradition?: Tradition;
  /** Фокус-заклинание, если оно есть в нашем справочнике. */
  focusSpellId?: string;
  /** Ключевая характеристика варианта — справочно, для подсказки. */
  keyAbility?: AbilityKey;
  /** Записывается в поле «Божество» на листе. */
  deity?: string;
}

/**
 * Условие показа варианта: по выбору `key` уже взят один из `options`.
 *
 * Условий может быть несколько — тогда достаточно любого. Так устроен третий
 * путь монаха: спасбросок годится, если его выбрали первым путём ИЛИ вторым.
 */
export interface ChoiceRequirement {
  key: string;
  options: string[];
}

export interface ClassChoiceOption {
  id: string;
  name: string;
  /** Английское название — по нему вариант ищут в книге. */
  english?: string;
  /** Одна строка: что вариант даёт. */
  short: string;
  effect: ClassChoiceEffect;
  /**
   * Вариант виден, только если по выбору `key` уже взят один из `options`.
   *
   * Так устроены модификации изобретателя: какие из них годятся, зависит от
   * того, что за инновацию он построил, а строит он её тем же шагом мастера.
   */
  requires?: ChoiceRequirement | ChoiceRequirement[];
}

export interface ClassChoice {
  /** Ключ хранения у персонажа: `classChoices[key]`. */
  key: string;
  /** Класс, у которого есть этот выбор (в нижнем регистре, как в данных). */
  className: string;
  /** Точное имя особенности из `classFeaturesByClass`. */
  featureName: string;
  title: string;
  prompt: string;
  options: ClassChoiceOption[];
}

const ABILITY_LABEL: Record<AbilityKey, string> = {
  strength: "Сила",
  dexterity: "Ловкость",
  constitution: "Телосложение",
  intelligence: "Интеллект",
  wisdom: "Мудрость",
  charisma: "Харизма",
};

export function abilityLabel(key: AbilityKey): string {
  return ABILITY_LABEL[key];
}

/* ------------------------------------------------------------------ */
/* Божества: варианты берутся из справочника мира                      */
/* ------------------------------------------------------------------ */

/**
 * Боги в приложении — архетипы без имён (имена мастер даёт своего мира), и
 * механика у каждого записана в описании: домены, любимое оружие, шрифт и
 * покровительствуемый навык. Разбираем её оттуда, чтобы список божеств в
 * мастере не разошёлся со справочником при первой же правке текста.
 */
const DEITY_MECHANICS =
  /Домены: ([^.]+)\. Любимое оружие: ([^.]+)\. Божественный шрифт: ([^.]+)\. Покровительствуемый навык: ([^.]+)\./;

function deityOptions(): ClassChoiceOption[] {
  const category = worldData.find((c) => c.id === "deities");
  if (!category) return [];
  return category.entries.map((entry) => {
    const m = DEITY_MECHANICS.exec(entry.description ?? "");
    const domains = m?.[1]?.trim();
    const weapon = m?.[2]?.trim();
    const font = m?.[3]?.trim();
    const skill = m?.[4]?.trim();
    const parts = [
      domains ? `домены: ${domains}` : null,
      weapon ? `любимое оружие: ${weapon}` : null,
      font ? `шрифт: ${font}` : null,
      skill ? `навык: ${skill}` : null,
    ].filter(Boolean);
    return {
      id: `deity-${entry.slug}`,
      name: entry.name,
      short: parts.join("; ") || entry.shortDescription,
      effect: {
        deity: entry.name,
        trainedSkills: skill ? [skill] : undefined,
        weaponProficiency: weapon
          ? { name: `Оружие: ${weapon}`, rank: "trained" as Rank }
          : undefined,
      },
    };
  });
}

const DEITY_OPTIONS = deityOptions();

/* ------------------------------------------------------------------ */
/* Сами выборы                                                         */
/* ------------------------------------------------------------------ */

export const CLASS_CHOICES: ClassChoice[] = [
  {
    key: "rogue-racket",
    className: "плут",
    featureName: "Ремесло плута (Rogue's Racket)",
    title: "Ремесло плута",
    prompt: "Чем вы добываете хлеб",
    options: [
      {
        id: "racket-thief",
        name: "Вор",
        english: "Thief",
        short:
          "Ловкость к урону оружием с финтом; ключевая характеристика — Ловкость. Обучение Ловкости рук.",
        effect: {
          keyAbility: "dexterity",
          trainedSkills: ["Ловкость рук"],
        },
      },
      {
        id: "racket-ruffian",
        name: "Головорез",
        english: "Ruffian",
        short:
          "Средняя броня и скрытая атака любым простым оружием; ключевая характеристика — Сила. Обучение Запугиванию.",
        effect: {
          keyAbility: "strength",
          armorProficiency: { name: "Средняя броня", rank: "trained" },
          trainedSkills: ["Запугивание"],
        },
      },
      {
        id: "racket-mastermind",
        name: "Организатор",
        english: "Mastermind",
        short:
          "Опознанное существо становится беззащитным; ключевая характеристика — Интеллект. Обучение Обществу.",
        effect: {
          keyAbility: "intelligence",
          trainedSkills: ["Общество"],
        },
      },
      {
        id: "racket-scoundrel",
        name: "Пройдоха",
        english: "Scoundrel",
        short:
          "Удачный финт делает цель беззащитной; ключевая характеристика — Харизма. Обучение Обману и Дипломатии.",
        effect: {
          keyAbility: "charisma",
          trainedSkills: ["Обман", "Дипломатия"],
        },
      },
    ],
  },
  {
    key: "cleric-doctrine",
    className: "жрец",
    featureName: "Доктрина (Doctrine)",
    title: "Доктрина",
    prompt: "Как вы служите",
    options: [
      {
        id: "doctrine-cloistered",
        name: "Затворник",
        english: "Cloistered Cleric",
        short:
          "Служение книгой: черта «Начальное заклинание домена» и раннее развитие заклинательства.",
        effect: {},
      },
      {
        id: "doctrine-warpriest",
        name: "Капеллан",
        english: "Warpriest",
        short:
          "Служение оружием: лёгкая и средняя броня, Стойкость до эксперта, общая черта «Блок щитом».",
        effect: {
          armorProficiency: { name: "Средняя броня", rank: "trained" },
        },
      },
    ],
  },
  {
    key: "cleric-deity",
    className: "жрец",
    featureName: "Божество (Deity)",
    title: "Божество",
    prompt: "Чьей волей вы служите",
    options: DEITY_OPTIONS,
  },
  {
    key: "champion-deity",
    className: "чемпион",
    featureName: "Божество (Deity)",
    title: "Божество",
    prompt: "Чьей волей вы служите",
    options: DEITY_OPTIONS,
  },
  {
    key: "champion-cause",
    className: "чемпион",
    featureName: "Стезя (Cause)",
    title: "Стезя",
    prompt: "Во что вы верите",
    options: [
      {
        id: "cause-paladin",
        name: "Паладин",
        english: "Paladin",
        short:
          "Добро и порядок. Реакция «Удар возмездия»: враг, ударивший союзника рядом, получает вашу атаку.",
        effect: {},
      },
      {
        id: "cause-redeemer",
        name: "Искупитель",
        english: "Redeemer",
        short:
          "Добро и нейтралитет. Реакция «Проблеск искупления»: обидчик выбирает — щадить или получить вдвое.",
        effect: {},
      },
      {
        id: "cause-liberator",
        name: "Освободитель",
        english: "Liberator",
        short:
          "Добро и хаос. Реакция «Освобождающий шаг»: союзник вырывается и уходит без провоцирования.",
        effect: {},
      },
      {
        id: "cause-tyrant",
        name: "Тиран",
        english: "Tyrant",
        short:
          "Зло и порядок. Реакция «Железный приказ»: враг подчиняется или получает урон разумом.",
        effect: {},
      },
      {
        id: "cause-desecrator",
        name: "Осквернитель",
        english: "Desecrator",
        short:
          "Зло и нейтралитет. Реакция «Щит эгоиста»: чужая боль — ваша защита.",
        effect: {},
      },
      {
        id: "cause-antipaladin",
        name: "Антипаладин",
        english: "Antipaladin",
        short:
          "Зло и хаос. Реакция «Разрушительная месть»: ответный удар силой вашего гнева.",
        effect: {},
      },
    ],
  },
  {
    key: "sorcerer-bloodline",
    className: "чародей",
    featureName: "Кровь (Bloodline)",
    title: "Кровь",
    prompt: "Чья сила течёт в вас",
    options: [
      {
        id: "bloodline-angelic",
        name: "Ангельская",
        english: "Angelic",
        short:
          "Сакральная традиция. Обучение Дипломатии и Религии; фокус «Ангельский нимб».",
        effect: {
          tradition: "divine",
          trainedSkills: ["Дипломатия", "Религия"],
          focusSpellId: "angelic-halo",
        },
      },
      {
        id: "bloodline-draconic",
        name: "Драконья",
        english: "Draconic",
        short:
          "Мистическая традиция. Обучение Аркане и Запугиванию; фокус «Драконьи когти».",
        effect: {
          tradition: "arcane",
          trainedSkills: ["Аркана", "Запугивание"],
          focusSpellId: "dragon-claws",
        },
      },
      {
        id: "bloodline-demonic",
        name: "Демоническая",
        english: "Demonic",
        short: "Сакральная традиция. Обучение Запугиванию и Религии.",
        effect: {
          tradition: "divine",
          trainedSkills: ["Запугивание", "Религия"],
        },
      },
      {
        id: "bloodline-diabolic",
        name: "Дьявольская",
        english: "Diabolic",
        short: "Сакральная традиция. Обучение Обману и Религии.",
        effect: {
          tradition: "divine",
          trainedSkills: ["Обман", "Религия"],
        },
      },
      {
        id: "bloodline-undead",
        name: "Загробная",
        english: "Undead",
        short: "Сакральная традиция. Обучение Запугиванию и Религии.",
        effect: {
          tradition: "divine",
          trainedSkills: ["Запугивание", "Религия"],
        },
      },
      {
        id: "bloodline-imperial",
        name: "Древнего рода",
        english: "Imperial",
        short: "Мистическая традиция. Обучение Аркане и Обществу.",
        effect: {
          tradition: "arcane",
          trainedSkills: ["Аркана", "Общество"],
        },
      },
      {
        id: "bloodline-genie",
        name: "Наследие джинна",
        english: "Genie",
        short: "Мистическая традиция. Обучение Аркане и Обману.",
        effect: {
          tradition: "arcane",
          trainedSkills: ["Аркана", "Обман"],
        },
      },
      {
        id: "bloodline-hag",
        name: "Наследие карги",
        english: "Hag",
        short: "Оккультная традиция. Обучение Обману и Оккультизму.",
        effect: {
          tradition: "occult",
          trainedSkills: ["Обман", "Оккультизм"],
        },
      },
      {
        id: "bloodline-shadow",
        name: "Наследие тени",
        english: "Shadow",
        short: "Оккультная традиция. Обучение Оккультизму и Скрытности.",
        effect: {
          tradition: "occult",
          trainedSkills: ["Оккультизм", "Скрытность"],
        },
      },
      {
        id: "bloodline-psychopomp",
        name: "Наследие психопомпа",
        english: "Psychopomp",
        short: "Сакральная традиция. Обучение Запугиванию и Религии.",
        effect: {
          tradition: "divine",
          trainedSkills: ["Запугивание", "Религия"],
        },
      },
      {
        id: "bloodline-fey",
        name: "Наследие фей",
        english: "Fey",
        short: "Первобытная традиция. Обучение Обману и Природе.",
        effect: {
          tradition: "primal",
          trainedSkills: ["Обман", "Природа"],
        },
      },
      {
        id: "bloodline-nymph",
        name: "Наследие нимфы",
        english: "Nymph",
        short: "Первобытная традиция. Обучение Дипломатии и Природе.",
        effect: {
          tradition: "primal",
          trainedSkills: ["Дипломатия", "Природа"],
        },
      },
    ],
  },
  {
    key: "bard-muse",
    className: "бард",
    featureName: "Муза (Muse)",
    title: "Муза",
    prompt: "Что вами движет",
    options: [
      {
        id: "muse-warrior",
        name: "Воитель",
        english: "Warrior",
        short:
          "Поле битвы — ваша сцена: черта «Боевое исполнение» и заклинание «Страх» в репертуар.",
        effect: {},
      },
      {
        id: "muse-maestro",
        name: "Маэстро",
        english: "Maestro",
        short:
          "Виртуоз: черта «Продолжительная композиция» и заклинание «Умиротворение» в репертуар.",
        effect: {},
      },
      {
        id: "muse-enigma",
        name: "Энигма",
        english: "Enigma",
        short:
          "Тайна: черта «Знание барда» и заклинание «Верный удар» в репертуар.",
        effect: {},
      },
      {
        id: "muse-polymath",
        name: "Эрудит",
        english: "Polymath",
        short:
          "Мастер на все руки: черта «Разносторонний исполнитель» и «Невидимый слуга» в репертуар.",
        effect: {},
      },
    ],
  },
  {
    key: "barbarian-instinct",
    className: "варвар",
    featureName: "Инстинкт (Instinct)",
    title: "Инстинкт",
    prompt: "Откуда ваша ярость",
    options: [
      {
        id: "instinct-animal",
        name: "Звериный",
        english: "Animal",
        short:
          "В ярости вы бьёте когтями и клыками выбранного зверя. Анафема: неуважение к своему зверю.",
        effect: {},
      },
      {
        id: "instinct-dragon",
        name: "Драконий",
        english: "Dragon",
        short:
          "Урон ярости 4 и тип дыхания выбранного дракона. Анафема: спустить личное оскорбление.",
        effect: {},
      },
      {
        id: "instinct-giant",
        name: "Гигантский",
        english: "Giant",
        short:
          "Оружие не по размеру и урон ярости 6. Анафема: уклониться от вызова силе.",
        effect: {},
      },
      {
        id: "instinct-spirit",
        name: "Духовный",
        english: "Spirit",
        short:
          "Урон ярости 3 пустотой и удары достают бестелесных. Анафема: неуважение к мёртвым.",
        effect: {},
      },
      {
        id: "instinct-fury",
        name: "Яростный",
        english: "Fury",
        short:
          "Урон ярости 6 и дополнительная черта варвара вместо особой способности.",
        effect: {},
      },
    ],
  },
  {
    key: "druid-order",
    className: "друид",
    featureName: "Друидический орден (Druidic Order)",
    title: "Друидический орден",
    prompt: "Чему вы служите в природе",
    options: [
      {
        id: "order-animal",
        name: "Орден зверя",
        english: "Animal",
        short:
          "Обучение Атлетике, черта «Верный зверь», фокус «Излечение животного».",
        effect: {
          trainedSkills: ["Атлетика"],
          focusSpellId: "heal-animal",
        },
      },
      {
        id: "order-storm",
        name: "Орден бури",
        english: "Storm",
        short:
          "Обучение Акробатике, черта «Бурерождённый», фокус «Грозовой разряд».",
        effect: {
          trainedSkills: ["Акробатика"],
          focusSpellId: "tempest-surge",
        },
      },
      {
        id: "order-leaf",
        name: "Орден листа",
        english: "Leaf",
        short:
          "Обучение Дипломатии, черта «Фамильяр-леший», фокус «Вкусные ягоды».",
        effect: {
          trainedSkills: ["Дипломатия"],
        },
      },
      {
        id: "order-wild",
        name: "Орден дикости",
        english: "Wild",
        short:
          "Обучение Запугиванию, черта «Дикий облик», фокус «Дикая метаморфоза».",
        effect: {
          trainedSkills: ["Запугивание"],
          focusSpellId: "wild-morph",
        },
      },
    ],
  },
  {
    key: "wizard-school",
    className: "волшебник",
    featureName: "Тайная школа (Arcane School)",
    title: "Тайная школа",
    prompt: "Чем вы занимаетесь всерьёз",
    options: [
      {
        id: "school-evocation",
        name: "Эвокация",
        english: "Evocation",
        short:
          "Чистая сила. Фокус «Сгусток силы», дополнительная ячейка школы каждого круга.",
        effect: { focusSpellId: "force-bolt" },
      },
      {
        id: "school-abjuration",
        name: "Преграждение",
        english: "Abjuration",
        short:
          "Защита. Фокус «Защитный оберег», дополнительная ячейка школы каждого круга.",
        effect: { focusSpellId: "protective-ward" },
      },
      {
        id: "school-conjuration",
        name: "Воплощение",
        english: "Conjuration",
        short: "Призыв существ и предметов. Фокус «Усиленный призыв».",
        effect: {},
      },
      {
        id: "school-divination",
        name: "Прорицание",
        english: "Divination",
        short: "Взгляд сквозь время и расстояние. Фокус «Взор прорицателя».",
        effect: {},
      },
      {
        id: "school-enchantment",
        name: "Очарование",
        english: "Enchantment",
        short: "Власть над чужим разумом. Фокус «Чарующие слова».",
        effect: {},
      },
      {
        id: "school-illusion",
        name: "Иллюзия",
        english: "Illusion",
        short: "Образы и морок. Фокус «Искажённая местность».",
        effect: {},
      },
      {
        id: "school-necromancy",
        name: "Некромантия",
        english: "Necromancy",
        short: "Жизнь и смерть. Фокус «Могильный зов».",
        effect: {},
      },
      {
        id: "school-transmutation",
        name: "Превращение",
        english: "Transmutation",
        short: "Изменение свойств вещей. Фокус «Прилив сил».",
        effect: {},
      },
      {
        id: "school-universalism",
        name: "Универсализм",
        english: "Universalism",
        short:
          "Без специализации: фокус «Рука ученика» и свобода в выборе метамагии вместо школьной ячейки.",
        effect: { focusSpellId: "hand-of-the-apprentice" },
      },
    ],
  },
  {
    key: "wizard-thesis",
    className: "волшебник",
    featureName: "Тайный тезис (Arcane Thesis)",
    title: "Тайный тезис",
    prompt: "О чём ваша работа",
    options: [
      {
        id: "thesis-familiar",
        name: "Улучшенная связь с фамильяром",
        english: "Improved Familiar Attunement",
        short:
          "Фамильяр с самого начала и на одну способность больше остальных.",
        effect: {},
      },
      {
        id: "thesis-metamagic",
        name: "Метамагические эксперименты",
        english: "Metamagical Experimentation",
        short: "Дополнительная метамагическая черта, меняемая при подготовке.",
        effect: {},
      },
      {
        id: "thesis-substitution",
        name: "Замена заклинаний",
        english: "Spell Substitution",
        short: "Десять минут — и подготовленное заклинание меняется на другое.",
        effect: {},
      },
      {
        id: "thesis-blending",
        name: "Слияние заклинаний",
        english: "Spell Blending",
        short: "Две ячейки складываются в одну более высокого круга.",
        effect: {},
      },
      {
        id: "thesis-staff",
        name: "Посох-проводник",
        english: "Staff Nexus",
        short: "Свой посох с самого начала, который растёт вместе с вами.",
        effect: {},
      },
    ],
  },
  {
    key: "ranger-edge",
    className: "следопыт",
    featureName: "Охотничий приём (Hunter's Edge)",
    title: "Охотничий приём",
    prompt: "Как вы берёте добычу",
    options: [
      {
        id: "edge-flurry",
        name: "Шквал",
        english: "Flurry",
        short:
          "Штраф за повторные атаки по добыче −3 / −6 вместо −5 / −10 (лёгким оружием −2 / −4).",
        effect: {},
      },
      {
        id: "edge-outwit",
        name: "Смекалка",
        english: "Outwit",
        short:
          "+2 к Запугиванию, Обману, Скрытности и знаниям против добычи и +1 к КД против её атак.",
        effect: {},
      },
      {
        id: "edge-precision",
        name: "Меткость",
        english: "Precision",
        short:
          "Первое попадание по добыче за раунд наносит дополнительно 1к8 точного урона.",
        effect: {},
      },
    ],
  },
  {
    key: "monk-path-1",
    className: "монах",
    featureName: "Путь к совершенству (Path to Perfection)",
    title: "Путь к совершенству",
    prompt: "Какой спасбросок довести до мастера",
    options: [
      {
        id: "path-fortitude",
        name: "Стойкость",
        short: "Стойкость до мастера; успех считается критическим успехом.",
        effect: { saveMaster: "fortitude" },
      },
      {
        id: "path-reflex",
        name: "Ловкость",
        short: "Ловкость до мастера; успех считается критическим успехом.",
        effect: { saveMaster: "reflex" },
      },
      {
        id: "path-will",
        name: "Воля",
        short: "Воля до мастера; успех считается критическим успехом.",
        effect: { saveMaster: "will" },
      },
    ],
  },
  {
    key: "monk-path-2",
    className: "монах",
    featureName: "Второй путь к совершенству (Second Path to Perfection)",
    title: "Второй путь к совершенству",
    prompt: "Какой ещё спасбросок довести до мастера",
    options: [
      {
        id: "path2-fortitude",
        name: "Стойкость",
        short: "Стойкость до мастера; успех считается критическим успехом.",
        effect: { saveMaster: "fortitude" },
      },
      {
        id: "path2-reflex",
        name: "Ловкость",
        short: "Ловкость до мастера; успех считается критическим успехом.",
        effect: { saveMaster: "reflex" },
      },
      {
        id: "path2-will",
        name: "Воля",
        short: "Воля до мастера; успех считается критическим успехом.",
        effect: { saveMaster: "will" },
      },
    ],
  },
  {
    /*
     * Третий путь к совершенству, 15 уровень.
     *
     * Книга не даёт выбрать новый спасбросок: берётся один из тех двух, что уже
     * подняты первым и вторым путём, и доводится до легенды. Поэтому варианты
     * показываются только те, что были выбраны раньше, — отсюда два условия на
     * каждом варианте (первый путь ИЛИ второй).
     */
    key: "monk-path-3",
    className: "монах",
    featureName: "Третий путь к совершенству (Third Path to Perfection)",
    title: "Третий путь к совершенству",
    prompt: "Какой из поднятых спасбросков довести до легенды",
    options: [
      {
        id: "path3-fortitude",
        name: "Стойкость",
        short:
          "Стойкость до легенды: критический провал считается провалом, а при провале против урона вы получаете половину.",
        effect: { saveLegendary: "fortitude" },
        requires: [
          { key: "monk-path-1", options: ["path-fortitude"] },
          { key: "monk-path-2", options: ["path2-fortitude"] },
        ],
      },
      {
        id: "path3-reflex",
        name: "Ловкость",
        short:
          "Ловкость до легенды: критический провал считается провалом, а при провале против урона вы получаете половину.",
        effect: { saveLegendary: "reflex" },
        requires: [
          { key: "monk-path-1", options: ["path-reflex"] },
          { key: "monk-path-2", options: ["path2-reflex"] },
        ],
      },
      {
        id: "path3-will",
        name: "Воля",
        short:
          "Воля до легенды: критический провал считается провалом, а при провале против урона вы получаете половину.",
        effect: { saveLegendary: "will" },
        requires: [
          { key: "monk-path-1", options: ["path-will"] },
          { key: "monk-path-2", options: ["path2-will"] },
        ],
      },
    ],
  },
  {
    /*
     * Божественный союзник чемпиона.
     *
     * Выбор был и раньше, но жил своим кодом в мастере повышения — и не
     * работал: особенность 3 уровня звалась «Благословение преданного», а
     * мастер искал «Божественного союзника», так что чемпион не получал выбора
     * вовсе. Теперь союзник выбирается тем же способом, что муза, доктрина и
     * кровь, и лежит там же.
     */
    key: "champion-divine-ally",
    className: "чемпион",
    featureName: "Божественный союзник (Divine Ally)",
    title: "Божественный союзник",
    prompt: "Кто встанет с вами рядом",
    options: [
      {
        id: "ally-blade",
        name: "Священное оружие",
        english: "Blade Ally",
        short:
          "Оружие получает действие руны свойства — разящей, преданной, скользящей или возвращающей.",
        effect: {},
      },
      {
        id: "ally-shield",
        name: "Священный щит",
        english: "Shield Ally",
        short:
          "Прочность щита растёт на 2, а его хиты и порог поломки — наполовину.",
        effect: {},
      },
      {
        id: "ally-steed",
        name: "Священный скакун",
        english: "Steed Ally",
        short: "Молодой звериный спутник служит вам верховым животным.",
        effect: {},
      },
    ],
  },
  {
    key: "inventor-innovation",
    className: "изобретатель",
    featureName: "Инновация (Innovation)",
    title: "Инновация",
    prompt: "Что вы построили",
    options: [
      {
        id: "innovation-weapon",
        name: "Оружие",
        english: "Weapon",
        short:
          "Своё оружие, которое растёт вместе с вами и чинится после поломки.",
        effect: {},
      },
      {
        id: "innovation-armor",
        name: "Броня",
        english: "Armor",
        short:
          "Свой доспех, который растёт вместе с вами и чинится после поломки.",
        effect: {},
      },
      {
        id: "innovation-construct",
        name: "Конструкт",
        english: "Construct",
        short:
          "Спутник-механизм, который дерётся рядом и растёт вместе с вами.",
        effect: {},
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Модификации изобретателя: список зависит от выбранной инновации      */
/* ------------------------------------------------------------------ */

/**
 * Особенности «Инновация», «Прорывная инновация» и «Революционная инновация»
 * обещают модификацию. До сегодняшнего дня обещание висело в воздухе: списка
 * модификаций в приложении не было, и выбирать было нечего.
 *
 * Варианты помечены зависимостью от `inventor-innovation`: пока инновация не
 * выбрана, список пуст и мастер повышения выбор не показывает, а как только
 * игрок построил броню — под ней появляются модификации брони, и только они.
 */
function modificationChoice(
  key: string,
  featureName: string,
  title: string,
  tier: ModificationTier,
): ClassChoice {
  const options: ClassChoiceOption[] = [];
  for (const [choiceId, kind] of Object.entries(INNOVATION_OF_CHOICE)) {
    for (const mod of modificationsFor(kind, tier)) {
      options.push({
        id: mod.id,
        name: mod.name,
        english: mod.english,
        short: mod.restriction
          ? `${mod.restriction}. ${mod.effect}`
          : mod.effect,
        effect: {},
        // Модификация, привязанная к форме брони, зависит от формы, а не от
        // самой инновации: форму спрашивают только у брони, так что выбранная
        // форма уже означает, что инновация — броня.
        requires: mod.requiresForm
          ? { key: "inventor-armor-form", options: [mod.requiresForm] }
          : { key: "inventor-innovation", options: [choiceId] },
      });
    }
  }
  return {
    key,
    className: "изобретатель",
    featureName,
    title,
    prompt: "Чем вы доработали своё изобретение",
    options,
  };
}

/**
 * Форма брони-инновации.
 *
 * Книга даёт броне два облика с разными числами, и половина модификаций брони
 * работает только с одним из них. Выбор появляется только у того, кто построил
 * броню, — отсюда зависимость от `inventor-innovation`.
 */
const INVENTOR_ARMOR_FORM: ClassChoice = {
  key: "inventor-armor-form",
  className: "изобретатель",
  featureName: "Инновация (Innovation)",
  title: "Форма брони",
  prompt: "Каким получился костюм",
  options: ARMOR_FORMS.map((form) => ({
    id: form.id,
    name: form.name,
    english: form.english,
    short: form.short,
    effect: {},
    requires: { key: "inventor-innovation", options: ["innovation-armor"] },
  })),
};

const INVENTOR_MODIFICATION_CHOICES: ClassChoice[] = [
  INVENTOR_ARMOR_FORM,
  modificationChoice(
    "inventor-modification",
    "Инновация (Innovation)",
    "Начальная модификация",
    "initial",
  ),
  modificationChoice(
    "inventor-modification-breakthrough",
    "Прорывная инновация (Breakthrough Innovation)",
    "Прорывная модификация",
    "breakthrough",
  ),
  modificationChoice(
    "inventor-modification-revolutionary",
    "Революционная инновация (Revolutionary Innovation)",
    "Революционная модификация",
    "revolutionary",
  ),
];

/* ------------------------------------------------------------------ */
/* Выбор группы оружия у воина — собирается из справочника оружия       */
/* ------------------------------------------------------------------ */

/**
 * Группы оружия перечислены в таблице оружия, поэтому список строится из неё:
 * иначе добавленное оружие новой группы не попало бы в выбор воина.
 */
export function weaponGroupChoice(groups: string[]): ClassChoice {
  return {
    key: "fighter-weapon-group",
    className: "воин",
    featureName: "Мастерское владение оружием воина (Fighter Weapon Mastery)",
    title: "Группа оружия",
    prompt: "Какой группой вы владеете как мастер",
    options: groups.map((group) => ({
      id: `weapon-group-${group}`,
      name: group.charAt(0).toUpperCase() + group.slice(1),
      short: `Владение этой группой оружия повышается до мастера.`,
      effect: {
        weaponProficiency: { name: `Группа: ${group}`, rank: "master" as Rank },
      },
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Поиск и применение                                                  */
/* ------------------------------------------------------------------ */

let extraChoices: ClassChoice[] = [];

/** Подмешивает выборы, собранные из других справочников (группы оружия). */
export function registerClassChoices(choices: ClassChoice[]): void {
  extraChoices = choices;
}

export function allClassChoices(): ClassChoice[] {
  return [...CLASS_CHOICES, ...INVENTOR_MODIFICATION_CHOICES, ...extraChoices];
}

/** Выбор, привязанный к конкретной классовой особенности. */
export function choiceForFeature(
  className: string,
  featureName: string,
): ClassChoice | undefined {
  const cls = (className ?? "").toLowerCase();
  return allClassChoices().find(
    (c) => c.className === cls && c.featureName === featureName,
  );
}

/**
 * Все выборы одной особенности. Особенность может нести не один выбор:
 * «Инновация» изобретателя просит выбрать и саму инновацию, и модификацию к
 * ней, и второе зависит от первого.
 */
export function choicesOfFeature(
  className: string,
  featureName: string,
): ClassChoice[] {
  const cls = (className ?? "").toLowerCase();
  return allClassChoices().filter(
    (c) => c.className === cls && c.featureName === featureName,
  );
}

/**
 * Все выборы, которых требуют полученные на этом уровне особенности.
 *
 * `chosen` — уже сделанные выборы: по ним отсеиваются варианты, которые в этой
 * ветке невозможны. Пока инновация не выбрана, список её модификаций пуст, и
 * мастер повышения такой выбор просто не показывает.
 */
export function choicesForFeatures(
  className: string,
  features: { name: string }[],
  chosen: Record<string, string> = {},
): ClassChoice[] {
  const seen = new Set<string>();
  const out: ClassChoice[] = [];
  for (const feature of features) {
    for (const choice of choicesOfFeature(className, feature.name)) {
      if (seen.has(choice.key)) continue;
      seen.add(choice.key);
      const options = choice.options.filter((o) => {
        if (!o.requires) return true;
        const reqs = Array.isArray(o.requires) ? o.requires : [o.requires];
        return reqs.some((r) => r.options.includes(chosen[r.key]));
      });
      out.push(
        options.length === choice.options.length
          ? choice
          : { ...choice, options },
      );
    }
  }
  return out;
}

export function optionById(
  choice: ClassChoice,
  optionId: string | null | undefined,
): ClassChoiceOption | undefined {
  if (!optionId) return undefined;
  return choice.options.find((o) => o.id === optionId);
}

/** Ищет вариант по идентификатору среди всех выборов — для показа на листе. */
export function describeChoice(
  key: string,
  optionId: string,
): { choice: ClassChoice; option: ClassChoiceOption } | undefined {
  const choice = allClassChoices().find((c) => c.key === key);
  if (!choice) return undefined;
  const option = choice.options.find((o) => o.id === optionId);
  return option ? { choice, option } : undefined;
}

/** Сводный эффект от всех сделанных выборов персонажа. */
export function combinedEffects(
  choices: Record<string, string> | undefined,
): ClassChoiceEffect[] {
  if (!choices) return [];
  return Object.entries(choices)
    .map(([key, optionId]) => describeChoice(key, optionId)?.option.effect)
    .filter((e): e is ClassChoiceEffect => e !== undefined);
}

/** Традиция заклинаний, заданная выбором (кровь чародея). */
export function traditionFromChoices(
  choices: Record<string, string> | undefined,
): Tradition | undefined {
  for (const effect of combinedEffects(choices)) {
    if (effect.tradition) return effect.tradition;
  }
  return undefined;
}

/**
 * Человеческая подпись классового выбора: «Муза: Маэстро».
 *
 * Нужна требованиям черт: черта барда может требовать определённой музы, и в
 * карточке это должно читаться словами, а не ключами.
 */
export function classChoiceLabel(key: string, optionIds: string[]): string {
  const choice = CLASS_CHOICES.find((c) => c.key === key);
  if (!choice) return optionIds.join(", ");
  const names = optionIds
    .map((id) => choice.options.find((o) => o.id === id)?.name ?? id)
    .join(" или ");
  return `${choice.title}: ${names}`;
}

/** Что персонаж выбрал по этому ключу, если выбирал. */
export function chosenOption(
  choices: Record<string, string> | undefined,
  key: string,
): string | null {
  const value = choices?.[key];
  return value ? value : null;
}
