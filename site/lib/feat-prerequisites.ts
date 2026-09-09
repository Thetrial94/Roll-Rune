/**
 * Требования черт навыков: какой навык и на каком ранге нужен.
 *
 * Раньше требование лежало свободным текстом внутри `effect` и было записано
 * у 26 черт из 119 — остальные выглядели так, будто их можно взять кому
 * угодно. Фильтр «можно взять на моём уровне» это и подтверждал: он проверял
 * уровень, класс и народ, а про навык знал только у тех самых двадцати шести.
 * Черта навыка без навыка — это ровно то, чего в правилах не бывает: каждая
 * требует владения своим навыком.
 *
 * Ранг выводится из уровня черты. Во второй редакции черты навыков идут
 * лестницей: 1 уровень — обучен, 2 — эксперт, 7 — мастер, 15 — легенда. Это не
 * догадка: все 24 требования, которые в наших данных были записаны явно,
 * ложатся на неё без единого исключения.
 *
 * Навык у каждой черты выписан ниже. Пять записей по дороге оказались
 * ошибочными и сверены со справочником pf2.ru: «Быстрый прыжок» требует
 * Атлетику, а не Акробатику; «Групповое принуждение» — Запугивание, а не
 * Дипломатию; «Преследователь местности» — Скрытность, а не Атлетику;
 * «Придворные манеры» — Общество, а не Дипломатию; «Магическое ремесло» —
 * Изготовление, а не «Магию».
 */

import type { Feat } from "@/lib/feats-data";
import type { AlignmentAxis } from "@/lib/alignment";
import type { DeitySanctity, DivineFont } from "@/lib/deities-data";
import { classChoiceLabel } from "@/lib/class-choices";

export type ProficiencyRank = "trained" | "expert" | "master" | "legendary";

export const RANK_LABEL: Record<ProficiencyRank, string> = {
  trained: "обучен",
  expert: "эксперт",
  master: "мастер",
  legendary: "легенда",
};

export const RANK_ORDER: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

/** Лестница «уровень черты навыка → нужный ранг владения». */
export function rankForLevel(level: number): ProficiencyRank {
  if (level >= 15) return "legendary";
  if (level >= 7) return "master";
  if (level >= 2) return "expert";
  return "trained";
}

/**
 * Особые случаи вместо конкретного навыка: черта требует владения навыком,
 * который игрок выбирает сам, или любым навыком традиции. Проверить такое по
 * листу нельзя, поэтому фильтр их не отсеивает, а карточка честно пишет, чего
 * ждут.
 */
export const ANY_SKILL = "*любой*";
export const TRADITION_SKILL = "*традиция*";
export const LORE_SKILL = "Знание";

/** Навыки традиций: ими проверяют магию своего вида. */
export const TRADITION_SKILLS = ["Аркана", "Природа", "Оккультизм", "Религия"];

/** Черта навыка → навык, которым нужно владеть. */
export const SKILL_FEAT_SKILL: Record<string, string> = {
  /* --- 1 уровень: обучен --- */
  "additional-lore": LORE_SKILL,
  "alchemical-crafting": "Изготовление",
  "arcane-sense": "Аркана",
  "assurance-skill": ANY_SKILL,
  "bargain-hunter": "Дипломатия",
  "battle-medicine": "Медицина",
  "cat-fall": "Акробатика",
  charlatan: "Обман",
  "charming-liar": "Обман",
  "combat-climber": "Атлетика",
  "courtly-grace": "Общество",
  "dubious-knowledge": ANY_SKILL,
  "experienced-professional": LORE_SKILL,
  "experienced-smuggler": "Скрытность",
  "experienced-tracker": "Выживание",
  "fascinating-performance": "Спектакль",
  "forager-general": "Выживание",
  "group-coercion": "Запугивание",
  "group-impression": "Дипломатия",
  "hefty-hauler": "Атлетика",
  hobnobber: "Дипломатия",
  "impressive-performance": "Спектакль",
  "intimidating-glare": "Запугивание",
  "lengthy-diversion": "Обман",
  "lie-to-me": "Обман",
  "medical-researcher": "Медицина",
  multilingual: "Общество",
  "natural-medicine": "Природа",
  "oddity-identification": "Оккультизм",
  pickpocket: "Ловкость рук",
  "quick-coercion": "Запугивание",
  "quick-identification": TRADITION_SKILL,
  "quick-jump": "Атлетика",
  "quick-repair": "Изготовление",
  "quick-squeeze": "Акробатика",
  "read-lips": "Общество",
  "recognize-spell": TRADITION_SKILL,
  "sign-language": "Общество",
  "snare-crafting": "Изготовление",
  "specialty-crafting": "Изготовление",
  "steady-balance": "Акробатика",
  streetwise: "Общество",
  "student-of-the-canon": "Религия",
  "subtle-theft": "Ловкость рук",
  "survey-wildlife": "Выживание",
  "terrain-expertise": "Выживание",
  "terrain-stalker": "Скрытность",
  "titan-wrestler": "Атлетика",
  "train-animal": "Природа",
  "trick-magic-item": TRADITION_SKILL,
  "underwater-marauder": "Атлетика",
  "virtuosic-performer": "Спектакль",

  /* --- 2 уровень: эксперт --- */
  "automatic-knowledge": ANY_SKILL,
  "backup-disguise": "Обман",
  "bonded-animal": "Природа",
  confabulator: "Обман",
  connections: "Общество",
  "continual-recovery": "Медицина",
  "glad-hand": "Дипломатия",
  "intimidating-prowess": "Запугивание",
  "lasting-coercion": "Запугивание",
  "magical-crafting": "Изготовление",
  "magical-shorthand": TRADITION_SKILL,
  "mortal-healing": "Медицина",
  "nimble-crawl": "Акробатика",
  "planar-survival": "Выживание",
  "powerful-leap": "Атлетика",
  "quick-disguise": "Обман",
  "quiet-allies": "Скрытность",
  "rapid-mantel": "Атлетика",
  "robust-recovery": "Медицина",
  "sow-rumor": "Обман",
  "unmistakable-lore": LORE_SKILL,
  "ward-medic": "Медицина",
  "wary-disarmament": "Ловкость рук",

  /* --- 7 уровень: мастер --- */
  "sanctify-water": "Религия",
  "battle-cry": "Запугивание",
  "battle-prayer": "Религия",
  "bizarre-magic": "Оккультизм",
  "bless-tonic": "Изготовление",
  "bless-toxin": "Изготовление",
  "diplomatic-pacifier": "Дипломатия",
  entourage: "Дипломатия",
  "environmental-grace": "Выживание",
  evangelize: "Дипломатия",
  "foil-senses": "Скрытность",
  "impeccable-crafting": "Изготовление",
  inventor: "Изготовление",
  "kip-up": "Акробатика",
  "paragon-battle-medic": "Медицина",
  "quick-climb": "Атлетика",
  "quick-recognition": TRADITION_SKILL,
  "quick-swim": "Атлетика",
  "quick-unlock": "Ловкость рук",
  ritualist: TRADITION_SKILL,
  "sacred-defense": "Религия",
  "shameless-request": "Дипломатия",
  "slippery-secrets": "Оккультизм",
  "swift-sneak": "Скрытность",
  "terrified-retreat": "Запугивание",
  "wall-jump": "Атлетика",

  /* --- 15 уровень: легенда --- */
  "cloud-jump": "Атлетика",
  "craft-anything": "Изготовление",
  "divine-guidance": "Религия",
  "legendary-codebreaker": "Общество",
  "legendary-linguist": "Общество",
  "legendary-medic": "Медицина",
  "legendary-negotiation": "Дипломатия",
  "legendary-performance": "Спектакль",
  "legendary-professional-skill": LORE_SKILL,
  "legendary-sneak": "Скрытность",
  "legendary-survivalist-skill": "Выживание",
  "legendary-thief": "Ловкость рук",
  "scare-to-death": "Запугивание",
  "unified-theory-skill": "Аркана",
};

/**
 * Требования не по навыку: характеристика и другая черта.
 *
 * «Обучение навыку» требует Интеллект 12, а «Быстрое распознавание» — черту
 * «Распознавание заклинания». Таких мало, поэтому они выписаны отдельно, а не
 * заведены полем у каждой из полутора тысяч черт.
 */
export const FEAT_ABILITY_REQ: Record<
  string,
  { ability: keyof AbilityScores; value: number }
> = {
  // «Prerequisites Intelligence 12».
  "skill-training-skill": { ability: "intelligence", value: 12 },
  // «Prerequisites Strength 16; Expert in Intimidation».
  "intimidating-prowess": { ability: "strength", value: 16 },
  // «Prerequisites Form Control; Strength 18».
  "perfect-form-control": { ability: "strength", value: 18 },
  /*
   * Найдено 5 сентября запросом `prerequisite:Strength` и подобными: требования
   * по характеристике есть ровно у шести черт, и три из них у нас не
   * проверялись вовсе. Общие черты предлагаются всем подряд, поэтому пропуск
   * здесь заметнее, чем в классовых.
   */
  // «Prerequisites Constitution 14».
  "fast-recovery": { ability: "constitution", value: 14 },
  // «Prerequisites Dexterity 14».
  "feather-step": { ability: "dexterity", value: 14 },
  // «Prerequisites Strength 14; Wild Shape».
  "form-control": { ability: "strength", value: 14 },
};

/**
 * Требования, которые проверяются не по навыкам и характеристикам, а по
 * остальному листу: мировоззрение и служение божеству. Раньше такие условия
 * не были записаны нигде — черта предлагалась любому, а игрок узнавал о
 * несоответствии из книги.
 *
 * Значение — то, что должно быть в мировоззрении персонажа (подстрокой), и
 * человеческая формулировка для карточки.
 */
export const FEAT_ALIGNMENT_REQ: Record<
  string,
  { axis: AlignmentAxis; label: string }
> = {
  // «Prerequisites harmful font; Command Undead; evil alignment»
  // (Core Rulebook pg. 125, legacy-страница AoN).
  "command-undead": { axis: "evil", label: "злое мировоззрение" },
  "improved-command-undead": { axis: "evil", label: "злое мировоззрение" },
};

/**
 * Черты, которые спрашивают про божество персонажа.
 *
 * Спрашивают по-разному: одной нужен дескриптор («доброе или злое»), другой —
 * божественный источник («повреждающий»). Поэтому здесь не строка, а условие
 * с человеческой формулировкой рядом.
 */
export interface DeityRequirement {
  /** Как это звучит в карточке черты. */
  label: string;
  /** Годные дескрипторы божества. Пусто — годится любое. */
  sanctity?: DeitySanctity[];
  /** Годные божественные источники. Пусто — годится любой. */
  font?: DivineFont[];
}

export const FEAT_DEITY_REQ: Record<string, DeityRequirement> = {
  // «Prerequisites good or evil deity; master in Religion»
  // (Gods & Magic pg. 105, legacy-страница AoN). У нейтрального божества
  // святой воды не выйдет: освящать нечем.
  "sanctify-water": {
    label: "служение доброму или злому божеству",
    sanctity: ["good", "evil"],
  },
  // «harmful font» из того же требования: источник должен уметь вредить.
  "improved-command-undead": {
    label: "божество с повреждающим источником",
    font: ["harm", "both"],
  },
};

/**
 * Черты, которые требуют определённого классового выбора.
 *
 * У барда это муза, у варвара инстинкт, у плута ремесло, у жреца доктрина, у
 * друида орден, у чемпиона стезя. Выбор персонаж делает при создании и он
 * лежит в листе (`classChoices`), а требования черт про него до сих пор не
 * знали: барду с музой-загадкой предлагались черты маэстро, и понять, почему
 * они «не работают», можно было только по книге.
 *
 * Собрано по требованиям на AoN (запросы вида `prerequisite:muse`), поэтому
 * список ровно такой, какой есть в книге, а не «на что похоже название».
 */
export interface ChoiceRequirement {
  /** Ключ выбора в листе персонажа. */
  key: string;
  /** Годные варианты. */
  options: string[];
}

/** Добрые стези чемпиона: их кодекс книга называет «tenets of good». */
const GOOD_CAUSES = ["cause-paladin", "cause-redeemer", "cause-liberator"];

export const FEAT_CHOICE_REQ: Record<string, ChoiceRequirement> = {
  /* --- Бард: муза --- */
  "bardic-lore": { key: "bard-muse", options: ["muse-enigma"] },
  "loremasters-etude": { key: "bard-muse", options: ["muse-enigma"] },
  "assured-knowledge": { key: "bard-muse", options: ["muse-enigma"] },
  "true-hypercognition": { key: "bard-muse", options: ["muse-enigma"] },
  "lingering-composition": { key: "bard-muse", options: ["muse-maestro"] },
  harmonize: { key: "bard-muse", options: ["muse-maestro"] },
  "eternal-composition": { key: "bard-muse", options: ["muse-maestro"] },
  "inspire-competence": { key: "bard-muse", options: ["muse-maestro"] },
  "inspire-defense": { key: "bard-muse", options: ["muse-maestro"] },
  "inspire-heroics": { key: "bard-muse", options: ["muse-maestro"] },
  "resounding-finale": { key: "bard-muse", options: ["muse-maestro"] },
  "versatile-performance": { key: "bard-muse", options: ["muse-polymath"] },
  "esoteric-polymath": { key: "bard-muse", options: ["muse-polymath"] },
  "versatile-signature": { key: "bard-muse", options: ["muse-polymath"] },
  "unusual-composition": { key: "bard-muse", options: ["muse-polymath"] },
  "ultimate-polymath": { key: "bard-muse", options: ["muse-polymath"] },
  "martial-performance": { key: "bard-muse", options: ["muse-warrior"] },
  "song-of-strength": { key: "bard-muse", options: ["muse-warrior"] },
  "courageous-opportunity": { key: "bard-muse", options: ["muse-warrior"] },
  "courageous-advance": { key: "bard-muse", options: ["muse-warrior"] },
  "courageous-assault": { key: "bard-muse", options: ["muse-warrior"] },
  "triumphant-inspiration": { key: "bard-muse", options: ["muse-warrior"] },

  /* --- Варвар: инстинкт --- */
  "animal-skin": { key: "barbarian-instinct", options: ["instinct-animal"] },
  "animal-rage": { key: "barbarian-instinct", options: ["instinct-animal"] },
  "predators-pounce": { key: "barbarian-instinct", options: ["instinct-animal"] },
  "dragons-rage-breath": { key: "barbarian-instinct", options: ["instinct-dragon"] },
  "dragons-rage-wings": { key: "barbarian-instinct", options: ["instinct-dragon"] },
  "draconic-arrogance": { key: "barbarian-instinct", options: ["instinct-dragon"] },
  "giants-stature": { key: "barbarian-instinct", options: ["instinct-giant"] },
  "giants-lunge": { key: "barbarian-instinct", options: ["instinct-giant"] },
  "spirits-interference": { key: "barbarian-instinct", options: ["instinct-spirit"] },
  "spirits-wrath": { key: "barbarian-instinct", options: ["instinct-spirit"] },
  "spiritual-guides": { key: "barbarian-instinct", options: ["instinct-spirit"] },
  "ghost-wrangler": { key: "barbarian-instinct", options: ["instinct-spirit"] },
  "furious-vengeance": { key: "barbarian-instinct", options: ["instinct-fury"] },

  /* --- Плут: ремесло --- */
  "unbalancing-blow": { key: "rogue-racket", options: ["racket-thief"] },
  "precise-debilitations": { key: "rogue-racket", options: ["racket-thief"] },
  "brutal-beating": { key: "rogue-racket", options: ["racket-ruffian"] },
  "vicious-debilitations": { key: "rogue-racket", options: ["racket-ruffian"] },
  "distracting-feint": { key: "rogue-racket", options: ["racket-scoundrel"] },
  "tactical-debilitations": { key: "rogue-racket", options: ["racket-scoundrel"] },
  "clever-gambit": { key: "rogue-racket", options: ["racket-mastermind"] },
  "methodical-debilitations": { key: "rogue-racket", options: ["racket-mastermind"] },

  /* --- Жрец: доктрина --- */
  "warpriests-armor": { key: "cleric-doctrine", options: ["doctrine-warpriest"] },

  /* --- Друид: орден --- */
  "leshy-familiar": { key: "druid-order", options: ["order-leaf"] },
  "woodland-stride": { key: "druid-order", options: ["order-leaf"] },
  "storm-born": { key: "druid-order", options: ["order-storm"] },
  "wild-shape": { key: "druid-order", options: ["order-wild"] },
  // «Prerequisites [Druid] animal order» — спутник у друида от ордена зверя.
  "animal-companion-druid": { key: "druid-order", options: ["order-animal"] },

  /* --- Чемпион: стезя --- */
  "ranged-reprisal": { key: "champion-cause", options: ["cause-paladin"] },
  "vengeful-oath": { key: "champion-cause", options: ["cause-paladin"] },
  "unimpeded-step": { key: "champion-cause", options: ["cause-liberator"] },
  "liberating-stride": { key: "champion-cause", options: ["cause-liberator"] },
  "weight-of-guilt": { key: "champion-cause", options: ["cause-redeemer"] },
  "lasting-doubt": { key: "champion-cause", options: ["cause-redeemer"] },
  "iron-repercussions": { key: "champion-cause", options: ["cause-tyrant"] },
  "ongoing-selfishness": { key: "champion-cause", options: ["cause-desecrator"] },
  "vicious-vengeance": { key: "champion-cause", options: ["cause-antipaladin"] },

  /*
   * «Tenets of good» — не отдельный выбор, а свойство стези: паладин,
   * искупитель и освободитель следуют доброму кодексу, тиран, осквернитель и
   * антипаладин — нет. Поэтому требование записывается тремя добрыми стезями.
   */
  "dragonslayer-oath": { key: "champion-cause", options: GOOD_CAUSES },
  "fiendsbane-oath": { key: "champion-cause", options: GOOD_CAUSES },
  "shining-oath": { key: "champion-cause", options: GOOD_CAUSES },
  "aura-of-courage": { key: "champion-cause", options: GOOD_CAUSES },
  "divine-health": { key: "champion-cause", options: GOOD_CAUSES },
  "sense-evil": { key: "champion-cause", options: GOOD_CAUSES },
  "smite-evil": { key: "champion-cause", options: GOOD_CAUSES },
  "litany-against-wrath": { key: "champion-cause", options: GOOD_CAUSES },

  /* --- Изобретатель: инновация ------------------------------------------
   * Половина черт класса работает только с определённой инновацией: водолазную
   * броню без брони не наденешь, а захват цели без конструкта не на что
   * навести. Ключ выбора — тот же, что у самой особенности «Инновация».
   */
  "collapse-armor": { key: "inventor-innovation", options: ["innovation-armor"] },
  "diving-armor": { key: "inventor-innovation", options: ["innovation-armor"] },
  "electrify-armor": { key: "inventor-innovation", options: ["innovation-armor"] },
  "soaring-armor": { key: "inventor-innovation", options: ["innovation-armor"] },
  "negate-damage": { key: "inventor-innovation", options: ["innovation-armor"] },
  "dual-form-weapon": {
    key: "inventor-innovation",
    options: ["innovation-weapon"],
  },
  "explosive-maneuver": {
    key: "inventor-innovation",
    options: ["innovation-weapon"],
  },
  "devastating-weaponry": {
    key: "inventor-innovation",
    options: ["innovation-weapon"],
  },
  "construct-shell": {
    key: "inventor-innovation",
    options: ["innovation-construct"],
  },
  "lock-on": { key: "inventor-innovation", options: ["innovation-construct"] },
  "engine-of-destruction": {
    key: "inventor-innovation",
    options: ["innovation-construct"],
  },
};

export const FEAT_FEAT_REQ: Record<string, string | string[]> = {
  "quick-recognition": "recognize-spell",
  // В книге требование — сама черта, а не ранг навыка: лечить без бога умеет
  // тот, кто уже умеет лечить в бою.
  "godless-healing": "battle-medicine",
  // «Prerequisites expert in a skill with the Recall Knowledge action;
  // Assurance in that skill» — без «Уверенности» черта не берётся.
  "automatic-knowledge": "assurance-skill",

  /* --- Цепочки «улучшенная версия требует базовую» ---------------------
   * Собраны по данным: у каждой пары английские названия отличаются только
   * приставкой (Improved / Greater / Advanced / Master и подобными), а базовая
   * черта того же класса и меньшего уровня в справочнике есть. Две пары, где
   * ступеней три, сверены со справочником pf2.ru: «Легендарный охотник на
   * чудовищ» требует мастерскую ступень, а не базовую, а «Высшее милосердие» —
   * наоборот, базовую.
   */
  "master-monster-hunter": "monster-hunter",
  "legendary-monster-hunter": "master-monster-hunter",
  "greater-distracting-shot": "distracting-shot",
  "improved-twin-riposte": "twin-riposte-ranger",
  "improved-dueling-riposte": "dueling-riposte",
  "improved-twin-riposte-fighter": "twin-riposte-fighter",
  "improved-reflexive-shield": "reflexive-shield",
  "enhanced-familiar-wizard": "familiar-wizard",
  "enhanced-familiar-sorcerer": "familiar-sorcerer",
  "perfect-form-control": "form-control",
  "improved-communal-healing": "communal-healing",
  "improved-command-undead": "command-undead",
  "improved-swift-banishment": "swift-banishment",
  "advanced-deitys-domain": "deitys-domain",
  "greater-cruelty": "cruelty",
  "greater-mercy": "mercy",
  "ultimate-mercy": "mercy",
  "improved-poison-weapon": "poison-weapon",
  "greater-crossblooded-evolution": "crossblooded-evolution",

  /* --- Найдено 5 сентября сверкой по AoN --------------------------------
   * Цепочки собирались по приставкам английских названий, и мимо прошли те,
   * где приставка другая («Paragon», «Mature») или где базовая черта зовётся
   * иначе, чем производная. У друида фамильяра даёт «Фамильяр-леший», а не
   * черта «Фамильяр», которой у него нет вовсе.
   */
  // «Prerequisites Battle Medicine; Master in Medicine».
  "paragon-battle-medic": "battle-medicine",
  // «Prerequisites a familiar»: у друида это фамильяр-леший.
  "enhanced-familiar-druid": "leshy-familiar",
  // «Prerequisites Animal Companion» — обе, следопытская и друидская.
  "mature-animal-companion": "animal-companion-ranger",
  "mature-animal-companion-druid": "animal-companion-druid",

  /* --- Классовые цепочки, найденные 5 сентября -------------------------
   * Запрос `type:Feat AND trait:<класс>` с чтением строк требований. Здесь
   * названия расходятся сильнее, чем в приставочных парах, поэтому по именам
   * они и не находились: «Изящная стойка» требует «Двойного удара»,
   * «Неистовое сосредоточение» — «Мощной атаки».
   */
  "graceful-poise": "double-slice",
  "dueling-dance-fighter": "dueling-parry-fighter",
  "dueling-riposte": "dueling-parry-fighter",
  "flinging-shove": "aggressive-block",
  "powerful-shove": "aggressive-block",
  "shield-of-grace": "shield-warden-fighter",
  "shield-of-reckoning": "shield-warden-fighter",
  "monster-warden": "monster-hunter",
  "quick-snares": "snare-specialist",
  "nimble-roll": "nimble-dodge",
  "twin-distraction": "twin-feint",
  // В книге эта черта зовётся Power Attack, в ремастере — Vicious Swing.
  "furious-focus": "vicious-swing",

  /* --- Друид и жрец: те же запросы по классам ---------------------------
   * У друида почти всё завязано на «Дикий облик»: без него ни насекомым, ни
   * зверем не станешь. Черта появилась в наборе только сегодня, поэтому и
   * цепочки от неё не было.
   */
  "form-control": "wild-shape",
  "insect-shape": "wild-shape",
  "ferocious-shape": "wild-shape",
  "order-magic": "order-explorer",
  // «Prerequisites Domain Initiate».
  "advanced-domain": "domain-initiate",

  /* --- Монах и чемпион --- */
  "elemental-fist": "ki-strike",
  "crane-flutter": "crane-stance",
  "dragon-roar": "dragon-stance",
  "imposing-destrier": "loyal-warhorse",

  /* --- Бард и волшебник --- */
  "eclectic-polymath": "esoteric-polymath",
  // «Prerequisites Counterspell; Quick Recognition» — у волшебника
  // контрзаклинание подготовленное.
  "clever-counterspell": "counterspell-prepared",

  /* --- Изобретатель, сверка 6 сентября ----------------------------------
   * Запрос `type:Feat AND trait:Inventor AND level:<N>` к AoN, только записи
   * с источником «Guns & Gears» без пометки «(Remastered)». Цепочки идут от
   * спутника, от Мегатонного удара, от Мегавольта и от приспособлений.
   * «Форсаж союзнику» и «Множественные модификации» требуют классовых
   * особенностей, а не черт, поэтому сюда не попали.
   */
  "no-no-i-created-you": "prototype-companion",
  "collapse-construct": "prototype-companion",
  "advanced-construct-companion": "prototype-companion",
  "incredible-construct-companion": "advanced-construct-companion",
  "paragon-companion": "incredible-construct-companion",
  "gigaton-strike": "megaton-strike",
  "gigavolt": "megavolt",
  "ubiquitous-gadgets": "gadget-specialist",
  "contingency-gadgets": "gadget-specialist",
  "shared-overdrive": "overdrive-ally",
  "ubiquitous-overdrive": "shared-overdrive",


  /* --- Расовые цепочки, сверка 5 сентября -------------------------------
   * Четыреста расовых черт до сегодняшнего дня не имели ни одного требования
   * по другой черте: мастер повышения предлагал «Всеобщее долголетие» тому,
   * кто не брал «Долголетия предков», а «Пожирателя заклинаний» — орку без
   * «Всепроникающего суеверия». Требования собраны запросом
   * `type:Feat AND trait:<народ> AND prerequisite:*` к AoN по всем тринадцати
   * народам набора и взяты только из legacy-печатей (Core Rulebook, Character
   * Guide, Advanced Player's Guide, Ancestry Guide).
   *
   * Что сознательно не записано: требования по наследию (Tomb-Watcher's Glare
   * и подобные) — подвиды народов в приложении не заведены; требования вида
   * «черта ИЛИ наследие» (Ankle Bite, Leshy Glide) — проверяемая половина там
   * одна, и записать её значило бы запретить законный второй путь; требования
   * по чувствам («darkvision») и по этносам людей — на листе их нет.
   *
   * Нефилимы: список «любая из» остался у «Призыва небесной родни» — в книге
   * там и правда any aasimar lineage feat. У магии крови (ангельской,
   * архонтовой, азатовой) требование своё, по одной линейной черте: так в
   * legacy, и 8 сентября аазимар к нему приведён.
   */

  /* дварфы */
  "boulder-roll": "rock-runner",
  "protective-sheath": "clans-edge",
  "stonegate": "stonewalker",
  "explosive-expert": "explosive-savant",

  /* эльфы */
  "expert-longevity-elf": "ancestral-longevity-elf",
  "universal-longevity-elf": "expert-longevity-elf",
  "wildborn-adept-elf": "wildborn-magic-elf",
  "sense-thoughts-elf": "share-thoughts-elf",

  /* полуэльфы */
  "expert-longevity-half-elf": "ancestral-longevity-half-elf",
  "universal-longevity-half-elf": "expert-longevity-half-elf",
  "wildborn-adept-half-elf": "wildborn-magic-half-elf",
  "sense-thoughts-half-elf": "share-thoughts-half-elf",

  /* гномы */
  "eclectic-obsession": "gnome-obsession",
  "intuitive-illusions": "illusion-sense",
  "natural-illusionist": "illusion-sense",
  "fortuitous-shift": "unexpected-shift",

  /* гоблины */
  "goblin-weapon-frenzy": "goblin-weapon-familiarity",
  "skittering-scuttle": "goblin-scuttle",
  "goblin-weapon-expertise": "goblin-weapon-familiarity",
  "very-very-sneaky": "very-sneaky",
  "hungry-goblin": "fang-sharpener",
  "scalding-spit": "torch-goblin",
  "loud-singer": "goblin-song",
  "tail-spin": "hard-tail",
  "roll-with-it": "bouncy-goblin",

  /* полурослики */
  "guiding-luck": "halfling-luck",
  "ceaseless-shadows": "distracting-shadows",
  "halfling-ingenuity": "halfling-luck",
  "shared-luck-halfling": "halfling-luck",
  "fade-away": "easily-dismissed",
  "incredible-luck-halfling": "halfling-luck",
  "dance-underfoot": "step-lively",
  "toppling-dance": "dance-underfoot",

  /* люди */
  "adaptive-adept": "adapted-cantrip",
  "cooperative-soul": "cooperative-nature",
  "incredible-improvisation": "clever-improviser",
  "unconventional-expertise": "unconventional-weaponry",
  "darkseer": "gloomseer",
  "ornate-tattoo": "arcane-tattoos",
  "dragon-prince": "dragon-spit",
  "heir-of-the-saoc": "saoc-astrology",
  "virtue-forged-tattoos": "ornate-tattoo",

  /* кобольды */
  "dragons-breath": "kobold-breath",
  "elite-dracomancer": "dracomancer",
  "kobold-weapon-innovator": "kobold-weapon-familiarity",
  "kobold-weapon-expertise": "kobold-weapon-familiarity",
  "hatchling-flight": "winglets",
  "wyrmling-flight": "hatchling-flight",

  /* кошки-люди */
  "catfolk-weapon-rake": "catfolk-weapon-familiarity",
  "expanded-luck": "cats-luck",
  "shared-luck-catfolk": "cats-luck",
  "catfolk-weapon-expertise": "catfolk-weapon-familiarity",
  "reliable-luck": "cats-luck",
  "focused-cat-nap": "cat-nap",
  "lucky-break": "cats-luck",
  "sense-for-trouble": "cats-luck",
  "ten-lives": "evade-doom",

  /* лешие */
  "lucky-keepsake": "leshy-superstition",

  /* полуорки */
  "pervasive-superstition": "orc-superstition",
  "incredible-ferocity": "orc-ferocity",
  "undying-ferocity": "orc-ferocity",
  "spell-devourer": "pervasive-superstition",
  "rampaging-ferocity": "orc-ferocity",
  "defy-death": "orc-ferocity",
  "mask-of-power": "orc-warmask",
  "mask-of-rejection": "orc-warmask",
  "dragon-grip": "beast-trainer",
  "mask-of-pain": "orc-warmask",
  "mask-of-fear": "orc-warmask",
  "ferocious-beasts": "orc-ferocity",

  /* аазимары */
  // Аазимар приведён к legacy 8 сентября: у каждой магии крови своя
  // родословная, а не «любая из трёх», и «Милость аазимара» требований в
  // книге не имеет вовсе.
  "eternal-wings-nephilim-aasimar": "divine-wings-aasimar",
  "angelic-magic-aasimar": "angelkin-aasimar",
  "archon-magic-aasimar": "lawbringer-aasimar",
  "azata-magic-aasimar": "musetouched-aasimar",
  "garudas-squall-aasimar": "plumekith-aasimar",
  "healers-halo-aasimar": "halo-aasimar",
  "tranquil-sanctuary-aasimar": "idyllkin-aasimar",
  // «any aasimar lineage feat» — родословных черт в legacy шесть.
  "summon-nephilim-kin-aasimar": [
    "angelkin-aasimar",
    "lawbringer-aasimar",
    "musetouched-aasimar",
    "emberkin-aasimar",
    "idyllkin-aasimar",
    "plumekith-aasimar",
  ],


  /* --- Оружейные линии народов, заведённые 5 сентября -------------------
   * Сверка требований показала дыру в самих данных: у шести народов из
   * тринадцати была только «Владение <народным> оружием», а средней и высшей
   * ступени не было вовсе. Ступени добавлены по Core Rulebook (дварфы стр. 37,
   * эльфы 41, гномы 45, полурослики 53, орки 59), «Колючий стручок» — по
   * Ancestry Guide стр. 43, «Норное красноречие» — по Core Rulebook стр. 44.
   * Заодно «Звериное красноречие» вернулось к книжному виду: в наборе оно
   * стояло ремастерным (1 уровень, без требования), в книге это 5 уровень
   * после «Норного красноречия».
   */
  "dwarven-weapon-cunning": "dwarven-weapon-familiarity",
  "dwarven-weapon-expertise": "dwarven-weapon-familiarity",
  "elven-weapon-elegance-elf": "elven-weapon-familiarity-elf",
  "elven-weapon-expertise-elf": "elven-weapon-familiarity-elf",
  "elven-weapon-elegance-half-elf": "elven-weapon-familiarity-half-elf",
  "elven-weapon-expertise-half-elf": "elven-weapon-familiarity-half-elf",
  "gnome-weapon-innovator": "gnome-weapon-familiarity",
  "gnome-weapon-expertise": "gnome-weapon-familiarity",
  "animal-elocutionist": "burrow-elocutionist",
  "halfling-weapon-trickster": "halfling-weapon-familiarity",
  "halfling-weapon-expertise": "halfling-weapon-familiarity",
  "orc-weapon-carnage": "orc-weapon-familiarity",
  "orc-weapon-expertise": "orc-weapon-familiarity",
  "thorned-seedpod": "seedpod",

  /* тифлинги */
  // Тифлинг приведён к legacy 8 сентября, следом за аазимаром: у каждой магии
  // крови своя родословная, а «Дверь исчадия» требований в книге не имеет.
  "eternal-wings-nephilim-tiefling": "divine-wings-tiefling",
  "daemon-magic-tiefling": "grimspawn-tiefling",
  "demon-magic-tiefling": "pitborn-tiefling",
  "devil-magic-tiefling": "hellspawn-tiefling",
  "qlippoth-magic-tiefling": "riftmarked-tiefling",
  "rakshasa-magic-tiefling": "beastbrood-tiefling",
  "velstrac-magic-tiefling": "shackleborn-tiefling",
  "finest-trick-tiefling": "devil-in-plain-sight-tiefling",
  // «any tiefling lineage feat» — родословных черт в legacy шесть.
  "summon-nephilim-kin-tiefling": [
    "grimspawn-tiefling",
    "pitborn-tiefling",
    "hellspawn-tiefling",
    "beastbrood-tiefling",
    "riftmarked-tiefling",
    "shackleborn-tiefling",
  ],
};

/**
 * Владение навыком у черт, которые навыковыми не считаются.
 *
 * Ранг навыка выводится из уровня только у черт навыков — у классовых черт
 * такой лестницы нет. Но требование по навыку у них встречается: «Улучшенное
 * отбрасывание» монаха требует мастерской Атлетики (Core Rulebook pg. 163), и
 * без этой записи черта предлагалась всем подряд.
 *
 * Замеченное в ремастере не берём: там у той же черты требование другое
 * («Knockback Strike»), а игра у нас по книге.
 */
export const FEAT_SKILL_REQ: Record<
  string,
  { skill: string; rank: ProficiencyRank }
> = {
  "improved-knockback": { skill: "Атлетика", rank: "master" },

  /* --- Расовые черты с требованием по навыку, сверка 5 сентября ---------
   * Тем же запросом к AoN. Здесь ранг не выводится лестницей уровней — у
   * расовых черт её нет, — а взят из строки требования: «Expert in Crafting»
   * у «Дварфского усиления», «Legendary in Stealth» у «Теневого двойника».
   * Требования вида «эксперт в Обмане ИЛИ в Запугивании» («Диверсант ловушек»)
   * не записаны: одну половину выбрать нельзя, а обе сразу требовать нечестно.
   */
  "dwarven-reinforcement": { skill: "Изготовление", rank: "expert" },
  "spark-fist": { skill: "Изготовление", rank: "expert" },
  battleforger: { skill: "Изготовление", rank: "master" },
  "crafters-instinct": { skill: "Изготовление", rank: "master" },
  "forest-stealth-elf": { skill: "Скрытность", rank: "expert" },
  "forest-stealth-half-elf": { skill: "Скрытность", rank: "expert" },
  "inventive-offensive": { skill: "Изготовление", rank: "trained" },
  "empathetic-plea": { skill: "Дипломатия", rank: "trained" },
  "snare-setter": { skill: "Изготовление", rank: "trained" },
  grovel: { skill: "Обман", rank: "trained" },
  "snare-genius": { skill: "Изготовление", rank: "expert" },
  "vicious-snares": { skill: "Изготовление", rank: "expert" },
  "springing-leaper": { skill: "Атлетика", rank: "expert" },
  "no-evidence": { skill: "Выживание", rank: "expert" },
  "predators-growl": { skill: "Запугивание", rank: "expert" },
  "shadow-self": { skill: "Скрытность", rank: "legendary" },
  "mask-of-pain": { skill: "Запугивание", rank: "expert" },

  /* --- Изобретатель ------------------------------------------------------
   * В книге «Обратная разработка» требует экспертного Ремесла, в ремастере —
   * обученного. Игра у нас по книге.
   */
  "reverse-engineer": { skill: "Изготовление", rank: "expert" },
  "gadget-specialist": { skill: "Изготовление", rank: "expert" },
};

const ABILITY_LABEL: Record<string, string> = {
  strength: "Сила",
  dexterity: "Ловкость",
  constitution: "Телосложение",
  intelligence: "Интеллект",
  wisdom: "Мудрость",
  charisma: "Харизма",
};

interface AbilityScores {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface FeatRequirement {
  /** Минимальный уровень персонажа. */
  level: number;
  /** Класс, если черта классовая. */
  className?: string;
  /** Народ, если черта расовая. */
  raceName?: string;
  /** Навык и ранг, если черта требует владения навыком. */
  skill?: { name: string; rank: ProficiencyRank };
  /** Навык выбирает сам игрок — проверить по листу нельзя. */
  skillIsChoice?: boolean;
  /** Характеристика не ниже значения. */
  ability?: { name: keyof AbilityScores; label: string; value: number };
  /** Другая черта, которую нужно взять раньше (если требование одно). */
  featId?: string;
  /** Черты-предшественники: достаточно любой из списка. */
  featIds?: string[];
  /** Требование к мировоззрению: ось и человеческая формулировка. */
  alignment?: { axis: AlignmentAxis; label: string };
  /** Требование к божеству: дескриптор, источник и формулировка. */
  deity?: DeityRequirement;
  /** Требование к классовому выбору: муза, инстинкт, ремесло и подобное. */
  choice?: { key: string; options: string[]; label: string };
}

/** Что нужно, чтобы взять черту. */
export function featRequirement(feat: Feat): FeatRequirement {
  const req: FeatRequirement = { level: feat.level };
  if (feat.type === "class" && feat.className) req.className = feat.className;
  if (feat.type === "race" && feat.raceName) req.raceName = feat.raceName;

  const abilityReq = FEAT_ABILITY_REQ[feat.id];
  if (abilityReq) {
    req.ability = {
      name: abilityReq.ability,
      label: ABILITY_LABEL[abilityReq.ability] ?? abilityReq.ability,
      value: abilityReq.value,
    };
  }
  const featReq = FEAT_FEAT_REQ[feat.id];
  if (featReq) {
    const ids = typeof featReq === "string" ? [featReq] : featReq;
    if (ids.length > 0) {
      req.featIds = ids;
      if (ids.length === 1) req.featId = ids[0];
    }
  }

  const alignmentReq = FEAT_ALIGNMENT_REQ[feat.id];
  if (alignmentReq) req.alignment = alignmentReq;

  const deityReq = FEAT_DEITY_REQ[feat.id];
  if (deityReq) req.deity = deityReq;

  const choiceReq = FEAT_CHOICE_REQ[feat.id];
  if (choiceReq) {
    req.choice = {
      ...choiceReq,
      label: classChoiceLabel(choiceReq.key, choiceReq.options),
    };
  }

  // Навык у черты, которая навыковой не считается: у неё нет лестницы уровней,
  // поэтому требование записано прямо.
  const directSkill = FEAT_SKILL_REQ[feat.id];
  if (directSkill) req.skill = { name: directSkill.skill, rank: directSkill.rank };

  if (feat.type === "skill") {
    const skill = SKILL_FEAT_SKILL[feat.id];
    const rank = rankForLevel(feat.level);
    if (skill === ANY_SKILL || skill === TRADITION_SKILL) {
      req.skill = { name: skill, rank };
      req.skillIsChoice = true;
    } else if (skill) {
      req.skill = { name: skill, rank };
      req.skillIsChoice = skill === LORE_SKILL;
    }
  }

  return req;
}

/** Подпись требования по навыку: «Атлетика — эксперт». */
export function skillRequirementLabel(req: FeatRequirement): string | null {
  if (!req.skill) return null;
  const rank = RANK_LABEL[req.skill.rank];
  if (req.skill.name === ANY_SKILL) return `любой навык — ${rank}`;
  if (req.skill.name === TRADITION_SKILL) {
    return `навык традиции — ${rank}`;
  }
  return `${req.skill.name} — ${rank}`;
}
