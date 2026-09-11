/**
 * Лицо персонажа.
 *
 * Портрет подбирается сам: эльф-плут получает эльфа-плута, не нажимая ничего.
 * Игрок может выбрать другое лицо из набора или загрузить своё — тогда в
 * персонаже лежит ключ или картинка, и подбор больше не вмешивается.
 *
 * Подбор идёт по цепочке замен, а не по точному совпадению: набор рисуется
 * постепенно, и пока «эльфа-плута» нет, сгодится просто эльф, а если нет и
 * его — плут любого народа. Не нашлось ничего — остаётся кружок с буквой,
 * как было раньше. Благодаря этому каждая новая картинка делает приложение
 * чуть красивее и ничего по дороге не ломает.
 */

import { hasTokenArt, tokenArtUrl } from "@/lib/token-art";
import { artGender } from "@/lib/token-art-gender";

/** Раса на листе персонажа записана по-русски: сводим к ключу набора. */
const RACE_KEY: Record<string, string> = {
  человек: "human",
  люди: "human",
  эльф: "elf",
  эльфы: "elf",
  дварф: "dwarf",
  дварфы: "dwarf",
  полурослик: "halfling",
  полурослики: "halfling",
  гном: "gnome",
  гномы: "gnome",
  полуэльф: "half-elf",
  полуэльфы: "half-elf",
  полуорк: "half-orc",
  полуорки: "half-orc",
  тифлинг: "tiefling",
  тифлинги: "tiefling",
  аасимар: "aasimar",
  аазимар: "aasimar",
  аазимары: "aasimar",
  кобольд: "kobold",
  кобольды: "kobold",
  гоблин: "goblin",
  гоблины: "goblin",
  леший: "leshy",
  лешие: "leshy",
  "кошка-человек": "catfolk",
  "кошки-люди": "catfolk",
  орк: "orc",
  орки: "orc",
  ратфолк: "ratfolk",
  тэнгу: "tengu",
  ящеролюд: "lizardfolk",
  хобгоблин: "hobgoblin",
};

/** То же для класса. */
const CLASS_KEY: Record<string, string> = {
  воин: "fighter",
  волшебник: "wizard",
  плут: "rogue",
  жрец: "cleric",
  следопыт: "ranger",
  чемпион: "champion",
  варвар: "barbarian",
  бард: "bard",
  монах: "monk",
  чародей: "sorcerer",
  друид: "druid",
  алхимик: "alchemist",
  следователь: "investigator",
  оракул: "oracle",
  дуэлянт: "swashbuckler",
  ведьма: "witch",
  изобретатель: "inventor",
};

function normalize(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/ё/g, "е");
}

export function raceKey(race: string | null | undefined): string | null {
  const key = normalize(race);
  return RACE_KEY[key] ?? RACE_KEY[key.replace(/е/g, "ё")] ?? null;
}

export function classKey(characterClass: string | null | undefined): string | null {
  const key = normalize(characterClass);
  return CLASS_KEY[key] ?? null;
}

/** Пол персонажа. Пусто — не указан, как у персонажей, заведённых раньше. */
export type Gender = "male" | "female";

export interface PortraitSource {
  portrait?: string | null;
  /** Народ. У персонажей, заведённых раньше, здесь может лежать наследие. */
  heritage?: string | null;
  /** Наследие поверх народа: у полуэльфа и полуорка есть свои лица в наборе. */
  versatileHeritage?: string | null;
  characterClass?: string | null;
  gender?: Gender | null;
}

/** Суффикс ключа набора по полу: folk-elf-ranger-f. */
const GENDER_SUFFIX: Record<Gender, string> = { male: "m", female: "f" };

/** Номера вторых лиц: `folk-elf-rogue-2`, `-3`, … Больше шести не встречается. */
const VARIANT_SLOTS = [2, 3, 4, 5, 6];

/**
 * Ключи-кандидаты по народу, ремеслу и полу — от точного к общему.
 *
 * Набор рисовался без пометки пола, но он смешанный: у половины сочетаний
 * лицо мужское, у половины женское. Поэтому пол учитывается двумя способами
 * сразу. Во-первых, ключи с суффиксом `-m` и `-f` — это дорисованные лица
 * второго прохода. Во-вторых, у ключей без суффикса пол известен из промпта,
 * которым их рисовали (`token-art-gender.ts`), и такой ключ подходит, только
 * если совпадает.
 *
 * Порядок один и тот же для обоих полов: сначала точное сочетание нужного
 * пола, потом народ, потом ремесло. В самом конце — цепочка без учёта пола:
 * лучше чужое лицо, чем кружок с буквой, и ровно так работало до появления
 * пола вовсе.
 */
export function portraitCandidates(character: PortraitSource): string[] {
  // Наследие важнее народа: у полуэльфа и полуорка в наборе своё лицо, и оно
  // ближе, чем человеческое. Поле возили с самого разделения народов и
  // наследий, но подбор его не читал.
  const race =
    raceKey(character.versatileHeritage) ?? raceKey(character.heritage);
  const cls = classKey(character.characterClass);
  const gender = character.gender ?? null;
  const keys: string[] = [];
  const add = (key: string) => {
    if (!keys.includes(key)) keys.push(key);
  };

  const neutral: string[] = [];
  if (race && cls) neutral.push(`folk-${race}-${cls}`);
  if (race) neutral.push(`folk-${race}`);
  if (cls) neutral.push(`hero-${cls}`);

  if (gender) {
    const g = GENDER_SUFFIX[gender];
    // Дорисованные лица нужного пола.
    if (race && cls) add(`folk-${race}-${cls}-${g}`);
    /*
     * Второе лицо того же сочетания, если пол у него подходящий.
     *
     * Варианты копятся сами: классовая серия 11 сентября отправила в них сто
     * пять прежних портретов. Подбор их не смотрел вовсе — и зря: у эльфа-плута
     * второе лицо может оказаться ровно того пола, которого не хватает, а
     * подбор вместо него уходил на общее лицо народа.
     *
     * Вариант того же сочетания ближе, чем лицо народа без ремесла, поэтому
     * стоит сразу за дорисованным.
     */
    if (race && cls) {
      for (const n of VARIANT_SLOTS) {
        const key = `folk-${race}-${cls}-${n}`;
        if (artGender(key) === gender) add(key);
      }
    }
    if (race) add(`folk-${race}-${g}`);
    if (cls) add(`hero-${cls}-${g}`);
    // Старые лица, у которых пол совпал.
    for (const key of neutral) {
      if (artGender(key) === gender) add(key);
    }
  }

  // Запасной ход: любое подходящее по народу и ремеслу лицо.
  for (const key of neutral) add(key);
  return keys;
}

/** Ключ портрета, подобранного самим приложением. Null — подбирать нечего. */
export function autoPortraitKey(character: PortraitSource): string | null {
  return portraitCandidates(character).find(hasTokenArt) ?? null;
}

/**
 * Что показывать в кружке персонажа: адрес картинки или пустая строка, если
 * лица нет и надо рисовать букву имени.
 */
export function characterPortraitUrl(character: PortraitSource): string {
  const own = character.portrait?.trim();
  if (own) {
    if (own.startsWith("data:")) return own;
    if (hasTokenArt(own)) return tokenArtUrl(own);
    // Ключ есть, а картинки в этой сборке нет — не беда, подберём по расе.
  }
  const auto = autoPortraitKey(character);
  return auto ? tokenArtUrl(auto) : "";
}

/** Выбран ли портрет руками (ключом или своей картинкой). */
export function hasOwnPortrait(character: PortraitSource): boolean {
  const own = character.portrait?.trim();
  return !!own && (own.startsWith("data:") || hasTokenArt(own));
}


/* ------------------------------------------------------------------ */
/* Питомцы                                                             */
/* ------------------------------------------------------------------ */

/**
 * Вид питомца в ключ набора. Спутники и фамильяры лежат в
 * lib/companion-data.ts под своими именами; сюда вынесено соответствие,
 * чтобы волк получил волка, не заводя портрет руками.
 */
export const PET_KEY: Record<string, string> = {
  "companion-wolf": "beast-wolf",
  "companion-bear": "beast-bear",
  "companion-panther": "beast-panther",
  "companion-hawk": "beast-hawk",
  "companion-badger": "beast-badger",
  "companion-horse": "beast-horse",
  // Змея у спутника и у фамильяра одна и та же: рисовать её дважды незачем.
  "companion-snake": "beast-snake",
  "companion-dromaeosaur": "beast-dromaeosaur",
  "companion-ape": "beast-ape",
  "companion-arboreal": "beast-arboreal",
  "companion-bat": "beast-bat",
  "companion-boar": "beast-boar",
  "companion-crocodile": "beast-crocodile",
  "companion-drake": "beast-drake",
  "companion-scorpion": "beast-scorpion",
  "companion-shark": "beast-shark",
  "familiar-raven": "beast-raven",
  "familiar-cat": "beast-cat",
  "familiar-snake": "beast-snake",
  "familiar-toad": "beast-toad",
  "familiar-fox": "beast-fox",
};

/** Ключ портрета по виду питомца — или null, если вид неизвестен. */
export function petArtKey(type: string | null | undefined): string | null {
  const key = PET_KEY[normalize(type)];
  return key && hasTokenArt(key) ? key : null;
}

export interface PetPortraitSource {
  /** Что выбрал игрок: ключ набора, своя картинка или ничего. */
  portrait?: string | null;
  /** Вид из справочника: companion-wolf, familiar-raven и прочие. */
  type?: string | null;
}

/** Что показывать в кружке питомца. Пусто — рисуем букву имени. */
export function petPortraitUrl(pet: PetPortraitSource): string {
  const own = pet.portrait?.trim();
  if (own) {
    if (own.startsWith("data:")) return own;
    if (hasTokenArt(own)) return tokenArtUrl(own);
  }
  const auto = petArtKey(pet.type);
  return auto ? tokenArtUrl(auto) : "";
}
