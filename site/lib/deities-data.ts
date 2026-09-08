/**
 * Божественные домены и архетипы божеств.
 *
 * Домены — это механика (Open Game Content): список доменов и их фокусных
 * заклинаний сверен со справочником правил. А вот имена богов конкретного
 * сеттинга, их храмы и легенды — это уже собственность издателя, и на экране
 * «Лицензии» прямо сказано, что такого материала в приложении нет.
 *
 * Поэтому вместо чужого пантеона здесь архетипы: «бог войны», «богиня
 * исцеления» и так далее — с доменами, любимым оружием и божественным шрифтом
 * по правилам. Мастер даёт им имена своего мира, а механика остаётся верной.
 */

export interface Domain {
  key: string;
  /** Русское название домена. */
  name: string;
  /** Название в правилах — по нему домен ищут в книге. */
  english: string;
  /** Фокусное заклинание домена. */
  spell: string;
  /** Продвинутое фокусное заклинание (черта «Продвинутый домен»). */
  advanced: string;
}

/**
 * Домены жреца: домен даёт фокусное заклинание, продвинутый — второе.
 *
 * Здесь ровно тридцать семь доменов Core Rulebook (стр. 441) — состав сверен
 * 8 сентября, лишнего нет и ничего не потеряно. Восемнадцать доменов Gods &
 * Magic сознательно не заведены: их фокусных заклинаний нет в нашем списке, и
 * домен без заклинания — пустое обещание.
 */
export const DOMAINS: Domain[] = [
  {
    key: "air",
    name: "Воздух",
    english: "Air",
    spell: "Толкающий порыв (Pushing Gust)",
    advanced: "Развеяться по ветру (Disperse into Air)",
  },
  {
    key: "ambition",
    name: "Амбиции",
    english: "Ambition",
    spell: "Слепые амбиции (Blind Ambition)",
    advanced: "Преимущество соперника (Competitive Edge)",
  },
  {
    key: "cities",
    name: "Города",
    english: "Cities",
    spell: "Лицо в толпе (Face in the Crowd)",
    advanced: "Пульс города (Pulse of the City)",
  },
  {
    key: "confidence",
    name: "Уверенность",
    english: "Confidence",
    spell: "Покров уверенности (Veil of Confidence)",
    advanced: "Ложная гордость (Delusional Pride)",
  },
  {
    key: "creation",
    name: "Созидание",
    english: "Creation",
    spell: "Всплеск искусства (Splash of Art)",
    advanced: "Художественный росчерк (Artistic Flourish)",
  },
  {
    key: "darkness",
    name: "Тьма",
    english: "Darkness",
    spell: "Плащ теней (Cloak of Shadow)",
    advanced: "Затемнённые глаза (Darkened Eyes)",
  },
  {
    key: "death",
    name: "Смерть",
    english: "Death",
    spell: "Зов смерти (Death's Call)",
    advanced: "Искоренить нежить (Eradicate Undeath)",
  },
  {
    key: "destruction",
    name: "Разрушение",
    english: "Destruction",
    spell: "Крик разрушения (Cry of Destruction)",
    advanced: "Аура разрушения (Destructive Aura)",
  },
  {
    key: "dreams",
    name: "Сны",
    english: "Dreams",
    spell: "Сладкий сон (Sweet Dream)",
    advanced: "Зов сновидца (Dreamer's Call)",
  },
  {
    key: "earth",
    name: "Земля",
    english: "Earth",
    spell: "Летящий камень (Hurtling Stone)",
    advanced: "Локальное землетрясение (Localized Quake)",
  },
  {
    key: "family",
    name: "Семья",
    english: "Family",
    spell: "Утешающие слова (Soothing Words)",
    advanced: "Единство (Unity)",
  },
  {
    key: "fate",
    name: "Судьба",
    english: "Fate",
    spell: "Прочесть судьбу (Read Fate)",
    advanced: "Искусить судьбу (Tempt Fate)",
  },
  {
    key: "fire",
    name: "Огонь",
    english: "Fire",
    spell: "Огненный луч (Fire Ray)",
    advanced: "Огненный барьер (Flame Barrier)",
  },
  {
    key: "freedom",
    name: "Свобода",
    english: "Freedom",
    spell: "Беспрепятственный шаг (Unimpeded Stride)",
    advanced: "Слово свободы (Word of Freedom)",
  },
  {
    key: "healing",
    name: "Исцеление",
    english: "Healing",
    spell: "Благословение целителя (Healer's Blessing)",
    advanced: "Отвергнуть смерть (Rebuke Death)",
  },
  {
    key: "indulgence",
    name: "Потворство",
    english: "Indulgence",
    spell: "Пресыщение (Overstuff)",
    advanced: "Пусть идёт своим чередом (Take its Course)",
  },
  {
    key: "knowledge",
    name: "Знание",
    english: "Knowledge",
    spell: "Учёное припоминание (Scholarly Recollection)",
    advanced: "Знай врага (Know the Enemy)",
  },
  {
    key: "luck",
    name: "Удача",
    english: "Luck",
    spell: "Толика удачи (Bit of Luck)",
    advanced: "Счастливый случай (Lucky Break)",
  },
  {
    key: "magic",
    name: "Магия",
    english: "Magic",
    spell: "Сосуд магии (Magic's Vessel)",
    advanced: "Мистический маяк (Mystic Beacon)",
  },
  {
    key: "might",
    name: "Мощь",
    english: "Might",
    spell: "Атлетический рывок (Athletic Rush)",
    advanced: "Несгибаемая мощь (Enduring Might)",
  },
  {
    key: "moon",
    name: "Луна",
    english: "Moon",
    spell: "Лунный луч (Moonbeam)",
    advanced: "Прикосновение луны (Touch of the Moon)",
  },
  {
    key: "nature",
    name: "Природа",
    english: "Nature",
    spell: "Живые тернии (Vibrant Thorns)",
    advanced: "Дары природы (Nature's Bounty)",
  },
  {
    key: "nightmares",
    name: "Кошмары",
    english: "Nightmares",
    spell: "Кошмар наяву (Waking Nightmare)",
    advanced: "Разделённый кошмар (Shared Nightmare)",
  },
  {
    key: "pain",
    name: "Боль",
    english: "Pain",
    spell: "Смаковать укол (Savor the Sting)",
    advanced: "Возмездие болью (Retributive Pain)",
  },
  {
    key: "passion",
    name: "Страсть",
    english: "Passion",
    spell: "Чарующее касание (Charming Touch)",
    advanced: "Пленительное обожание (Captivating Adoration)",
  },
  {
    key: "perfection",
    name: "Совершенство",
    english: "Perfection",
    spell: "Совершенный разум (Perfected Mind)",
    advanced: "Совершенная форма (Perfected Form)",
  },
  {
    key: "protection",
    name: "Защита",
    english: "Protection",
    spell: "Жертва защитника (Protector's Sacrifice)",
    advanced: "Сфера защитника (Protector's Sphere)",
  },
  {
    key: "secrecy",
    name: "Тайна",
    english: "Secrecy",
    spell: "Вынужденная тишина (Forced Quiet)",
    advanced: "Сберечь секрет (Safeguard Secret)",
  },
  {
    key: "sun",
    name: "Солнце",
    english: "Sun",
    spell: "Ослепительная вспышка (Dazzling Flash)",
    advanced: "Светоносность (Positive Luminance)",
  },
  {
    key: "travel",
    name: "Странствия",
    english: "Travel",
    spell: "Лёгкая поступь (Agile Feet)",
    advanced: "Переход путника (Traveler's Transit)",
  },
  {
    key: "trickery",
    name: "Хитрость",
    english: "Trickery",
    spell: "Внезапный сдвиг (Sudden Shift)",
    advanced: "Двойник обманщика (Trickster's Twin)",
  },
  {
    key: "truth",
    name: "Истина",
    english: "Truth",
    spell: "Слово истины (Word of Truth)",
    advanced: "Проблеск истины (Glimpse the Truth)",
  },
  {
    key: "tyranny",
    name: "Тирания",
    english: "Tyranny",
    spell: "Прикосновение покорности (Touch of Obedience)",
    advanced: "Повелительный хлыст (Commanding Lash)",
  },
  {
    key: "undeath",
    name: "Нежить",
    english: "Undeath",
    spell: "Прикосновение нежизни (Touch of Undeath)",
    advanced: "Злокачественное питание (Malignant Sustenance)",
  },
  {
    key: "water",
    name: "Вода",
    english: "Water",
    spell: "Приливная волна (Tidal Surge)",
    advanced: "Ливень (Downpour)",
  },
  {
    key: "wealth",
    name: "Богатство",
    english: "Wealth",
    spell: "Видимость богатства (Appearance of Wealth)",
    advanced: "Драгоценные металлы (Precious Metals)",
  },
  {
    key: "zeal",
    name: "Рвение",
    english: "Zeal",
    spell: "Всплеск оружия (Weapon Surge)",
    advanced: "Рвение к битве (Zeal for Battle)",
  },
];

export function findDomain(key: string): Domain | undefined {
  return DOMAINS.find((d) => d.key === key);
}

/** Божественный шрифт: чем жрец лечит или бьёт по природе своего божества. */
export type DivineFont = "heal" | "harm" | "both";

export const DIVINE_FONT_LABEL: Record<DivineFont, string> = {
  heal: "Излечение",
  harm: "Вред",
  both: "Излечение или Вред",
};

/**
 * Дескриптор божества: доброе, злое или ни то ни другое.
 *
 * Нужен не для настроения, а для правил. Часть черт спрашивает про него
 * прямо: «Освящение воды» требует «good or evil deity» — у нейтрального
 * божества святой воды не выйдет, потому что освящать нечем.
 */
export type DeitySanctity = "good" | "evil" | "neutral";

export const SANCTITY_LABEL: Record<DeitySanctity, string> = {
  good: "доброе",
  evil: "злое",
  neutral: "нейтральное",
};

export interface DeityArchetype {
  slug: string;
  /** Обозначение роли, а не имя: имя даёт мастер своего мира. */
  name: string;
  /** Чем ведает божество — одна строка для игрока. */
  portfolio: string;
  domains: string[];
  favoredWeapon: string;
  font: DivineFont;
  /**
   * Дескриптор. У архетипов он наш, а не книжный: имён чужого пантеона в
   * приложении нет, значит и его мировоззрений тоже. Расставлен по описанию
   * архетипа, чтобы требования черт можно было проверить по листу.
   */
  sanctity: DeitySanctity;
  /** Навык, которому покровительствует божество. */
  skill: string;
  description: string;
}

/**
 * Архетипы божеств: механическая часть без сеттинга. Каждый — готовый набор
 * доменов, любимого оружия и шрифта, к которому мастер приписывает имя,
 * храмы и легенды своего мира.
 */
export const DEITY_ARCHETYPES: DeityArchetype[] = [
  {
    slug: "war",
    name: "Покровитель войны",
    portfolio: "Битва, доблесть, воинская честь",
    domains: ["zeal", "might", "destruction", "confidence"],
    favoredWeapon: "Длинный меч",
    font: "harm",
    sanctity: "neutral",
    skill: "Атлетика",
    description:
      "Божество сражений: чтит стойкость в строю и честный поединок, не терпит вероломного удара в спину. Жрецы такого покровителя идут в бой первыми и лечат ровно столько, чтобы товарищ снова встал в строй.",
  },
  {
    slug: "healing",
    name: "Покровительница исцеления",
    portfolio: "Милосердие, врачевание, защита слабых",
    domains: ["healing", "protection", "family", "sun"],
    favoredWeapon: "Булава",
    font: "heal",
    sanctity: "good",
    skill: "Медицина",
    description:
      "Божество милосердия: раненый враг для его жрецов такой же раненый. Храмы служат лечебницами, а служители умеют вытаскивать с того света и словом, и травой.",
  },
  {
    slug: "knowledge",
    name: "Хранитель знания",
    portfolio: "Книги, память, тайное учение",
    domains: ["knowledge", "truth", "magic", "secrecy"],
    favoredWeapon: "Посох",
    font: "heal",
    sanctity: "neutral",
    skill: "Аркана",
    description:
      "Божество памяти и книг. Его служители ведут летописи, спорят о толкованиях и охраняют то знание, которое лучше не выпускать наружу.",
  },
  {
    slug: "nature",
    name: "Владыка дикой природы",
    portfolio: "Звери, чащи, круговорот жизни",
    domains: ["nature", "earth", "healing", "travel"],
    favoredWeapon: "Боевой топор",
    font: "heal",
    sanctity: "neutral",
    skill: "Природа",
    description:
      "Божество дикого мира. Не различает добро и зло так, как их различают в городах: волк, задравший овцу, для него не злодей. Служители следят, чтобы люди брали у леса не больше, чем он готов дать.",
  },
  {
    slug: "sun",
    name: "Владычица солнца",
    portfolio: "Свет, рассвет, изгнание нежити",
    domains: ["sun", "fire", "truth", "healing"],
    favoredWeapon: "Ятаган",
    font: "heal",
    sanctity: "good",
    skill: "Дипломатия",
    description:
      "Божество света и второго шанса. Даёт врагу возможность сложить оружие — и не даёт третьей попытки. Нежить его жрецы жгут без переговоров.",
  },
  {
    slug: "death",
    name: "Страж порога",
    portfolio: "Смерть, посмертие, покой умерших",
    domains: ["death", "fate", "undeath", "secrecy"],
    favoredWeapon: "Коса",
    font: "both",
    sanctity: "neutral",
    skill: "Религия",
    description:
      "Божество последнего перехода. Не злое: смерть для него порядок, а не жестокость. Поднятие мертвецов такие жрецы считают осквернением — или, если божество мрачнее, единственно верным продолжением.",
  },
  {
    slug: "trickery",
    name: "Покровитель плутов",
    portfolio: "Хитрость, воровство, удача наглых",
    domains: ["trickery", "luck", "darkness", "passion"],
    favoredWeapon: "Кинжал",
    font: "heal",
    sanctity: "neutral",
    skill: "Обман",
    description:
      "Божество ловкой руки и вовремя сказанной лжи. Его храмы редко стоят открыто, а служители чаще всего выглядят кем угодно, только не жрецами.",
  },
  {
    slug: "storm",
    name: "Владыка бури",
    portfolio: "Море, гроза, ветер",
    domains: ["air", "water", "destruction", "travel"],
    favoredWeapon: "Трезубец",
    font: "harm",
    sanctity: "neutral",
    skill: "Выживание",
    description:
      "Божество непогоды. Мореходы приносят ему дары не из любви, а из расчёта. Жрецы читают небо лучше любого штурмана и не прощают тех, кто вышел в море пьяным.",
  },
  {
    slug: "forge",
    name: "Мастер горна",
    portfolio: "Ремесло, огонь кузни, честный труд",
    domains: ["creation", "fire", "earth", "might"],
    favoredWeapon: "Боевой молот",
    font: "heal",
    sanctity: "good",
    skill: "Ремесло",
    description:
      "Божество работы руками. Ценит вещь, сделанную хорошо, и презирает халтуру сильнее, чем злодейство. Храм такого божества — всегда действующая кузница.",
  },
  {
    slug: "tyrant",
    name: "Тиран",
    portfolio: "Власть, порядок железной рукой, покорность",
    domains: ["tyranny", "zeal", "confidence", "pain"],
    favoredWeapon: "Скимитар",
    font: "harm",
    sanctity: "evil",
    skill: "Запугивание",
    description:
      "Божество власти как таковой. Порядок для него ценнее справедливости, а покорность — высшая добродетель. Такие культы бывают государственной религией и подпольной сектой в равной мере.",
  },
  {
    slug: "freedom",
    name: "Покровительница вольных",
    portfolio: "Свобода, дороги, разрушенные оковы",
    domains: ["freedom", "travel", "luck", "cities"],
    favoredWeapon: "Рапира",
    font: "heal",
    sanctity: "good",
    skill: "Акробатика",
    description:
      "Божество тех, кто не хочет быть чьим-то. Освобождение раба для его жрецов — обряд, а не благодеяние. С законниками у таких храмов отношения сложные.",
  },
  {
    slug: "dreams",
    name: "Ткач снов",
    portfolio: "Сны, пророчества, безумие",
    domains: ["dreams", "nightmares", "fate", "moon"],
    favoredWeapon: "Праща",
    font: "both",
    sanctity: "neutral",
    skill: "Оккультизм",
    description:
      "Божество ночной стороны разума. Его пророчества сбываются, но никогда так, как их поняли. Служители спят больше, чем бодрствуют, и записывают увиденное сразу, пока не забылось.",
  },
];

/**
 * Найти архетип по тому, что игрок написал в поле «Божество».
 *
 * Поле свободное: там может стоять имя божества своего мира («Аврелий
 * Светоносный»), и тогда мы про него ничего не знаем — так и отвечаем. Но
 * если написано название архетипа, требования черт можно проверить
 * по-настоящему, а не описывать словами.
 */
export function findDeityByName(
  raw: string | null | undefined,
): DeityArchetype | undefined {
  if (!raw) return undefined;
  const text = raw.trim().toLowerCase().replace(/ё/g, "е");
  if (!text) return undefined;
  return DEITY_ARCHETYPES.find(
    (d) =>
      d.slug === text ||
      d.name.toLowerCase().replace(/ё/g, "е") === text,
  );
}

export function findDeityArchetype(slug: string): DeityArchetype | undefined {
  return DEITY_ARCHETYPES.find((d) => d.slug === slug);
}

/** Домены архетипа в виде готовых записей — для карточки и справочника. */
export function domainsOf(archetype: DeityArchetype): Domain[] {
  return archetype.domains
    .map((key) => findDomain(key))
    .filter((d): d is Domain => d !== undefined);
}
