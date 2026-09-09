/**
 * Врождённые заклинания, которые дают черты.
 *
 * Расовая черта пишет: «раз в день вы можете сотворять „Святилище“ как
 * врождённое божественное заклинание 1 круга». До сих пор это было только
 * текстом: игрок читал его и считал использования на бумажке, потому что в
 * приложении такому заклинанию некуда лечь. Модель врождённых заклинаний в
 * `lib/spellcasting.ts` была написана и покрыта тестами, но ни хранилища, ни
 * экрана у неё не было.
 *
 * Здесь стоит разбор того, что каждая черта даёт: название, круг, традиция и
 * сколько раз в день. **Ничего не выдумано**: всё переписано из текста самой
 * черты (`lib/feats-data.ts`), а те тексты выверены по книге отдельными
 * заходами. Где книга даёт выбор («выберите один заговор из первородного
 * списка»), выбор так и записан выбором — приложение спрашивает игрока, а не
 * решает за него.
 *
 * Список заклинаний приложения — выборка (128 записей), и большинства этих
 * заклинаний в ней нет. Поэтому врождённое заклинание хранится названием, а не
 * ссылкой: имя взято из выверенного текста черты, и это честнее, чем ссылка на
 * запись, которой не существует. Если заклинание в наборе есть, экран покажет
 * ссылку на его карточку.
 */

export type InnateTradition = "arcane" | "divine" | "occult" | "primal";

export interface InnateGrant {
  /** Название заклинания по-русски — как в тексте черты. */
  name: string;
  /** Английское название, если черта его называет. */
  englishName?: string;
  /**
   * Круг заклинания. Не задан там, где черта его не называет или он растёт с
   * уровнем («рангом на 1 ниже вашего высшего»).
   */
  rank?: number;
  /** Традиция. Не задана, если черта говорит «по традиции ваших черт». */
  tradition?: InnateTradition;
  /** Сколько раз в период. Не задано — по желанию, без счёта. */
  perPeriod?: number;
  /** Период счёта: по умолчанию день. */
  period?: "day" | "week";
  /**
   * Заклинание выбирает игрок. Строка — из чего выбирать, слово в слово по
   * черте; приложение хранит выбранное, но не решает за игрока.
   */
  choose?: string;
  /** Оговорка из книги: «только на себя», «в пределах территории». */
  note?: string;
}

/**
 * Черта → что она даёт. Черты, которые про врождённые заклинания упоминают, но
 * ничего не дают, сюда не входят: «Живительная магия» срабатывает реакцией на
 * чужое врождённое, «Дьявол на виду» врождённые запрещает в своём облике, а
 * «Родовой маг» переносит уже полученные в репертуар.
 */
export const FEAT_INNATE_SPELLS: Record<string, InnateGrant[]> = {
  /* --- лешие --- */
  "bark-and-tendril": [
    { name: "Кора", englishName: "barkskin", rank: 2, tradition: "primal", perPeriod: 1 },
    { name: "Опутывание", englishName: "entangle", rank: 2, tradition: "primal", perPeriod: 1 },
  ],
  "grown-of-oak": [
    {
      name: "Дубовая стойкость",
      tradition: "primal",
      note: "рангом на 1 ниже вашего высшего; на вас и фамильяра-лешего в 30 футах",
    },
  ],

  /* --- аазимары --- */
  "extraplanar-supplication-aasimar": [
    { name: "Благословение", rank: 1, tradition: "divine", perPeriod: 1 },
  ],
  "tranquil-sanctuary-aasimar": [
    { name: "Святилище", englishName: "sanctuary", rank: 1, tradition: "divine", perPeriod: 1 },
  ],
  "angelic-magic-aasimar": [
    { name: "Облик гуманоида", englishName: "humanoid form", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Снятие страха", englishName: "remove fear", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "archon-magic-aasimar": [
    { name: "Вечное пламя", englishName: "continual flame", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Защита другого", englishName: "shield other", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "azata-magic-aasimar": [
    { name: "Блестящая пыль", englishName: "glitterdust", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Снятие паралича", englishName: "remove paralysis", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "celestial-mercy-aasimar": [
    {
      name: "Заклинание милости",
      rank: 4,
      tradition: "divine",
      perPeriod: 2,
      choose: "«Снятие проклятия», «Снятие болезни» или «Нейтрализация яда» — каждый раз заново",
    },
  ],
  "summon-nephilim-kin-aasimar": [
    {
      name: "Призыв небожителя",
      rank: 5,
      tradition: "divine",
      perPeriod: 1,
      note: "призванное существо той же категории, что и ваше происхождение",
    },
  ],
  "divine-declaration-aasimar": [
    {
      name: "Божественный указ",
      rank: 7,
      tradition: "divine",
      perPeriod: 1,
      note: "мировоззрение заклинания — добро",
    },
  ],

  /* --- тифлинги --- */
  "extraplanar-supplication-tiefling": [
    { name: "Погибель", englishName: "bane", rank: 1, tradition: "divine", perPeriod: 1 },
  ],
  "devilish-wiles-tiefling": [
    { name: "Очарование", englishName: "charm", rank: 1, tradition: "divine", perPeriod: 1 },
  ],
  "daemon-magic-tiefling": [
    { name: "Похоронный звон", englishName: "death knell", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Ложная живучесть", englishName: "false life", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "demon-magic-tiefling": [
    { name: "Паранойя", englishName: "paranoia", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Разбитие", englishName: "shatter", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "devil-magic-tiefling": [
    { name: "Невидимость", englishName: "invisibility", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Отвод глаз", englishName: "misdirection", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "qlippoth-magic-tiefling": [
    { name: "Размытие", englishName: "blur", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Тишина", englishName: "silence", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "rakshasa-magic-tiefling": [
    { name: "Облик гуманоида", englishName: "humanoid form", rank: 2, tradition: "divine", perPeriod: 1 },
    { name: "Иллюзорное существо", englishName: "illusory creature", rank: 2, tradition: "divine", perPeriod: 1 },
  ],
  "velstrac-magic-tiefling": [
    {
      name: "Телекинетический манёвр",
      englishName: "telekinetic maneuver",
      rank: 2,
      tradition: "divine",
      perPeriod: 1,
      note: "вместо обычного вида появляются теневые цепи",
    },
    {
      name: "Паутина",
      englishName: "web",
      rank: 2,
      tradition: "divine",
      perPeriod: 1,
      note: "вместо обычного вида появляются теневые цепи",
    },
  ],
  "slip-sideways-tiefling": [
    { name: "Перемещение", rank: 5, tradition: "divine", perPeriod: 1 },
  ],
  "summon-nephilim-kin-tiefling": [
    {
      name: "Призыв исчадия",
      englishName: "summon fiend",
      rank: 5,
      tradition: "divine",
      perPeriod: 1,
      note: "призванное исчадие того же рода, что и ваше происхождение",
    },
  ],
  "divine-declaration-tiefling": [
    {
      name: "Божественный указ",
      rank: 7,
      tradition: "divine",
      perPeriod: 1,
      note: "мировоззрение заклинания — зло",
    },
  ],
  "final-form-tiefling": [
    { name: "Леденящая тьма", rank: 6, tradition: "divine", perPeriod: 1, note: "только в последней форме" },
    { name: "Огненный шар", rank: 6, tradition: "divine", perPeriod: 1, note: "только в последней форме" },
    { name: "Молния", rank: 6, tradition: "divine", perPeriod: 1, note: "только в последней форме" },
  ],

  /* --- гномы --- */
  "first-world-magic": [
    { rank: 0, tradition: "primal", name: "Заговор Первого мира", choose: "один заговор из первородного списка" },
  ],
  "cautious-curiosity": [
    { name: "Магическая маскировка", rank: 2, perPeriod: 1, note: "традиция по вашим гномьим чертам; только на себя" },
    { name: "Тишина", rank: 2, perPeriod: 1, note: "традиция по вашим гномьим чертам; только на себя" },
  ],
  "first-world-adept": [
    { name: "Невидимость", rank: 2, tradition: "primal", perPeriod: 1 },
    { name: "Разоблачающий свет", rank: 2, tradition: "primal", perPeriod: 1 },
  ],
  "homeward-bound": [
    {
      name: "Межпланарная телепортация",
      tradition: "primal",
      perPeriod: 2,
      period: "week",
      note: "только между Первым миром и Вселенной; фокусом служите вы сами",
    },
  ],
  "fade-away": [
    { name: "Невидимость", rank: 2, tradition: "occult", perPeriod: 1, note: "только на себя" },
    { name: "Магическая маскировка", rank: 2, tradition: "occult", perPeriod: 1, note: "только на себя" },
  ],

  /* --- полурослики и люди --- */
  "heroes-call": [
    { name: "Героизм", rank: 3, tradition: "occult", perPeriod: 1 },
  ],
  "unhampered-passage": [
    { name: "Свобода движения", tradition: "primal", perPeriod: 1, note: "только на себя" },
  ],
  "irriseni-ice-witch": [
    { name: "Стена льда", rank: 5, tradition: "arcane", perPeriod: 1 },
  ],
  "shadow-pact": [
    {
      name: "Творение",
      rank: 5,
      tradition: "divine",
      note: "сколько угодно, но объект один за раз; на ярком свету заклинание кончается",
    },
  ],
  "mask-of-power": [
    {
      name: "Заклинание маски",
      rank: 1,
      perPeriod: 1,
      choose: "«Страх», «Фантомная боль» или «Верный удар» — при ежедневной подготовке",
      note: "традиция маски; нужно носить маску",
    },
  ],
  "shory-aeromancer": [
    { name: "Полёт", rank: 4, tradition: "arcane", perPeriod: 1, note: "только на себя" },
  ],
  "arcane-sense": [
    {
      name: "Обнаружение магии",
      rank: 1,
      tradition: "arcane",
      note: "мастер в Магии — 3 круг, легенда — 4",
    },
  ],

  /* --- дварфы --- */
  "stonewalker": [
    { name: "Единение с камнем", rank: 3, tradition: "divine", perPeriod: 1 },
  ],
  "stonegate": [
    {
      name: "Магический проход",
      rank: 7,
      tradition: "divine",
      perPeriod: 1,
      note: "только сквозь земляные и каменные преграды",
    },
  ],

  /* --- драконья кровь и татуировки --- */
  "dracomancer": [
    { rank: 1, tradition: "arcane", perPeriod: 1, name: "Заклинание дракона, 1 круг", choose: "заклинание 1 круга из списка заклинателя-дракона вашего образца" },
    { rank: 2, tradition: "arcane", perPeriod: 1, name: "Заклинание дракона, 2 круг", choose: "заклинание 2 круга из списка заклинателя-дракона вашего образца" },
  ],
  "elite-dracomancer": [
    { rank: 3, tradition: "arcane", perPeriod: 1, name: "Заклинание дракона, 3 круг", choose: "заклинание 3 круга из списка заклинателя-дракона вашего образца" },
    { rank: 4, tradition: "arcane", perPeriod: 1, name: "Заклинание дракона, 4 круг", choose: "заклинание 4 круга из списка заклинателя-дракона вашего образца" },
  ],
  "dragon-prince": [
    {
      name: "Драконье дыхание",
      tradition: "arcane",
      perPeriod: 1,
      note: "тип энергии — как у «Драконьего плевка»; усиливается с 12 уровня и каждые 3 далее",
    },
  ],
  "dragon-spit": [
    {
      rank: 0,
      tradition: "arcane",
      name: "Заговор драконьего плевка",
      choose: "«Кислотный плевок», «Электродуга», «Порождение пламени» или «Луч холода»",
      note: "энергия исходит у вас изо рта",
    },
  ],
  "arcane-tattoos": [
    {
      rank: 0,
      tradition: "arcane",
      name: "Заговор школы",
      choose: "заговор школы, выбранной чертой (ограждение, вызов, очарование, воплощение, иллюзия, некромантия или преобразование)",
    },
  ],
  "ornate-tattoo": [
    { rank: 1, tradition: "arcane", perPeriod: 1, name: "Заклинание татуировки, 1 круг", choose: "арканное заклинание 1 круга из школы ваших «Арканных татуировок»" },
  ],
  "virtue-forged-tattoos": [
    { rank: 3, tradition: "arcane", perPeriod: 1, name: "Заклинание татуировки, 3 круг", choose: "арканное заклинание 3 круга из школы ваших «Арканных татуировок»" },
  ],

  /* --- эльфы и полуэльфы: два одинаковых набора, по черте на каждый народ --- */
  "elemental-wrath-elf": [
    { name: "Кислотный плевок", rank: 0, tradition: "primal", choose: "тип урона: кислота, холод, электричество или огонь", note: "только словесные компоненты" },
  ],
  "elemental-wrath-half-elf": [
    { name: "Кислотный плевок", rank: 0, tradition: "primal", choose: "тип урона: кислота, холод, электричество или огонь", note: "только словесные компоненты" },
  ],
  "otherworldly-magic-elf": [
    { rank: 0, tradition: "arcane", name: "Арканный заговор", choose: "один заговор из арканного списка" },
  ],
  "otherworldly-magic-half-elf": [
    { rank: 0, tradition: "arcane", name: "Арканный заговор", choose: "один заговор из арканного списка" },
  ],
  "wildborn-magic-elf": [
    { rank: 0, tradition: "primal", name: "Первородный заговор", choose: "один заговор из первородного списка" },
  ],
  "wildborn-magic-half-elf": [
    { rank: 0, tradition: "primal", name: "Первородный заговор", choose: "один заговор из первородного списка" },
  ],
  "wildborn-adept-elf": [
    { name: "Пляшущие огни", englishName: "dancing lights", rank: 0, tradition: "primal" },
    { name: "Разрушение нежити", englishName: "disrupt undead", rank: 0, tradition: "primal" },
    { name: "Спутывающая нога", englishName: "tanglefoot", rank: 0, tradition: "primal" },
  ],
  "wildborn-adept-half-elf": [
    { name: "Танцующие огни", englishName: "dancing lights", rank: 0, tradition: "primal" },
    { name: "Разрушение нежити", englishName: "disrupt undead", rank: 0, tradition: "primal" },
    { name: "Путы", englishName: "tanglefoot", rank: 0, tradition: "primal" },
  ],
  "share-thoughts-elf": [
    { name: "Мыслесвязь", tradition: "occult", perPeriod: 1, note: "только на эльфов и полуэльфов" },
  ],
  "share-thoughts-half-elf": [
    { name: "Мыслесвязь", tradition: "occult", perPeriod: 1, note: "только на эльфов и полуэльфов" },
  ],
  "sense-thoughts-elf": [
    { name: "Чтение мыслей", tradition: "occult", perPeriod: 1 },
  ],
  "sense-thoughts-half-elf": [
    { name: "Чтение мыслей", tradition: "occult", perPeriod: 1 },
  ],
  "brightness-seeker-elf": [
    { name: "Предзнаменование", englishName: "augury", tradition: "divine", perPeriod: 1, note: "нужны 10 минут изучения окрестностей" },
  ],
  "brightness-seeker-half-elf": [
    { name: "Предзнаменование", englishName: "augury", tradition: "divine", perPeriod: 1, note: "нужны 10 минут изучения окрестностей" },
  ],
  "otherworldly-acumen-elf": [
    { rank: 2, perPeriod: 1, name: "Заклинание проницательности", choose: "обычное заклинание 2 круга той же традиции, что и врождённое от другой эльфийской черты", note: "сменить можно за 1 день простоя" },
  ],
  "otherworldly-acumen-half-elf": [
    { rank: 2, perPeriod: 1, name: "Заклинание проницательности", choose: "обычное заклинание 2 круга той же традиции, что и врождённое от другой эльфийской черты", note: "сменить можно за 1 день простоя" },
  ],

  /* --- классовые --- */
  "storytellers-mask-wizard": [
    { name: "Предвидение", perPeriod: 1, note: "длительность 10 минут" },
  ],
  "storytellers-mask-druid": [
    { name: "Предвидение", perPeriod: 1, note: "длительность 10 минут" },
  ],
  "avatars-audience": [
    { name: "Межпланарная телепортация", perPeriod: 1, note: "только в область вашего божества" },
  ],
  "sacral-lord": [
    { name: "Обнаружение магии", rank: 0, tradition: "divine", note: "в пределах вашей территории" },
    { name: "Наставление", rank: 0, tradition: "divine", note: "в пределах вашей территории" },
    { name: "Печать", rank: 0, tradition: "divine", note: "в пределах вашей территории" },
  ],
  "sacral-monarch": [
    { name: "Изгнание", tradition: "divine", perPeriod: 1, note: "в пределах вашей территории" },
    { name: "Неотвратимое бедствие", tradition: "divine", perPeriod: 1, note: "в пределах вашей территории" },
  ],
};

/** Идентификатор записи: черта плюс номер её заклинания. */
export function innateId(featId: string, index: number): string {
  return `${featId}#${index}`;
}

export interface DerivedInnate extends InnateGrant {
  id: string;
  featId: string;
}

/** Все врождённые заклинания, которые дают выбранные черты. */
export function innateGrantsForFeats(feats: string[] | undefined): DerivedInnate[] {
  const out: DerivedInnate[] = [];
  for (const featId of feats ?? []) {
    const grants = FEAT_INNATE_SPELLS[featId];
    if (!grants) continue;
    grants.forEach((grant, i) => {
      out.push({ ...grant, id: innateId(featId, i), featId });
    });
  }
  return out;
}
