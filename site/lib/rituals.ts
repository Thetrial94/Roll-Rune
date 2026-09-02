/**
 * Ритуалы Pathfinder 2e.
 *
 * Ритуал — не заклинание. Он не занимает ячейку, не привязан к традиции и не
 * требует быть заклинателем вовсе: воин с экспертной Религией может провести
 * «Покаяние», а следопыт с Природой — «Рост растений». Вместо сотворения тут
 * навык и проверка, вместо действий — часы и дни, а вместо цены в ячейках —
 * настоящая цена в золоте и вспомогательные заклинатели, которых надо где-то
 * взять.
 *
 * Поэтому ритуалы лежат отдельно от `magic-spells.ts` и выведены на свой
 * экран: смешивать их со списком подготовки значило бы соврать о правилах.
 *
 * Записи сверены со справочником pf2.ru (legacy-страницы): круг, время,
 * стоимость, основная и вспомогательные проверки, число помощников, дистанция,
 * область, цель и длительность взяты оттуда. Где в книге поля нет, поле
 * пустое — выдуманное значение играется как настоящее, а пустое видно.
 */

/** Ранг владения навыком, нужный для основной проверки. */
export type RitualRank = "обученный" | "экспертный" | "мастерский" | "легендарный";

export interface Ritual {
  id: string;
  name: string;
  /** Английское название — по нему ритуал ищут в книге. */
  englishName: string;
  /** Круг ритуала, 1..10. */
  rank: number;
  traits: string[];
  /** Сколько занимает проведение: «1 день», «4 часа», «1 час». */
  castingTime: string;
  /** Что тратится. Пусто — в книге стоимости нет. */
  cost?: string;
  /** Навыки, любым из которых можно вести ритуал. */
  primarySkills: string[];
  /** Ранг владения для основной проверки. */
  primaryRank: RitualRank;
  /** Сколько нужно помощников. 0 — ритуал проводится в одиночку. */
  secondaryCasters: number;
  /** Чем проверяются помощники. */
  secondaryChecks: string[];
  range?: string;
  area?: string;
  targets?: string;
  duration?: string;
  short: string;
  /** Что происходит при провале — самое важное, что стоит знать заранее. */
  failure?: string;
}

export const RITUALS: Ritual[] = [
  {
    id: "animate-object",
    name: "Оживление объекта",
    englishName: "Animate Object",
    rank: 2,
    traits: ["необычный", "ритуал"],
    castingTime: "1 день",
    cost: "редкие масла по таблице 7-1 — от 15 зм за существо низшего уровня",
    primarySkills: ["Мистицизм"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["Ремесло"],
    range: "10 футов",
    targets: "один предмет",
    duration: "постоянная",
    short:
      "Предмет становится живым существом соответствующего типа и уровня и служит вам.",
    failure: "Предмет остаётся предметом, а потраченные масла пропадают.",
  },
  {
    id: "consecrate",
    name: "Освящение",
    englishName: "Consecrate",
    rank: 2,
    traits: ["ритуал"],
    castingTime: "3 дня",
    cost: "редкие благовония и подношения на 20 зм за круг ритуала",
    primarySkills: ["Религия"],
    primaryRank: "обученный",
    secondaryCasters: 2,
    secondaryChecks: ["Ремесло", "Исполнение"],
    range: "40 футов",
    area: "взрыв 40 футов вокруг алтаря или святыни",
    duration: "1 год",
    short:
      "Место освящается: последователям божества +1 к атакам, навыкам, Вниманию и испытаниям, врагам −1.",
  },
  {
    id: "create-undead",
    name: "Создание нежити",
    englishName: "Create Undead",
    rank: 2,
    traits: ["необычный", "злой", "некромантия", "ритуал"],
    castingTime: "1 день",
    cost: "чёрный оникс по таблице 7-1 — от 15 зм за нежить низшего уровня",
    primarySkills: ["Мистицизм", "Оккультизм", "Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["Религия"],
    range: "10 футов",
    targets: "один труп",
    duration: "постоянная",
    short:
      "Труп поднимается нежитью; если её уровень ниже вашего на четыре и больше, она становится подручным.",
    failure:
      "При критическом провале нежить всё-таки встаёт — и первым делом бросается на вас.",
  },
  {
    id: "inveigle",
    name: "Обольщение",
    englishName: "Inveigle",
    rank: 2,
    traits: ["необычный", "очарование", "ментальный", "ритуал"],
    castingTime: "1 день",
    cost: "редкие масла на 10 зм за уровень цели",
    primarySkills: ["Мистицизм", "Оккультизм", "Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 0,
    secondaryChecks: [],
    range: "10 футов",
    targets: "одно существо уровнем не выше удвоенного круга ритуала",
    duration: "1 год",
    short:
      "Цель видит в вас надёжного друга и считает ваши предложения разумными.",
  },
  {
    id: "geas",
    name: "Гейс",
    englishName: "Geas",
    rank: 3,
    traits: ["необычный", "очарование", "ментальный", "ритуал"],
    castingTime: "1 день",
    primarySkills: ["Мистицизм", "Оккультизм", "Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["Общество", "Знание"],
    range: "10 футов",
    targets: "одно существо уровнем не выше удвоенного круга ритуала",
    duration: "зависит от согласия цели",
    short:
      "Магическое обязательство: цель обязана что-то делать или чего-то не делать, иначе её мутит всё сильнее.",
  },
  {
    id: "reincarnate",
    name: "Реинкарнация",
    englishName: "Reincarnate",
    rank: 3,
    traits: ["необычный", "некромантия", "ритуал"],
    castingTime: "4 часа",
    cost: "редкие травы на 25 зм за уровень цели, не меньше 25 зм",
    primarySkills: ["Природа"],
    primaryRank: "экспертный",
    secondaryCasters: 2,
    secondaryChecks: ["Оккультизм", "Религия"],
    range: "10 футов",
    targets: "один труп существа 8 уровня или ниже",
    duration: "постоянная",
    short:
      "Душа возвращается в новое тело — случайного народа, не того, в котором жила.",
  },
  {
    id: "atone",
    name: "Покаяние",
    englishName: "Atone",
    rank: 4,
    traits: ["необычный", "ритуал"],
    castingTime: "1 день",
    cost: "редкие благовония и подношения на 20 зм за уровень цели",
    primarySkills: ["Природа", "Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["тот же навык, что и в основной проверке"],
    range: "10 футов",
    targets:
      "другое существо 8 уровня или ниже, чтящее ваше божество или ваше учение",
    duration: "по описанию",
    short:
      "Отступник искупает вину: наложенные за неё кары снимаются, а покровитель принимает его обратно.",
  },
  {
    id: "blight",
    name: "Увядание",
    englishName: "Blight",
    rank: 4,
    traits: ["необычный", "злой", "некромантия", "ритуал"],
    castingTime: "1 день",
    primarySkills: ["Природа"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["Выживание"],
    area: "круг радиусом полмили с центром на вас",
    duration: "1 год",
    short:
      "Растения вокруг вянут: урожай в округе падает вдвое, а при критическом успехе гибнет весь.",
  },
  {
    id: "plant-growth",
    name: "Рост растений",
    englishName: "Plant Growth",
    rank: 4,
    traits: ["ритуал"],
    castingTime: "1 день",
    primarySkills: ["Природа"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["Знание", "Выживание"],
    area: "круг радиусом полмили с центром на вас",
    duration: "1 год",
    short: "Растения крепнут и плодоносят: урожай в округе растёт на год вперёд.",
  },
  {
    id: "rest-eternal",
    name: "Вечный покой",
    englishName: "Rest Eternal",
    rank: 4,
    traits: ["необычный", "некромантия", "ритуал"],
    castingTime: "1 день",
    cost: "редкие бальзамические масла на 25 зм за уровень цели, не меньше 25 зм",
    primarySkills: ["Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 2,
    secondaryChecks: ["Оккультизм", "Религия"],
    range: "20 футов",
    targets: "одно мёртвое существо",
    duration: "постоянная",
    short:
      "Дух запирается в загробном мире: его не вызвать, не воскресить и не поднять нежитью.",
  },
  {
    id: "call-spirit",
    name: "Вызов духа",
    englishName: "Call Spirit",
    rank: 5,
    traits: ["необычный", "некромантия", "ритуал"],
    castingTime: "1 час",
    cost: "редкие свечи и благовония на 50 зм",
    primarySkills: ["Оккультизм", "Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 1,
    secondaryChecks: ["Оккультизм или Религия — тот навык, что не в основной проверке"],
    targets: "дух умершего существа",
    duration: "до 10 минут",
    short:
      "Дух приходит и отвечает на вопросы — но может промолчать или солгать, если при жизни не любил вас.",
  },
  {
    id: "planar-ally",
    name: "Потусторонний союзник",
    englishName: "Planar Ally",
    rank: 5,
    traits: ["необычный", "вызов", "ритуал"],
    castingTime: "1 день",
    cost: "редкие благовония и подношения на 2 зм за круг ритуала и уровень цели",
    primarySkills: ["Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 2,
    secondaryChecks: ["Дипломатия"],
    targets:
      "служитель вашего божества уровнем не выше удвоенного круга ритуала",
    duration: "по договорённости",
    short:
      "Божество присылает служителя; о службе с ним договариваются, и он ждёт платы.",
  },
  {
    id: "resurrect",
    name: "Воскрешение",
    englishName: "Resurrect",
    rank: 5,
    traits: ["необычный", "лечение", "некромантия", "ритуал"],
    castingTime: "1 день",
    cost: "алмазы на 75 зм за уровень цели",
    primarySkills: ["Религия"],
    primaryRank: "экспертный",
    secondaryCasters: 2,
    secondaryChecks: ["Медицина", "Общество"],
    range: "10 футов",
    targets: "один труп существа 10 уровня или ниже",
    duration: "постоянная",
    short:
      "Мёртвый возвращается: при успехе — с 1 ПЗ, истощённым и ослабленным на неделю, при критическом — целым.",
    failure:
      "При критическом провале в тело вселяется чужое: труп встаёт нежитью или случается что-то похуже.",
  },
  {
    id: "awaken-animal",
    name: "Пробуждение животного",
    englishName: "Awaken Animal",
    rank: 6,
    traits: ["необычный", "ритуал"],
    castingTime: "1 день",
    cost: "травы впятеро дешевле указанного в таблице 7-1",
    primarySkills: ["Природа"],
    primaryRank: "мастерский",
    secondaryCasters: 3,
    secondaryChecks: ["Знание", "Общество", "Выживание"],
    range: "10 футов",
    targets: "животное уровнем по таблице 7-1",
    duration: "постоянная",
    short:
      "Животное обретает самосознание и становится зверем — думающим существом со своей волей.",
  },
  {
    id: "commune",
    name: "Божественное откровение",
    englishName: "Commune",
    rank: 6,
    traits: ["необычный", "прорицание", "ритуал"],
    castingTime: "1 день",
    cost: "редкие благовония на 150 зм",
    primarySkills: ["Оккультизм", "Религия"],
    primaryRank: "мастерский",
    secondaryCasters: 1,
    secondaryChecks: ["тот же навык, что и в основной проверке"],
    duration: "до 10 минут",
    short:
      "Семь вопросов «да или нет» потусторонней сущности; насколько честны ответы — зависит от неё и от проверки.",
  },
  {
    id: "commune-with-nature",
    name: "Единение с природой",
    englishName: "Commune with Nature",
    rank: 6,
    traits: ["необычный", "прорицание", "ритуал"],
    castingTime: "1 день",
    cost: "редкие благовония на 60 зм",
    primarySkills: ["Природа"],
    primaryRank: "мастерский",
    secondaryCasters: 1,
    secondaryChecks: ["Природа"],
    range: "три мили от места проведения",
    duration: "до 10 минут",
    short:
      "Духи природы рассказывают об округе: кто в ней живёт, где вода, где чаща и что там не так.",
  },
  {
    id: "planar-binding",
    name: "Потусторонний слуга",
    englishName: "Planar Binding",
    rank: 6,
    traits: ["необычный", "вызов", "ритуал"],
    castingTime: "1 день",
    cost: "составляющие удерживающей диаграммы на 2 зм за круг ритуала и уровень цели",
    primarySkills: ["Мистицизм", "Оккультизм"],
    primaryRank: "мастерский",
    secondaryCasters: 4,
    secondaryChecks: [
      "Ремесло",
      "Дипломатия или Запугивание",
      "Мистицизм или Оккультизм — тот навык, что не в основной проверке",
    ],
    range: "межпланарная",
    targets: "одно внепланарное существо",
    duration: "по описанию",
    short:
      "Существо с другого плана является в диаграмму, и его удерживают до суток, торгуясь о службе.",
    failure:
      "При критическом провале приходит не то, что звали, и диаграмма его не держит.",
  },
  {
    id: "primal-call",
    name: "Первобытный зов",
    englishName: "Primal Call",
    rank: 6,
    traits: ["необычный", "вызов", "ритуал"],
    castingTime: "1 день",
    cost: "составляющие круга фей на 1 зм за уровень цели",
    primarySkills: ["Природа"],
    primaryRank: "мастерский",
    secondaryCasters: 4,
    secondaryChecks: ["Ремесло", "Дипломатия", "Выживание"],
    range: "100 миль",
    targets: "животное, зверь, растение, гриб или фея",
    duration: "по описанию",
    short:
      "Круг фей призывает существо природы из округи в сто миль — дальше договариваетесь, как с союзником.",
  },
  {
    id: "legend-lore",
    name: "Знание легенд",
    englishName: "Legend Lore",
    rank: 7,
    traits: ["необычный", "прорицание", "ритуал"],
    castingTime: "1 день",
    cost: "редкие благовония на 300 зм",
    primarySkills: ["Оккультизм"],
    primaryRank: "мастерский",
    secondaryCasters: 2,
    secondaryChecks: ["Исполнение", "Общество"],
    targets: "важные личность, место или предмет",
    duration: "видения приходят в течение часа",
    short:
      "Легенды и предания о цели: чем она известнее, тем подробнее и вернее рассказ.",
  },
  {
    id: "teleportation-circle",
    name: "Телепортационный круг",
    englishName: "Teleportation Circle",
    rank: 7,
    traits: ["необычный", "телепортация", "ритуал"],
    castingTime: "1 день",
    cost: "редкие благовония, ценные металлы и очищенный мел на 500 зм",
    primarySkills: ["Мистицизм", "Оккультизм"],
    primaryRank: "мастерский",
    secondaryCasters: 2,
    secondaryChecks: ["Ремесло", "Выживание"],
    range: "20 футов",
    targets: "круг диаметром 10 футов на земле",
    duration: "1 день",
    short:
      "Портал в выбранное место на том же плане в пределах тысячи миль; держится сутки.",
  },
  {
    id: "control-weather",
    name: "Управление погодой",
    englishName: "Control Weather",
    rank: 8,
    traits: ["необычный", "ритуал"],
    castingTime: "1 день",
    primarySkills: ["Природа"],
    primaryRank: "мастерский",
    secondaryCasters: 1,
    secondaryChecks: ["Выживание"],
    area: "круг радиусом две мили с центром на вас",
    duration: "4к12 часов",
    short:
      "Погода становится тихой или, наоборот, обзаводится грозой либо вьюгой — по сезону, но без точного управления.",
  },
  {
    id: "freedom",
    name: "Свобода",
    englishName: "Freedom",
    rank: 8,
    traits: ["необычный", "ритуал"],
    castingTime: "1 день",
    cost: "дорогие масла и связанные с целью вещи на 100 зм за круг ритуала и уровень цели",
    primarySkills: ["Мистицизм", "Оккультизм"],
    primaryRank: "легендарный",
    secondaryCasters: 2,
    secondaryChecks: ["Общество"],
    range: "10 футов от цели или места заточения",
    targets: "одно существо",
    duration: "по описанию",
    short:
      "Снимает с существа заточение, окаменение или стазис — то, чего иначе не снять ничем.",
  },
  {
    id: "imprisonment",
    name: "Заключение",
    englishName: "Imprisonment",
    rank: 8,
    traits: ["необычный", "ритуал"],
    castingTime: "1 день",
    cost: "800 зм за уровень цели",
    primarySkills: ["Мистицизм", "Оккультизм"],
    primaryRank: "легендарный",
    secondaryCasters: 6,
    secondaryChecks: ["Ремесло", "Общество"],
    range: "10 футов",
    targets: "одно существо 16 уровня или ниже",
    duration: "постоянная",
    short:
      "Существо заточается — оковами, спячкой, стазисом, темницей, предметом или погребением; снимает только «Свобода».",
  },
];

export function ritualById(id: string): Ritual | undefined {
  return RITUALS.find((r) => r.id === id);
}

/** Круги, на которых есть хотя бы один ритуал, по возрастанию. */
export function ritualRanks(): number[] {
  return [...new Set(RITUALS.map((r) => r.rank))].sort((a, b) => a - b);
}

/** Навыки, которыми можно вести хотя бы один ритуал, по алфавиту. */
export function ritualSkills(): string[] {
  const all = new Set<string>();
  RITUALS.forEach((r) => r.primarySkills.forEach((s) => all.add(s)));
  return [...all].sort((a, b) => a.localeCompare(b, "ru"));
}
