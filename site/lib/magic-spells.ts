/**
 * Стартовый набор заклинаний.
 *
 * Первая часть взята с pf2.ru по явному разрешению заказчика (источник
 * использует ремастер-названия: «Силовой залп», «Поджигание» и т.п.).
 * Записи с комментарием «AoN <id>» сверены с Archives of Nethys
 * (2e.aonprd.com/Spells.aspx?ID=<id>): круг, традиции, признаки и число
 * действий взяты оттуда.
 *
 * Набор расширяемый — достаточно добавить запись того же вида.
 *
 * rank 0 = кантрип (не расходует ячейку, творится на автоусиленном ранге).
 */
import type { Tradition } from "@/lib/spellcasting";

export type SpellKind = "cantrip" | "spell" | "focus";

export interface Spell {
  id: string;
  name: string;
  /** 0 — кантрип; 1..10 — круг заклинания. */
  rank: number;
  kind: SpellKind;
  traditions: Tradition[];
  traits: string[];
  /** Строка действий: "1", "2", "3", "1–3", "реакция", "1 минута". */
  actions: string;
  short: string;
  /** Классы, которым доступно фокус-заклинание (только для kind: "focus"). */
  classes?: string[];
  /**
   * Идентификаторы из прежнего списка `lib/spells-data.ts`. Нужны, чтобы у
   * игроков не пропали заклинания, выбранные до слияния списков.
   */
  legacyIds?: string[];
}

export const SPELLS: Spell[] = [
  /* --- Кантрипы (круг 0) --- */
  {
    id: "electric-arc",
    name: "Электрическая дуга",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "primal"],
    traits: ["кантрип", "электричество", "концентрация", "манипуляция"],
    actions: "2",
    short: "Дуга электричества по одной-двум целям; спасбросок Рефлекса.",
  },
  {
    id: "frostbite",
    name: "Обморожение",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "primal"],
    traits: ["кантрип", "холод", "концентрация", "манипуляция"],
    actions: "2",
    short: "Урон холодом по цели; спасбросок Стойкости.",
  },
  {
    id: "ignition",
    name: "Поджигание",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "primal"],
    traits: ["атака", "кантрип", "концентрация", "огонь", "манипуляция"],
    actions: "2",
    short: "Атака заклинанием огнём; в ближнем бою усиленная кость.",
  },
  {
    id: "telekinetic-hand",
    name: "Телекинетическая рука",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "occult"],
    traits: ["кантрип", "концентрация", "манипуляция"],
    actions: "2",
    short: "Дистанционно поднимает и перемещает лёгкий предмет.",
  },
  {
    id: "shield",
    name: "Щит",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "divine", "occult"],
    traits: ["кантрип", "концентрация"],
    actions: "1",
    short: "Создаёт щит силы: +1 КД и возможность блокировать урон.",
  },
  {
    id: "light",
    name: "Свет",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "divine", "occult", "primal"],
    traits: ["кантрип", "концентрация", "свет", "манипуляция"],
    actions: "2",
    short: "Создаёт парящий шар яркого света.",
    legacyIds: ["spell-1b"],
  },
  {
    id: "detect-magic",
    name: "Обнаружение магии",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "divine", "occult", "primal"],
    traits: ["кантрип", "концентрация", "обнаружение", "манипуляция"],
    actions: "2",
    short: "Чувствует присутствие магии поблизости.",
    legacyIds: ["spell-1h"],
  },
  {
    id: "guidance",
    name: "Наставление",
    rank: 0,
    kind: "cantrip",
    traditions: ["divine", "occult", "primal"],
    traits: ["кантрип", "концентрация", "манипуляция"],
    actions: "1",
    short: "Даёт цели +1 к одному броску до конца хода.",
  },
  {
    id: "stabilize",
    name: "Стабилизация",
    rank: 0,
    kind: "cantrip",
    traditions: ["divine", "occult", "primal"],
    traits: ["кантрип", "исцеление", "концентрация", "манипуляция"],
    actions: "2",
    short: "Останавливает умирание союзника рядом.",
  },
  {
    id: "daze",
    name: "Ошеломление",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "divine", "occult"],
    traits: ["кантрип", "концентрация", "ментальный", "манипуляция"],
    actions: "2",
    short: "Ментальный урон; при провале цель ошеломлена.",
  },

  /* --- 1 круг --- */
  {
    id: "force-barrage",
    name: "Силовой залп",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "сила", "манипуляция"],
    actions: "1–3",
    short: "Автопопадающие осколки силы; больше действий — больше осколков.",
    legacyIds: ["spell-1g"],
  },
  {
    id: "heal",
    name: "Излечение",
    rank: 1,
    kind: "spell",
    traditions: ["divine", "primal"],
    traits: ["исцеление", "концентрация", "манипуляция", "витальный"],
    actions: "1–3",
    short: "Лечит живое существо или ранит нежить.",
    legacyIds: ["spell-1a"],
  },
  {
    id: "harm",
    name: "Вред",
    rank: 1,
    kind: "spell",
    traditions: ["divine"],
    traits: ["концентрация", "манипуляция", "гибельный"],
    actions: "1–3",
    short: "Ранит живое отрицательной энергией или лечит нежить.",
  },
  {
    id: "bless",
    name: "Благословение",
    rank: 1,
    kind: "spell",
    traditions: ["divine", "occult"],
    traits: ["аура", "концентрация", "манипуляция", "ментальный"],
    actions: "2",
    short: "Аура: союзники получают +1 к атакам.",
    legacyIds: ["spell-1k"],
  },
  {
    id: "fear",
    name: "Страх",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "divine", "occult", "primal"],
    traits: ["концентрация", "эмоция", "страх", "ментальный", "манипуляция"],
    actions: "2",
    short: "Цель становится испуганной; при критпровале — бежит.",
    legacyIds: ["spell-1e"],
  },
  {
    id: "true-strike",
    name: "Точный удар",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "манипуляция", "судьба"],
    actions: "1",
    short: "Следующая атака с преимуществом, игнорирует часть помех.",
  },
  {
    id: "grease",
    name: "Смазка",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Скользкая поверхность: падения и выроненные предметы.",
  },

  /* --- 2 круг --- */
  {
    id: "invisibility",
    name: "Невидимость",
    rank: 2,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "иллюзия", "манипуляция"],
    actions: "2",
    short: "Цель становится невидимой до атаки или 10 минут.",
    legacyIds: ["spell-1p"],
  },
  {
    id: "spider-climb",
    name: "Паучье лазание",
    rank: 2,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Цель может лазать по стенам и потолку.",
    legacyIds: ["spell-2b"],
  },
  {
    id: "darkvision",
    name: "Тёмное зрение",
    rank: 2,
    kind: "spell",
    traditions: ["arcane", "divine", "occult", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Даёт цели тёмное зрение.",
  },
  {
    id: "sound-burst",
    name: "Взрыв звука",
    rank: 2,
    kind: "spell",
    traditions: ["divine", "occult"],
    traits: ["концентрация", "звук", "манипуляция"],
    actions: "2",
    short: "Оглушающий грохот; урон и возможное оглушение.",
  },

  /* --- 3 круг --- */
  {
    id: "fireball",
    name: "Огненный шар",
    rank: 3,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "огонь", "манипуляция"],
    actions: "2",
    short: "Взрыв огня в области 20 футов; спасбросок Рефлекса.",
    legacyIds: ["spell-2a"],
  },
  {
    id: "lightning-bolt",
    name: "Молния",
    rank: 3,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "электричество", "манипуляция"],
    actions: "2",
    short: "Линия молнии длиной 60 футов; спасбросок Рефлекса.",
    legacyIds: ["spell-3a"],
  },
  {
    id: "haste",
    name: "Ускорение",
    rank: 3,
    kind: "spell",
    traditions: ["arcane", "occult", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Цель получает дополнительное действие каждый ход.",
    legacyIds: ["spell-1o"],
  },
  {
    id: "slow",
    name: "Замедление",
    rank: 3,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Цель теряет действия; спасбросок Стойкости.",
    legacyIds: ["spell-2d"],
  },

  /* --- 4 круг --- */
  {
    id: "fly",
    name: "Полёт",
    rank: 4,
    kind: "spell",
    traditions: ["arcane", "occult", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Даёт цели скорость полёта.",
    legacyIds: ["spell-2g"],
  },
  {
    id: "wall-of-fire",
    name: "Стена огня",
    rank: 4,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "огонь", "манипуляция"],
    actions: "3",
    short: "Стена пламени, наносящая урон при прохождении.",
    legacyIds: ["spell-4a"],
  },
  {
    id: "confusion",
    name: "Замешательство",
    rank: 4,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: [
      "концентрация",
      "воздействие",
      "эмоция",
      "манипуляция",
      "ментальный",
    ],
    actions: "2",
    short: "Цель атакует случайно; спасбросок Воли.",
  },

  /* --- 5 круг --- */
  {
    id: "cone-of-cold",
    name: "Конус холода",
    rank: 5,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "холод", "манипуляция"],
    actions: "2",
    short: "Конус ледяного холода 60 футов; спасбросок Рефлекса.",
  },
  {
    id: "black-tentacles",
    name: "Чёрные щупальца",
    rank: 5,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "манипуляция"],
    actions: "3",
    short: "Область щупалец: захват и урон вошедшим.",
  },

  /* --- Фокус-заклинания --- */
  {
    id: "lay-on-hands",
    name: "Наложение рук",
    rank: 1,
    kind: "focus",
    traditions: ["divine"],
    traits: ["фокус", "исцеление", "манипуляция", "витальный"],
    actions: "1",
    short: "Фокус: лечит союзника и даёт бонус к КД.",
    classes: ["чемпион"],
  },
  // Ниже — не фокус: обе записи были помечены фокусом ошибочно, сверено с
  // Archives of Nethys (AoN 1498 и 1545). Из-за этого «Божественное копьё»
  // не попадало в кантрипы жреца, а «Гоблинская хворь» просила очко фокуса.
  {
    id: "divine-lance",
    name: "Божественное копьё",
    rank: 0,
    kind: "cantrip",
    traditions: ["divine"],
    traits: [
      "атака",
      "кантрип",
      "концентрация",
      "манипуляция",
      "освящённый",
      "дух",
    ],
    actions: "2",
    short: "Кантрип: атака энергией вашего божества.",
  },
  {
    id: "goblin-pox",
    name: "Гоблинская хворь",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "болезнь", "манипуляция"],
    actions: "2",
    short: "Прикосновение насылает болезнь; цель бросает Стойкость.",
  },

  /* --- Сверено с Archives of Nethys --- */

  // AoN 160
  {
    id: "illusory-object",
    name: "Иллюзорный предмет",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "иллюзия", "манипуляция", "зрительный"],
    actions: "2",
    short:
      "Беззвучный образ неподвижного предмета в области 20 футов; прикосновение или Поиск позволяют распознать обман.",
  },
  // AoN 220
  {
    id: "phantom-pain",
    name: "Фантомная боль",
    rank: 1,
    kind: "spell",
    traditions: ["occult"],
    traits: ["концентрация", "иллюзия", "манипуляция", "разум", "нелетальный"],
    actions: "2",
    short:
      "Иллюзорная боль наносит урон разуму; спасбросок Воли решает, продолжится ли мучение.",
  },
  // AoN 700
  {
    id: "invisible-item",
    name: "Невидимый предмет",
    rank: 1,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "иллюзия", "манипуляция"],
    actions: "2",
    short: "Предмет становится незаметным, пока его не начнут искать.",
  },
  // AoN 580
  {
    id: "liberating-command",
    name: "Освобождающий приказ",
    rank: 1,
    kind: "spell",
    traditions: ["occult"],
    traits: ["слуховой", "концентрация", "манипуляция"],
    actions: "1",
    short:
      "Союзник, которого схватили или удерживают, немедленно пытается вырваться.",
  },
  // AoN 640
  {
    id: "unseasonable-squall",
    name: "Внезапный шквал",
    rank: 3,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["необычный", "воздух", "воплощение"],
    actions: "2",
    short:
      "Порыв ветра в области 20 футов сбивает с ног, отталкивает и гасит мелкий огонь.",
  },
  // AoN 340
  {
    id: "truespeech",
    name: "Истинная речь",
    rank: 5,
    kind: "spell",
    traditions: ["arcane", "divine", "occult"],
    traits: ["необычный", "концентрация", "манипуляция"],
    actions: "2",
    short:
      "На час цель понимает любую речь и сама говорит на языках тех, кто рядом.",
  },
  // AoN 100
  {
    id: "energy-aegis",
    name: "Эгида стихий",
    rank: 7,
    kind: "spell",
    traditions: ["arcane", "divine", "occult", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "1 минута",
    short:
      "До следующей подготовки цель получает сопротивление 5 кислоте, холоду, электричеству, огню, силе, звуку, жизни и пустоте.",
  },

  /* --- Фокус-заклинания, сверено с Archives of Nethys --- */

  // AoN 400
  {
    id: "appearance-of-wealth",
    name: "Видимость богатства",
    rank: 1,
    kind: "focus",
    traditions: ["divine"],
    traits: ["необычный", "фокус", "концентрация", "иллюзия", "манипуляция"],
    actions: "2",
    short:
      "Фокус: иллюзорные сокровища в области 5 футов завораживают падких на добычу.",
    classes: ["жрец"],
  },
  // AoN 760
  {
    id: "soul-siphon",
    name: "Похищение души",
    rank: 1,
    kind: "focus",
    traditions: ["divine"],
    traits: ["необычный", "фокус", "манипуляция", "пустота"],
    actions: "1",
    short:
      "Фокус: урон пустотой, а вы получаете временные хиты, равные потерянным целью.",
    classes: ["оракул"],
  },
  // AoN 460
  {
    id: "touch-of-the-moon",
    name: "Прикосновение луны",
    rank: 4,
    kind: "focus",
    traditions: ["divine"],
    traits: ["необычный", "фокус", "свет", "манипуляция"],
    actions: "1",
    short:
      "Фокус: знак луны меняет фазы каждый ход, давая цели разные бонусы и тусклый свет на 20 футов.",
    classes: ["жрец"],
  },
  // AoN 520
  {
    id: "youre-mine",
    name: "Ты мой",
    rank: 5,
    kind: "focus",
    traditions: ["occult"],
    traits: [
      "необычный",
      "концентрация",
      "эмоция",
      "фокус",
      "недееспособность",
      "манипуляция",
      "разум",
    ],
    actions: "2",
    short:
      "Фокус: спасбросок Воли — иначе цель ошеломлена, а на провале вы управляете ею раунд.",
    classes: ["чародей"],
  },

  /* --- Пополнение при слиянии списков, сверено с Archives of Nethys --- */

  // AoN 1718
  {
    id: "telekinetic-projectile",
    name: "Телекинетический снаряд",
    rank: 0,
    kind: "cantrip",
    traditions: ["arcane", "occult"],
    traits: ["атака", "кантрип", "концентрация", "манипуляция"],
    actions: "2",
    short: "Швыряет в цель незакреплённый предмет: 2к6 урона по броску атаки.",
  },
  // AoN 1700
  {
    id: "summon-fey",
    name: "Призыв фей",
    rank: 1,
    kind: "spell",
    traditions: ["occult", "primal"],
    traits: ["концентрация", "манипуляция", "призыв"],
    actions: "3",
    short: "Призывает фейское существо сражаться за вас на минуту.",
  },
  // AoN 1660
  {
    id: "sanctuary",
    name: "Убежище",
    rank: 1,
    kind: "spell",
    traditions: ["divine", "occult"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short:
      "Оберег отваживает атаки: враг должен пройти Волю, чтобы напасть на защищённого.",
  },
  // AoN 1458
  {
    id: "calm",
    name: "Успокоение",
    rank: 2,
    kind: "spell",
    traditions: ["divine", "occult"],
    traits: [
      "концентрация",
      "эмоция",
      "недееспособность",
      "манипуляция",
      "разум",
    ],
    actions: "2",
    short: "Область 10 футов: провалившие Волю не могут действовать враждебно.",
  },
  // AoN 1583
  {
    id: "laughing-fit",
    name: "Приступ смеха",
    rank: 2,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "эмоция", "манипуляция", "разум"],
    actions: "2",
    short: "Неудержимый смех: на критическом провале цель падает и теряет ход.",
  },
  // AoN 1680
  {
    id: "speak-with-animals",
    name: "Разговор с животными",
    rank: 2,
    kind: "spell",
    traditions: ["primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Час можно расспрашивать зверей, но дружелюбнее они не становятся.",
  },
  // AoN 1625
  {
    id: "peaceful-rest",
    name: "Мирный покой",
    rank: 2,
    kind: "spell",
    traditions: ["arcane", "divine", "occult", "primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short:
      "Тело не разлагается и не может стать нежитью; срок воскрешения не идёт.",
  },
  // AoN 1590
  {
    id: "mad-monkeys",
    name: "Бешеные обезьяны",
    rank: 3,
    kind: "spell",
    traditions: ["primal"],
    traits: ["концентрация", "манипуляция"],
    actions: "2",
    short: "Духи обезьян воруют предметы, глушат шумом или сбивают движение.",
  },
  // AoN 1588
  {
    id: "locate",
    name: "Поиск",
    rank: 3,
    kind: "spell",
    traditions: ["arcane", "divine", "occult"],
    traits: ["необычный", "концентрация", "обнаружение", "манипуляция"],
    actions: "10 минут",
    short:
      "Указывает направление к предмету в пределах 500 футов; свинец и вода мешают.",
  },
  // AoN 1466
  {
    id: "clairvoyance",
    name: "Ясновидение",
    rank: 4,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "манипуляция", "наблюдение"],
    actions: "1 минута",
    short: "Невидимый глаз в выбранной точке даёт круговой обзор на 10 минут.",
  },
  // AoN 1610
  {
    id: "mountain-resilience",
    name: "Стойкость горы",
    rank: 4,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "земля", "манипуляция"],
    actions: "2",
    short:
      "Кожа каменеет: сопротивление 5 физическому урону, кроме адамантина.",
  },
  // AoN 1655
  {
    id: "rewrite-memory",
    name: "Переписать память",
    rank: 4,
    kind: "spell",
    traditions: ["occult"],
    traits: ["необычный", "концентрация", "манипуляция", "разум"],
    actions: "2",
    short: "Стирает, обостряет, меняет воспоминание или вписывает ложное.",
  },
  // AoN 1750
  {
    id: "wall-of-ice",
    name: "Ледяная стена",
    rank: 5,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["холод", "концентрация", "манипуляция", "вода"],
    actions: "3",
    short:
      "Непрозрачная ледяная преграда; разрушенные секции оставляют холодную наледь.",
  },
  // AoN 1722
  {
    id: "toxic-cloud",
    name: "Ядовитое облако",
    rank: 5,
    kind: "spell",
    traditions: ["arcane", "primal"],
    traits: ["концентрация", "смерть", "манипуляция", "яд"],
    actions: "3",
    short:
      "Ядовитый туман уползает от вас и травит на 6к8 всех, кто начал в нём ход.",
  },
  // AoN 1593
  {
    id: "mariners-curse",
    name: "Проклятие морехода",
    rank: 5,
    kind: "spell",
    traditions: ["arcane", "occult", "primal"],
    traits: ["концентрация", "проклятие", "манипуляция"],
    actions: "2",
    short:
      "Морское проклятие: цель дурно себя чувствует, а вдали от берега ещё и медлит.",
  },
  // AoN 1735
  {
    id: "vampiric-exsanguination",
    name: "Вампирское обескровливание",
    rank: 6,
    kind: "spell",
    traditions: ["arcane", "divine", "occult"],
    traits: ["концентрация", "смерть", "манипуляция", "пустота"],
    actions: "2",
    short:
      "Конус 30 футов: 12к6 урона пустотой, а вы получаете временные хиты.",
  },
  // AoN 1640
  {
    id: "project-image",
    name: "Проекция образа",
    rank: 7,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["концентрация", "иллюзия", "манипуляция", "разум"],
    actions: "2",
    short:
      "Двойник с вашими КД и спасбросками; сквозь него можно творить заклинания.",
  },
  // AoN 1595
  {
    id: "mask-of-terror",
    name: "Маска ужаса",
    rank: 7,
    kind: "spell",
    traditions: ["arcane", "occult", "primal"],
    traits: [
      "концентрация",
      "эмоция",
      "страх",
      "иллюзия",
      "манипуляция",
      "разум",
      "зрительный",
    ],
    actions: "2",
    short: "Цель кажется чудовищной: напавшие проходят Волю или пугаются на 2.",
  },
  // AoN 1490
  {
    id: "disappearance",
    name: "Исчезновение",
    rank: 8,
    kind: "spell",
    traditions: ["arcane", "occult"],
    traits: ["иллюзия", "манипуляция", "неприметный"],
    actions: "2",
    short: "Цель скрыта от всех чувств, а не только от взгляда, на 10 минут.",
  },
  // AoN 1600
  {
    id: "migration",
    name: "Перелёт",
    rank: 8,
    kind: "spell",
    traditions: ["primal"],
    traits: ["концентрация", "манипуляция", "превращение"],
    actions: "10 минут",
    short:
      "Вы и до пяти спутников становитесь зверьми и покрывают большие расстояния.",
  },
  // AoN 1520
  {
    id: "fabricated-truth",
    name: "Придуманная истина",
    rank: 10,
    kind: "spell",
    traditions: ["occult"],
    traits: ["концентрация", "недееспособность", "манипуляция", "разум"],
    actions: "3",
    short:
      "До пяти целей неделю верят в вашу выдумку; критический провал — навсегда.",
  },
  // AoN 1770
  {
    id: "loremasters-etude",
    name: "Этюд знатока",
    rank: 1,
    kind: "focus",
    traditions: ["occult"],
    classes: ["бард"],
    traits: [
      "необычный",
      "бард",
      "композиция",
      "фокус",
      "удача",
      "манипуляция",
    ],
    actions: "реакция",
    short:
      "Фокус: союзник перебрасывает проверку знаний и берёт лучший результат.",
  },
];

/** Заклинания традиции (для выбора при подготовке/репертуаре). */
export function spellsByTradition(tradition: Tradition): Spell[] {
  return SPELLS.filter((s) => s.traditions.includes(tradition));
}

/** Заклинания традиции определённого круга (кантрипы — rank 0). */
export function spellsByTraditionAndRank(
  tradition: Tradition,
  rank: number,
): Spell[] {
  return SPELLS.filter(
    (s) => s.traditions.includes(tradition) && s.rank === rank,
  );
}

export function findSpell(id: string): Spell | undefined {
  return SPELLS.find((s) => s.id === id);
}
