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
 * Там, где портрета нет — виверна, тролль, мимик, боги и места, — остаётся
 * прежняя заглушка: пустая карточка честнее чужого лица.
 */

import { hasTokenArt, tokenArtUrl } from "@/lib/token-art";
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

  // Бестиарий: тот же портрет, что у фишки в бою.
  "bestiary/goblin": ["goblin-warrior"],
  "bestiary/dragon": ["ancient-mocking-dragon", "adult-rime-dragon"],
  "bestiary/lich": ["foe-lich"],
  "bestiary/chimera": ["chimera"],
  "bestiary/elemental": ["elemental-tsunami"],
  "bestiary/ghost": ["foe-ghost"],
  "bestiary/ghoul": ["foe-revenant"],
  "bestiary/ogre": ["hill-giant"],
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
  const key = worldArtKey(category, slug);
  return key ? tokenArtUrl(key) : "";
}
