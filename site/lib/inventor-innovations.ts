/**
 * Модификации инновации изобретателя (Guns & Gears, legacy).
 *
 * Класс завели 6 сентября, и особенности «Инновация», «Прорывная инновация» и
 * «Революционная инновация» обещали игроку модификацию, а списка модификаций в
 * приложении не было вовсе: обещание висело в воздухе, выбрать было нечего.
 * Списки взяты со страниц инноваций Archives of Nethys в legacy-режиме
 * (`Innovations.aspx?ID=5&NoRedirect=1` — броня, `ID=6` — конструкт,
 * `ID=7` — оружие).
 *
 * Форма брони заведена (7 сентября): книга даёт броне-инновации два облика —
 * силовой костюм и костюм скрытности, — и половина модификаций брони работает
 * только с одним из них. Раньше это условие было текстом; теперь оно поле
 * `requiresForm`, и мастер повышения показывает только подходящие модификации.
 *
 * Ограничения по свойствам оружия-инновации («только ближнее оружие») так и
 * остались текстом: свойств у оружия-инновации в приложении нет, и отсеивать
 * по ним значило бы гадать.
 *
 * Механических эффектов у модификаций нет ни у одной: они дают сопротивления,
 * свойства оружия и способности спутника — ничего из этого лист не считает.
 * Выдумывать механику ради галочки хуже, чем честно её описать.
 */

export type InnovationKind = "armor" | "weapon" | "construct";

export type ModificationTier = "initial" | "breakthrough" | "revolutionary";

/**
 * Форма брони-инновации (Armor Innovation, Guns & Gears).
 *
 * «Силовой костюм» — КБ +4, предел Ловкости +1, штраф проверок −2, штраф
 * Скорости −5 футов, требуемая Сила 16, вес 2. «Костюм скрытности» — КБ +1,
 * предел Ловкости +4, штраф проверок −1, без штрафа Скорости, Сила 10, вес 1.
 * Оба — средняя броня группы «композит».
 */
export type ArmorForm = "power" | "subterfuge";

export const ARMOR_FORMS: {
  id: ArmorForm;
  name: string;
  english: string;
  short: string;
}[] = [
  {
    id: "power",
    name: "Силовой костюм",
    english: "Power Suit",
    short:
      "КБ +4, предел Ловкости +1, штраф проверок −2, штраф Скорости −1,5 м, требуемая Сила 16, вес 2. Средняя броня, группа «композит».",
  },
  {
    id: "subterfuge",
    name: "Костюм скрытности",
    english: "Subterfuge Suit",
    short:
      "КБ +1, предел Ловкости +4, штраф проверок −1, без штрафа Скорости, требуемая Сила 10, вес 1. Средняя броня, группа «композит».",
  },
];

export interface InnovationModification {
  id: string;
  name: string;
  english: string;
  kind: InnovationKind;
  tier: ModificationTier;
  /** Условие из книги, которое приложение не проверяет. */
  restriction?: string;
  /**
   * Форма брони, без которой модификация недоступна.
   *
   * В отличие от `restriction` это настоящий запрет: мастер повышения не
   * покажет модификацию силового костюма тому, кто построил костюм скрытности.
   */
  requiresForm?: ArmorForm;
  effect: string;
}

export const TIER_LEVEL: Record<ModificationTier, number> = {
  initial: 1,
  breakthrough: 7,
  revolutionary: 15,
};

/** Ключ выбора инновации у персонажа → вид инновации. */
export const INNOVATION_OF_CHOICE: Record<string, InnovationKind> = {
  "innovation-armor": "armor",
  "innovation-weapon": "weapon",
  "innovation-construct": "construct",
};

export const INNOVATION_MODIFICATIONS: InnovationModification[] = [
  /* --- Броня: начальные --- */
  {
    id: "mod-harmonic-oscillator",
    name: "Гармонический осциллятор",
    english: "Harmonic Oscillator",
    kind: "armor",
    tier: "initial",
    effect:
      "Сопротивление силовому и звуковому урону, равное 3 + половина вашего уровня. Под Форсажем сопротивление больше на 2.",
  },
  {
    id: "mod-metallic-reactance",
    name: "Металлическое сопротивление",
    english: "Metallic Reactance",
    kind: "armor",
    tier: "initial",
    effect:
      "Сопротивление кислотному урону и урону электричеством, равное 3 + половина вашего уровня. Под Форсажем сопротивление больше на 2.",
  },
  {
    id: "mod-muscular-exoskeleton",
    name: "Мышечный экзоскелет",
    english: "Muscular Exoskeleton",
    kind: "armor",
    tier: "initial",
    restriction: "Только силовой костюм",
    requiresForm: "power",
    effect:
      "Под Форсажем вы получаете +1 ситуативный к проверкам Атлетики; при мастерском Ремесле — +2.",
  },
  {
    id: "mod-otherworldly-protection",
    name: "Потусторонняя защита",
    english: "Otherworldly Protection",
    kind: "armor",
    tier: "initial",
    effect:
      "Сопротивление негативному урону (или позитивному, если вы лечитесь негативной энергией), равное 3 + половина вашего уровня, и такое же сопротивление урону по мировоззрению.",
  },
  {
    id: "mod-phlogistonic-regulator",
    name: "Флогистонный регулятор",
    english: "Phlogistonic Regulator",
    kind: "armor",
    tier: "initial",
    effect:
      "Сопротивление урону холодом и огнём, равное половине вашего уровня. Под Форсажем сопротивление больше на 2.",
  },
  {
    id: "mod-speed-boosters",
    name: "Ускорители",
    english: "Speed Boosters",
    kind: "armor",
    tier: "initial",
    effect:
      "+1,5 метра статусного бонуса к Скорости; под Форсажем — +3 метра.",
  },
  {
    id: "mod-subtle-dampeners",
    name: "Тихие демпферы",
    english: "Subtle Dampeners",
    kind: "armor",
    tier: "initial",
    restriction: "Только костюм скрытности",
    requiresForm: "subterfuge",
    effect:
      "Под Форсажем вы получаете +1 ситуативный к проверкам Скрытности; при мастерском Ремесле — +2.",
  },

  /* --- Броня: прорывные --- */
  {
    id: "mod-antimagic-plating",
    name: "Антимагические пластины",
    english: "Antimagic Plating",
    kind: "armor",
    tier: "breakthrough",
    effect:
      "В броне вы получаете +1 ситуативный ко всем спасброскам против заклинаний и к КБ против заклинаний. Против заклинаний, нацеленных прямо на броню, бонус вместо этого +4.",
  },
  {
    id: "mod-camouflage-pigmentation",
    name: "Маскировочный пигмент",
    english: "Camouflage Pigmentation",
    kind: "armor",
    tier: "breakthrough",
    restriction: "Только костюм скрытности",
    requiresForm: "subterfuge",
    effect:
      "В броне вы можете Прятаться даже без укрытия и маскировки: пигмент подстраивается под окружение.",
  },
  {
    id: "mod-dense-plating",
    name: "Плотные пластины",
    english: "Dense Plating",
    kind: "armor",
    tier: "breakthrough",
    effect: "В броне вы получаете сопротивление рубящему урону, равное половине вашего уровня.",
  },
  {
    id: "mod-enhanced-resistance",
    name: "Усиленное сопротивление",
    english: "Enhanced Resistance",
    kind: "armor",
    tier: "breakthrough",
    effect:
      "Сопротивление от вашей начальной модификации считается по полному уровню, а не по половине. Если начальных модификаций с сопротивлением несколько, выберите одну.",
  },
  {
    id: "mod-heavy-construction",
    name: "Тяжёлая конструкция",
    english: "Heavy Construction",
    kind: "armor",
    tier: "breakthrough",
    restriction: "Только силовой костюм",
    requiresForm: "power",
    effect:
      "Костюм становится тяжелее и прочнее: бонус к КБ +5, предел Ловкости +1, штраф проверок −2, штраф Скорости −3 метра, требуемая Сила 16, вес 3, свойство «оплот».",
  },
  {
    id: "mod-hyper-boosters",
    name: "Гиперускорители",
    english: "Hyper Boosters",
    kind: "armor",
    tier: "breakthrough",
    effect:
      "+3 метра статусного бонуса к Скорости; под Форсажем — +6 метров, а при легендарном Ремесле — +9 метров.",
  },
  {
    id: "mod-layered-mesh",
    name: "Слоистая сетка",
    english: "Layered Mesh",
    kind: "armor",
    tier: "breakthrough",
    effect: "В броне вы получаете сопротивление колющему урону, равное половине вашего уровня.",
  },
  {
    id: "mod-tensile-absorption",
    name: "Упругое поглощение",
    english: "Tensile Absorption",
    kind: "armor",
    tier: "breakthrough",
    effect: "В броне вы получаете сопротивление дробящему урону, равное половине вашего уровня.",
  },

  /* --- Броня: революционные --- */
  {
    id: "mod-automated-impediments",
    name: "Автоматические помехи",
    english: "Automated Impediments",
    kind: "armor",
    tier: "revolutionary",
    effect: "В броне все смежные с вами клетки — трудный рельеф для ваших врагов.",
  },
  {
    id: "mod-energy-barrier",
    name: "Энергетический барьер",
    english: "Energy Barrier",
    kind: "armor",
    tier: "revolutionary",
    effect:
      "В броне вы получаете сопротивление всему энергетическому урону (кислота, холод, электричество, огонь, сила, негативная и позитивная энергия, звук), равное 2 + половина вашего уровня.",
  },
  {
    id: "mod-incredible-resistance",
    name: "Невероятное сопротивление",
    english: "Incredible Resistance",
    kind: "armor",
    tier: "revolutionary",
    effect:
      "Выберите одну из прорывных модификаций брони — плотные пластины, слоистую сетку или упругое поглощение: её сопротивление считается по полному уровню, а не по половине.",
  },
  {
    id: "mod-multisensory-mask",
    name: "Многосенсорная маска",
    english: "Multisensory Mask",
    kind: "armor",
    tier: "revolutionary",
    restriction: "Только костюм скрытности",
    requiresForm: "subterfuge",
    effect:
      "В броне вы замаскированы от всех существ, даже от тех, кто пользуется точным чувством, не связанным со зрением. Прятаться и Красться на этой маскировке нельзя: ваше положение всё равно очевидно.",
  },
  {
    id: "mod-perfect-fortification",
    name: "Совершенное укрепление",
    english: "Perfect Fortification",
    kind: "armor",
    tier: "revolutionary",
    restriction: "Только силовой костюм",
    requiresForm: "power",
    effect:
      "Каждый критический удар по вам в этой броне даёт плоскую проверку СЛ 13: при успехе он становится обычным попаданием. Кроме того, вы получаете сопротивление точному урону, равное 2 + половина вашего уровня.",
  },
  {
    id: "mod-physical-protections",
    name: "Физическая защита",
    english: "Physical Protections",
    kind: "armor",
    tier: "revolutionary",
    effect:
      "В броне вы получаете сопротивление всему физическому урону (дробящий, колющий, рубящий и продолжающийся урон от кровотечения), равное половине вашего уровня.",
  },
  {
    id: "mod-rune-capacity-armor",
    name: "Ёмкость для рун",
    english: "Rune Capacity",
    kind: "armor",
    tier: "revolutionary",
    effect:
      "Инновация держит на одну руну свойства больше обычного предмета своего вида — до четырёх рун свойства при броне мощи +3.",
  },

  /* --- Оружие: начальные --- */
  {
    id: "mod-blunt-shot",
    name: "Тупой выстрел",
    english: "Blunt Shot",
    kind: "weapon",
    tier: "initial",
    restriction: "Только дальнобойное",
    effect:
      "Инновация получает свойства «нелетальное» и «универсальное (дробящий)». Применять нелетальность вы решаете на каждой атаке отдельно.",
  },
  {
    id: "mod-complex-simplicity",
    name: "Сложная простота",
    english: "Complex Simplicity",
    kind: "weapon",
    tier: "initial",
    restriction: "Только простое оружие",
    effect:
      "Кость урона инновации растёт на ступень (к4 → к6, к6 → к8, к8 → к10, к10 → к12). Кроме того, она получает на выбор «универсальное (дробящий)», «универсальное (колющий)» или «универсальное (рубящий)».",
  },
  {
    id: "mod-dynamic-weighting",
    name: "Переменная развесовка",
    english: "Dynamic Weighting",
    kind: "weapon",
    tier: "initial",
    restriction:
      "Только одноручное ближнее оружие без свойств «проворное», «закреплённое» и «свободная рука»",
    effect:
      "Инновация получает свойство «двуручное» с костью урона на ступень выше обычной (длинный меч получил бы «двуручное к10») и свойство «универсальное (дробящий)».",
  },
  {
    id: "mod-entangling-form",
    name: "Опутывающая форма",
    english: "Entangling Form",
    kind: "weapon",
    tier: "initial",
    restriction: "Только ближнее",
    effect: "Инновация получает свойства «захват» и «подножка».",
  },
  {
    id: "mod-hampering-spikes",
    name: "Стопорящие шипы",
    english: "Hampering Spikes",
    kind: "weapon",
    tier: "initial",
    restriction: "Только ближнее",
    effect: "Инновация получает свойства «стопорящее» и «универсальное (колющий)».",
  },
  {
    id: "mod-hefty-composition",
    name: "Тяжёлая сборка",
    english: "Hefty Composition",
    kind: "weapon",
    tier: "initial",
    restriction: "Только ближнее",
    effect: "Инновация получает свойства «толчок» и «универсальное (дробящий)».",
  },
  {
    id: "mod-modular-head",
    name: "Сменная боевая часть",
    english: "Modular Head",
    kind: "weapon",
    tier: "initial",
    effect:
      "Инновация получает свойство «модульное» для дробящего, колющего и рубящего урона. Переключая его Взаимодействием, вы можете заодно добавить или снять свойство «нелетальное».",
  },
  {
    id: "mod-pacification-tools",
    name: "Средства усмирения",
    english: "Pacification Tools",
    kind: "weapon",
    tier: "initial",
    restriction: "Только ближнее",
    effect:
      "Инновация получает свойства «разоружение» и «нелетальное». Применять нелетальность вы решаете на каждой атаке отдельно.",
  },
  {
    id: "mod-razor-prongs",
    name: "Бритвенные зубцы",
    english: "Razor Prongs",
    kind: "weapon",
    tier: "initial",
    restriction: "Только ближнее",
    effect: "Инновация получает свойства «подножка» и «универсальное (рубящий)».",
  },
  {
    id: "mod-segmented-frame",
    name: "Разборный корпус",
    english: "Segmented Frame",
    kind: "weapon",
    tier: "initial",
    effect:
      "Инновация получает свойство «модульное» для дробящего, колющего и рубящего урона. Взаимодействием её можно сложить до лёгкого веса и обратно; в сложенном виде она получает свойство «скрываемое» — +2 ситуативных к Скрытности и к СЛ, когда оружие прячут.",
  },

  /* --- Оружие: прорывные --- */
  {
    id: "mod-advanced-rangefinder",
    name: "Улучшенный дальномер",
    english: "Advanced Rangefinder",
    kind: "weapon",
    tier: "breakthrough",
    restriction: "Только дальнобойное",
    effect:
      "Инновация получает свойство «удар в спину», а её интервал дальности растёт на 3 метра.",
  },
  {
    id: "mod-aerodynamic-construction",
    name: "Аэродинамическая сборка",
    english: "Aerodynamic Construction",
    kind: "weapon",
    tier: "breakthrough",
    restriction: "Только ближнее",
    effect: "Инновация получает свойства «размах» и «универсальное (рубящий)».",
  },
  {
    id: "mod-inconspicuous-appearance",
    name: "Неприметный вид",
    english: "Inconspicuous Appearance",
    kind: "weapon",
    tier: "breakthrough",
    restriction: "Только ближнее",
    effect:
      "Инновация получает свойства «удар в спину» и «универсальное (колющий)». Если её вес лёгкий, она получает и свойство «скрываемое».",
  },
  {
    id: "mod-integrated-gauntlet",
    name: "Встроенная перчатка",
    english: "Integrated Gauntlet",
    kind: "weapon",
    tier: "breakthrough",
    restriction:
      "Только одноручное оружие без свойств «двуручное» и «смертельный прицел»",
    effect: "Инновация получает свойство «свободная рука».",
  },
  {
    id: "mod-manifold-alloy",
    name: "Составной сплав",
    english: "Manifold Alloy",
    kind: "weapon",
    tier: "breakthrough",
    effect: "Оружие-инновация считается сделанным из холодного железа и серебра.",
  },
  {
    id: "mod-rope-shot",
    name: "Тросовый выстрел",
    english: "Rope Shot",
    kind: "weapon",
    tier: "breakthrough",
    restriction: "Только дальнобойное",
    effect: "Инновация получает свойства «лазающее» и «дальняя подножка».",
  },
  {
    id: "mod-tangle-line",
    name: "Путающий линь",
    english: "Tangle Line",
    kind: "weapon",
    tier: "breakthrough",
    restriction: "Только метательное",
    effect: "Инновация получает свойства «дальняя подножка» и «привязанное».",
  },

  /* --- Оружие: революционные --- */
  {
    id: "mod-attack-refiner",
    name: "Доводчик атаки",
    english: "Attack Refiner",
    kind: "weapon",
    tier: "revolutionary",
    effect: "Инновация получает свойства «замах» и «толчок».",
  },
  {
    id: "mod-deadly-strike",
    name: "Смертельный удар",
    english: "Deadly Strike",
    kind: "weapon",
    tier: "revolutionary",
    effect:
      "Инновация получает свойство «смертельное к8». Если оно уже было, кость растёт не больше чем на две ступени (к6 → к10, к8 → к12) и не выше «смертельное к12».",
  },
  {
    id: "mod-enhanced-damage",
    name: "Усиленный урон",
    english: "Enhanced Damage",
    kind: "weapon",
    tier: "revolutionary",
    effect:
      "Кость урона инновации растёт на ступень (к4 → к6, к6 → к8, к8 → к10, к10 → к12).",
  },
  {
    id: "mod-extensible-weapon",
    name: "Раздвижное оружие",
    english: "Extensible Weapon",
    kind: "weapon",
    tier: "revolutionary",
    restriction: "Только ближнее",
    effect:
      "Инновация получает свойство «досягаемость». Если оно уже было, досягаемость растёт не на обычные 1,5 метра, а на 3 метра.",
  },
  {
    id: "mod-impossible-alloy",
    name: "Невозможный сплав",
    english: "Impossible Alloy",
    kind: "weapon",
    tier: "revolutionary",
    effect:
      "Инновация считается сделанной сразу из всех семи небесных металлов: абисиума, адамантина, джезета, инубрикса, ноквала, орихалка и сиккатита.",
  },
  {
    id: "mod-momentum-retainer",
    name: "Накопитель импульса",
    english: "Momentum Retainer",
    kind: "weapon",
    tier: "revolutionary",
    restriction: "Только ближнее",
    effect: "Инновация получает свойства «мощное» и «универсальное (дробящий)».",
  },
  {
    id: "mod-omnirange-stabilizers",
    name: "Всенаправленные стабилизаторы",
    english: "Omnirange Stabilizers",
    kind: "weapon",
    tier: "revolutionary",
    restriction: "Только дальнобойное",
    effect:
      "Свойство «залповое» снимается. Если его не было, интервал дальности растёт на 15 метров или на величину базового интервала — что больше.",
  },
  {
    id: "mod-rune-capacity-weapon",
    name: "Ёмкость для рун",
    english: "Rune Capacity",
    kind: "weapon",
    tier: "revolutionary",
    effect:
      "Инновация держит на одну руну свойства больше обычного предмета своего вида — до четырёх рун свойства при оружии мощи +3.",
  },

  /* --- Конструкт: начальные --- */
  {
    id: "mod-accelerated-mobility",
    name: "Ускоренная подвижность",
    english: "Accelerated Mobility",
    kind: "construct",
    tier: "initial",
    effect: "Скорость инновации растёт до 12 метров.",
  },
  {
    id: "mod-amphibious-construction",
    name: "Амфибийная сборка",
    english: "Amphibious Construction",
    kind: "construct",
    tier: "initial",
    effect: "Инновация получает скорость плавания 7,5 метра.",
  },
  {
    id: "mod-increased-size",
    name: "Увеличенный размер",
    english: "Increased Size",
    kind: "construct",
    tier: "initial",
    effect:
      "Конструкт становится большим. Если он потом станет продвинутым спутником или иначе получит возможность становиться большим, эту модификацию можно сразу сменить на другую начальную.",
  },
  {
    id: "mod-manual-dexterity",
    name: "Ловкость манипуляторов",
    english: "Manual Dexterity",
    kind: "construct",
    tier: "initial",
    effect:
      "Конструкт совершает действия с чертой «манипуляция» двумя конечностями. Как и любой спутник, он не держит оружие и предметы без черты «спутник» и не активирует предметы.",
  },
  {
    id: "mod-projectile-launcher",
    name: "Метатель снарядов",
    english: "Projectile Launcher",
    kind: "construct",
    tier: "initial",
    effect:
      "Инновация получает дальнобойную безоружную атаку на 1к4 дробящего или колющего урона (вид выбирается при взятии модификации) со свойством «метательное» и интервалом дальности 9 метров.",
  },
  {
    id: "mod-sensory-array",
    name: "Сенсорный массив",
    english: "Sensory Array",
    kind: "construct",
    tier: "initial",
    effect:
      "Инновация получает сумеречное и тёмное зрение, а также неточное чувство сотрясения на 9 метров.",
  },
  {
    id: "mod-wonder-gears",
    name: "Чудесные шестерни",
    english: "Wonder Gears",
    kind: "construct",
    tier: "initial",
    effect: "Инновация становится обучена Запугиванию, Скрытности и Выживанию.",
  },

  /* --- Конструкт: прорывные --- */
  {
    id: "mod-advanced-weaponry",
    name: "Продвинутое вооружение",
    english: "Advanced Weaponry",
    kind: "construct",
    tier: "breakthrough",
    effect:
      "Выберите одну безоружную атаку конструкта: она получает одну начальную модификацию оружия из доступных вам.",
  },
  {
    id: "mod-antimagic-construction",
    name: "Антимагическая сборка",
    english: "Antimagic Construction",
    kind: "construct",
    tier: "breakthrough",
    effect:
      "Конструкт получает +2 ситуативных ко всем спасброскам и к КБ против заклинаний.",
  },
  {
    id: "mod-climbing-limbs",
    name: "Лазающие конечности",
    english: "Climbing Limbs",
    kind: "construct",
    tier: "breakthrough",
    effect: "Инновация получает скорость лазания, равную половине её наземной Скорости.",
  },
  {
    id: "mod-durable-construction",
    name: "Прочная сборка",
    english: "Durable Construction",
    kind: "construct",
    tier: "breakthrough",
    effect: "Максимум хитов конструкта растёт на ваш уровень.",
  },
  {
    id: "mod-marvelous-gears",
    name: "Изумительные шестерни",
    english: "Marvelous Gears",
    kind: "construct",
    tier: "breakthrough",
    effect:
      "Инновация получает экспертное владение Запугиванием, Скрытностью и Выживанием, а там, где она уже эксперт, — мастерское.",
  },
  {
    id: "mod-turret-configuration",
    name: "Турельная конфигурация",
    english: "Turret Configuration",
    kind: "construct",
    tier: "breakthrough",
    effect:
      "В виде турели инновация обездвижена, но кость урона её метателя снарядов растёт до 1к6, а интервал дальности — до 18 метров.",
  },

  /* --- Конструкт: революционные --- */
  {
    id: "mod-flight-chassis",
    name: "Лётное шасси",
    english: "Flight Chassis",
    kind: "construct",
    tier: "revolutionary",
    effect: "Инновация получает скорость полёта 7,5 метра.",
  },
  {
    id: "mod-miracle-gears",
    name: "Чудотворные шестерни",
    english: "Miracle Gears",
    kind: "construct",
    tier: "revolutionary",
    effect:
      "Модификатор Интеллекта конструкта растёт на 2, и он выучивает один язык на ваш выбор из тех, что знаете вы.",
  },
  {
    id: "mod-resistant-coating",
    name: "Стойкое покрытие",
    english: "Resistant Coating",
    kind: "construct",
    tier: "revolutionary",
    effect: "Конструкт получает сопротивление 5 всему урону, кроме адамантинового.",
  },
  {
    id: "mod-runic-keystone",
    name: "Рунический замковый камень",
    english: "Runic Keystone",
    kind: "construct",
    tier: "revolutionary",
    effect:
      "Конструкт держит руну свойства, хотя и не является оружием или бронёй.",
  },
  {
    id: "mod-wall-configuration",
    name: "Стенная конфигурация",
    english: "Wall Configuration",
    kind: "construct",
    tier: "revolutionary",
    effect:
      "Конструкт разворачивается в стену, проходящую через его исходную клетку. Защищаться в этом виде он почти не может: он застигнут врасплох и получает дополнительный −2 статусный штраф к КБ.",
  },
];

/** Модификации своего вида и своей ступени. */
export function modificationsFor(
  kind: InnovationKind,
  tier: ModificationTier,
): InnovationModification[] {
  return INNOVATION_MODIFICATIONS.filter(
    (m) => m.kind === kind && m.tier === tier,
  );
}
