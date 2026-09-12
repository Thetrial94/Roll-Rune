/**
 * Портреты фишек, лежащие в сборке.
 *
 * У фишки на карте три вида облика, по старшинству: своя картинка, которую
 * мастер загрузил руками; портрет из набора; и, если ничего нет, кружок со
 * значком или первой буквой имени.
 *
 * Портрет — это короткий ключ, а не картинка: он весит десяток байт, поэтому
 * спокойно уезжает в синхронизацию и на стол игрокам, а сами файлы лежат в
 * каждой сборке. Своя картинка так не может — она хранится как data:URL и
 * остаётся на устройстве.
 *
 * Ключи существ совпадают с ключами записей бестиария (`goblin-warrior`,
 * `harpy`), поэтому фишка, поставленная из боя, находит свой портрет сама.
 * Ключи с приставкой `npc-` — роли, которых в бестиарии нет (разбойник,
 * стражник, наёмник), `folk-` — народы с ремеслом и без, `hero-` — ремесло
 * без народа, `beast-` — питомцы, `foe-` — противники, до которых бестиарий
 * не дошёл (нежить, чудовища). Всё это мастер выбирает руками.
 */

import { TOKEN_ART_KEYS } from "@/lib/token-art-list";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import type { MapToken } from "@/lib/map-store";

export { TOKEN_ART_KEYS };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const KEYS = new Set(TOKEN_ART_KEYS);

export function hasTokenArt(key: string | null | undefined): boolean {
  return !!key && KEYS.has(key);
}

/** Адрес файла портрета. Пустая строка, если такого портрета нет. */
export function tokenArtUrl(key: string | null | undefined): string {
  return hasTokenArt(key) ? `${BASE}/tokens/${key}.webp` : "";
}

/**
 * Что рисовать в круге фишки. Своя картинка мастера главнее набора: её
 * выбирали осознанно.
 */
export function tokenImageUrl(token: {
  avatar?: string | null;
  art?: string | null;
}): string {
  if (token.avatar) return token.avatar;
  return tokenArtUrl(token.art);
}

/** Питомцы: спутники и фамильяры со своими портретами. */
const BEAST_LABEL: Record<string, string> = {
  "beast-wolf": "Волк",
  "beast-bear": "Медведь",
  "beast-panther": "Пантера",
  "beast-hawk": "Ястреб",
  "beast-raven": "Ворон",
  "beast-cat": "Кошка",
  "beast-snake": "Змея",
  "beast-toad": "Жаба",
  "beast-fox": "Лиса",
  "beast-badger": "Барсук",
  "beast-horse": "Лошадь",
  "beast-dromaeosaur": "Дромеозавр",
  "beast-ape": "Обезьяна",
  "beast-arboreal": "Древесный росток",
  "beast-bat": "Летучая мышь",
  "beast-boar": "Кабан",
  "beast-crocodile": "Крокодил",
  "beast-drake": "Ездовой дрейк",
  "beast-scorpion": "Скорпион",
  "beast-shark": "Акула",
};

/** Названия ролей, которых нет в бестиарии, — для выбора портрета. */
const NPC_LABEL: Record<string, string> = {
  "npc-bandit": "Разбойник",
  "npc-bandit-2": "Разбойник с тесаком",
  "npc-bandit-woman": "Разбойница",
  "npc-bandit-chief": "Главарь шайки",
  "npc-bandit-youth": "Молодой разбойник",
  "npc-guard": "Городской стражник",
  "npc-guard-woman": "Стражница",
  "npc-guard-captain": "Капитан стражи",
  "npc-mercenary": "Наёмник",
  "npc-mercenary-woman": "Наёмница",
  "npc-archer": "Лучник",
  "npc-knight": "Рыцарь",
  "npc-cultist": "Культист",
  "npc-cult-leader": "Глава культа",
  "npc-priest": "Жрец",
  "npc-mage": "Наёмный маг",
  "npc-thug": "Громила",
  "npc-assassin": "Убийца",
  "npc-scout": "Разведчик",
  "npc-pirate": "Пират",
  "npc-hunter": "Охотник",
  "npc-noble": "Дворянин",
  "npc-innkeeper": "Трактирщик",
  "npc-smith": "Кузнец",
  "npc-veteran": "Ветеран",
  "npc-monk": "Странствующий монах",
  "npc-frost-queen": "Ледяная королева",
};

/** Народы: ключ вида `folk-elf`, `folk-elf-2`, `folk-elf-rogue`. */
const FOLK_LABEL: Record<string, string> = {
  human: "Человек",
  elf: "Эльф",
  dwarf: "Дварф",
  halfling: "Полурослик",
  "half-orc": "Полуорк",
  gnome: "Гном",
  "half-elf": "Полуэльф",
  aasimar: "Аазимар",
  tiefling: "Тифлинг",
  catfolk: "Кошка-человек",
  kobold: "Кобольд",
  goblin: "Гоблин",
  "goblin-hero": "Гоблин",
  // Родословные из Advanced Player's Guide.
  leshy: "Леший",
  orc: "Орк",
  ratfolk: "Ратфолк",
  tengu: "Тэнгу",
  lizardfolk: "Ящеролюд",
  hobgoblin: "Хобгоблин",
};

/** Классы: вторая половина ключа вида `folk-elf-rogue`. */
const CLASS_LABEL: Record<string, string> = {
  fighter: "воин",
  wizard: "волшебник",
  rogue: "плут",
  cleric: "жрец",
  ranger: "следопыт",
  champion: "чемпион",
  barbarian: "варвар",
  bard: "бард",
  monk: "монах",
  sorcerer: "чародей",
  druid: "друид",
  // Двенадцатый класс основной книги и ремёсла из других книг.
  alchemist: "алхимик",
  investigator: "следователь",
  oracle: "оракул",
  swashbuckler: "дуэлянт",
  witch: "ведьма",
  inventor: "изобретатель",
};

/**
 * Названия противников, которых нет в бестиарии. Мастер ставит их на карту
 * руками: нежить, чудовища и народы, до которых у бестиария не дошли руки.
 */
const FOE_LABEL: Record<string, string> = {
  "foe-shadow": "Тень",
  "foe-dragonkin": "Драконид",
  "foe-dark-elf": "Тёмный эльф",
  "foe-satyr": "Сатир",
  "foe-dryad": "Дриада",
  "foe-goliath": "Голиаф",
  "foe-medusa": "Медуза",
  "foe-minotaur": "Минотавр",
  "foe-cyclops": "Циклоп",
  "foe-centaur": "Кентавр",
  "foe-naga": "Нага",
  "foe-merfolk": "Мерфолк",
  "foe-sea-elf": "Морской эльф",
  "foe-sea-king": "Морской царь",
  "foe-mind-eater": "Пожиратель разума",
  "foe-bugbear": "Багбир",
  "foe-serpentfolk": "Змеелюд",
  "foe-kholo": "Кхоло",
  "foe-sea-devil": "Морской дьявол",
  "foe-vampire": "Вампир",
  "foe-werewolf": "Оборотень",
  "foe-mummy": "Мумия",
  "foe-wraith": "Умертвие",
  "foe-banshee": "Банши",
  "foe-revenant": "Восставший",
  "foe-lich": "Лич",
  "foe-ghost": "Призрак",
  "foe-specter": "Спектр",
  "foe-dread-knight": "Рыцарь ужаса",
  "foe-bone-knight": "Костяной рыцарь",
  "foe-demon-lord": "Владыка демонов",
  "foe-shadow-demon": "Теневой демон",
  // Четвёрка справочника: эти ключи спрашивает `world-art.ts` по записи
  // бестиария («bestiary/wyvern» → «foe-wyvern»), а не бестиарий боевой.
  "foe-wyvern": "Виверна",
  "foe-troll": "Тролль",
  "foe-griffon": "Грифон",
  "foe-mimic": "Мимик",
};

/**
 * Название по ключу народа. Ключей четыре вида: просто народ, народ с
 * ремеслом и любой из них со вторым лицом на конце («-2»). Разбирать
 * приходится с конца: у половины народов в ключе дефис («half-orc»), и
 * делить по первому дефису нельзя.
 */
function folkLabel(rest: string): string | null {
  let body = rest;
  let variant = "";

  const last = body.lastIndexOf("-");
  if (last > 0 && /^\d+$/.test(body.slice(last + 1))) {
    variant = `, вариант ${body.slice(last + 1)}`;
    body = body.slice(0, last);
  } else if (last > 0 && (body.endsWith("-m") || body.endsWith("-f"))) {
    // Лица, нарисованные под пол: суффикс `-m`/`-f` подбор ищет сам, а человеку
    // надо сказать словом. Без этого семьдесят четыре лица показывались в
    // галерее выбора голым ключом — поймала проверка «у каждого портрета
    // человеческое название».
    variant = body.endsWith("-m") ? ", мужское" : ", женское";
    body = body.slice(0, last);
  }

  const cut = body.lastIndexOf("-");
  if (cut > 0) {
    const head = body.slice(0, cut);
    const tail = body.slice(cut + 1);
    if (FOLK_LABEL[head] && CLASS_LABEL[tail]) {
      return `${FOLK_LABEL[head]}, ${CLASS_LABEL[tail]}${variant}`;
    }
  }
  return FOLK_LABEL[body] ? `${FOLK_LABEL[body]}${variant}` : null;
}

/** Человеческое название портрета: имя существа из бестиария, роли или народа. */
export function tokenArtLabel(key: string): string {
  const creature = BESTIARY_CREATURES.find((c) => c.id === key);
  if (creature) return creature.name;
  if (NPC_LABEL[key]) return NPC_LABEL[key];
  if (BEAST_LABEL[key]) return BEAST_LABEL[key];
  if (FOE_LABEL[key]) return FOE_LABEL[key];
  if (key.startsWith("folk-")) {
    const label = folkLabel(key.slice("folk-".length));
    if (label) return label;
  }
  if (key.startsWith("hero-")) {
    const cls = CLASS_LABEL[key.slice("hero-".length)];
    if (cls) return cls.charAt(0).toUpperCase() + cls.slice(1);
  }
  return key;
}

/** Набор для выбора: сначала люди и прочие роли, потом существа по алфавиту. */
export function tokenArtGallery(): { key: string; label: string; npc: boolean }[] {
  // Порядок: сперва роли (разбойник, стражник), потом народы с ремеслом,
  // потом существа бестиария. За столом чаще нужны первые.
  const group = (key: string) =>
    key.startsWith("npc-") || key.startsWith("beast-")
      ? 0
      : key.startsWith("folk-") || key.startsWith("hero-")
        ? 1
        : 2;

  return TOKEN_ART_KEYS.map((key) => ({
    key,
    label: tokenArtLabel(key),
    npc: group(key) < 2,
  })).sort((a, b) => {
    const byGroup = group(a.key) - group(b.key);
    if (byGroup !== 0) return byGroup;
    return a.label.localeCompare(b.label, "ru");
  });
}

/**
 * Замены портретов: пока у записи бестиария нет своей картинки, фишка берёт
 * близкий по облику портрет из набора — это лучше пустого кружка с буквой.
 *
 * **Сейчас список пуст, и это хорошо.** В нём было двадцать пять записей, и
 * каждая означала подмену: феникс показывался ястребом, совомедведь — медведем,
 * кракен — баомалом, умертвие — призраком. 12 сентября всем двадцати пяти
 * нарисовали свои лица, и замены стали не нужны.
 *
 * Своя картинка побеждает замену сама: `artForCreature` проверяет ключ первым.
 * Поэтому устаревшая запись ничего не ломает — она просто врёт тому, кто читает
 * этот файл. За этим следит проверка: замена не может называть существо, у
 * которого свой портрет уже есть.
 */
const CREATURE_ART_ALIAS: Record<string, string> = {};

/** Замены напоказ: по ним проверка следит, что список не протух. */
export const CREATURE_ART_ALIASES = CREATURE_ART_ALIAS;

/** Портрет для фишки, поставленной из боя: по записи бестиария. */
export function artForCreature(creatureId: string | null | undefined): string | null {
  if (hasTokenArt(creatureId)) return creatureId!;
  const alias = creatureId ? CREATURE_ART_ALIAS[creatureId] : undefined;
  return hasTokenArt(alias) ? alias! : null;
}

/** Есть ли у фишки хоть какое-то изображение. */
export function hasTokenImage(token: Pick<MapToken, "avatar" | "art">): boolean {
  return tokenImageUrl(token) !== "";
}
