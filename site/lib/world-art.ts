/**
 * Лица в справочнике мира.
 *
 * У записей справочника до сих пор была цветная заглушка с названием: набора
 * портретов не существовало, и рисовать было нечего. Теперь он есть, и раса
 * показывает лицо своего народа, класс — лицо ремесла, а существо бестиария —
 * тот же портрет, который получает его фишка на карте.
 *
 * Соответствие задано руками, а не выведено из ключа: у справочника свои
 * адреса («goblin-race», «humans»), и совпадать с ключами набора им незачем.
 * Там, где портрета нет — боги, — остаётся прежняя заглушка: пустая карточка
 * честнее чужого лица.
 *
 * У мест картинка не лицо, а вид, и лежит она в другом наборе
 * (`lib/scene-art.ts`): рамка карточки 3:2, и портрет в неё не годится. Ключ
 * вида совпадает с адресом записи, поэтому сопоставлять руками нечего.
 */

import { hasTokenArt, tokenArtUrl, TOKEN_ART_KEYS } from "@/lib/token-art";
import { sceneArtKey, sceneArtUrl } from "@/lib/scene-art";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import type { WorldCategory } from "@/lib/data";

/** Ключи набора по адресу записи, от точного к запасному. */
const ART: Record<string, string[]> = {
  // Расы: общее лицо народа.
  "races/humans": ["folk-human"],
  "races/elves": ["folk-elf"],
  "races/dwarves": ["folk-dwarf"],
  "races/halflings": ["folk-halfling"],
  "races/half-orcs": ["folk-half-orc"],
  "races/gnomes": ["folk-gnome"],
  "races/half-elves": ["folk-half-elf"],
  "races/aasimars": ["folk-aasimar"],
  "races/tieflings": ["folk-tiefling"],
  "races/catfolk": ["folk-catfolk"],
  "races/kobolds": ["folk-kobold"],
  "races/goblin-race": ["folk-goblin-hero", "folk-goblin"],
  "races/leshy": ["folk-leshy"],

  // Классы: лицо ремесла без народа.
  "classes/fighter": ["hero-fighter"],
  "classes/wizard": ["hero-wizard"],
  "classes/rogue": ["hero-rogue"],
  "classes/cleric": ["hero-cleric"],
  "classes/ranger": ["hero-ranger"],
  "classes/champion": ["hero-champion"],
  "classes/barbarian": ["hero-barbarian"],
  "classes/bard": ["hero-bard"],
  "classes/monk": ["hero-monk"],
  "classes/sorcerer": ["hero-sorcerer"],
  "classes/druid": ["hero-druid"],
  // Отдельного лица «hero-inventor» в наборе нет — класс долго был спрятан, и
  // портрет для него не заказывали. Пока карточку держит гном-изобретатель из
  // народных лиц; появится «hero-inventor» — подхватится сам, он стоит первым.
  "classes/inventor": ["hero-inventor", "folk-gnome-inventor"],

  // Бестиарий: тот же портрет, что у фишки в бою.
  "bestiary/goblin": ["goblin-warrior"],
  "bestiary/dragon": ["ancient-mocking-dragon", "adult-rime-dragon"],
  "bestiary/lich": ["foe-lich"],
  "bestiary/chimera": ["chimera"],
  "bestiary/elemental": ["elemental-tsunami"],
  "bestiary/ghost": ["foe-ghost"],
  "bestiary/ghoul": ["foe-revenant"],
  "bestiary/ogre": ["hill-giant"],
  // Дорисовываются вторым заходом (docs/TOKEN-PROMPTS-BESTIARY-4.md). Пока
  // картинок нет, worldArtKey вернёт null и карточка покажет заглушку — так же,
  // как до этой записи.
  "bestiary/wyvern": ["foe-wyvern"],
  "bestiary/troll": ["foe-troll"],
  "bestiary/griffon": ["foe-griffon"],
  "bestiary/mimic": ["foe-mimic"],
};

/** Ключ портрета для записи справочника. Null — портрета нет, нужна заглушка. */
export function worldArtKey(
  category: WorldCategory | string,
  slug: string,
): string | null {
  return ART[`${category}/${slug}`]?.find(hasTokenArt) ?? null;
}

/** Адрес картинки для карточки: портрет из набора или пустая строка. */
export function worldArtUrl(
  category: WorldCategory | string,
  slug: string,
): string {
  // У мест картинка — вид, а не портрет: свой набор и свой адрес.
  const scene = sceneArtKey(String(category), slug);
  if (scene) return sceneArtUrl(scene);
  const key = worldArtKey(category, slug);
  return key ? tokenArtUrl(key) : "";
}

/* ------------------------------------------------------------------ */
/* Что предлагать на замену                                            */
/* ------------------------------------------------------------------ */

/**
 * Адрес расы в справочнике → ключ народа в наборе. Нужен, чтобы в карточке
 * «Люди» предлагались только люди: лиса и орк там ни к чему.
 */
const RACE_OF: Record<string, string> = {
  humans: "human",
  elves: "elf",
  dwarves: "dwarf",
  halflings: "halfling",
  "half-orcs": "half-orc",
  gnomes: "gnome",
  "half-elves": "half-elf",
  aasimars: "aasimar",
  tieflings: "tiefling",
  catfolk: "catfolk",
  kobolds: "kobold",
  "goblin-race": "goblin",
  leshy: "leshy",
};

/** Адрес класса совпадает с ключом ремесла: fighter, wizard и остальные. */
const CLASS_SLUGS = new Set([
  "fighter",
  "wizard",
  "rogue",
  "cleric",
  "ranger",
  "champion",
  "barbarian",
  "bard",
  "monk",
  "sorcerer",
  "druid",
]);

/** Хвост ключа без номера второго лица: `folk-human-bard-2` → `folk-human-bard`. */
function withoutVariant(key: string): string {
  const cut = key.lastIndexOf("-");
  if (cut > 0 && /^\d+$/.test(key.slice(cut + 1))) return key.slice(0, cut);
  return key;
}

/** Лицо этого народа: сам народ, его ремёсла и вторые лица. */
function isFolkOf(key: string, race: string): boolean {
  const head = `folk-${race}`;
  if (!key.startsWith(head)) return false;
  const tail = key.slice(head.length);
  // Пустой хвост — сам народ. Иначе хвост должен начинаться с дефиса, иначе
  // «folk-elf» поймал бы «folk-elfsomething».
  return tail === "" || tail.startsWith("-");
}

/** Лицо этого ремесла у любого народа. */
function isCraftOf(key: string, craft: string): boolean {
  if (key === `hero-${craft}`) return true;
  if (!key.startsWith("folk-")) return false;
  const body = withoutVariant(key);
  return body.endsWith(`-${craft}`);
}

/**
 * Что предлагать на замену для этой записи.
 *
 * Список набора большой, и показывать его целиком незачем: в карточке народа
 * нужны лица этого народа, в карточке ремесла — лица этого ремесла у разных
 * народов, в бестиарии — существа и противники. Пустой список означает, что
 * менять нечего: у богов и мест лиц не бывает.
 */
export function worldArtOptions(
  category: WorldCategory | string,
  slug: string,
): string[] {
  const race = RACE_OF[slug];
  if (category === "races" && race) {
    return TOKEN_ART_KEYS.filter((key) => isFolkOf(key, race));
  }
  if (category === "classes" && CLASS_SLUGS.has(slug)) {
    return TOKEN_ART_KEYS.filter((key) => isCraftOf(key, slug));
  }
  if (category === "bestiary") {
    const known = new Set(BESTIARY_CREATURES.map((c) => c.id));
    return TOKEN_ART_KEYS.filter((key) => key.startsWith("foe-") || known.has(key));
  }
  return [];
}
