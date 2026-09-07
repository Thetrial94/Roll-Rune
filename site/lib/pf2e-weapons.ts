/**
 * Таблица оружия Second Edition (Core Rulebook): кости урона, тип урона,
 * свойства (финт, ловкое, метательное, propulsive, досягаемость и т.д.),
 * дальность и группа. Используется движком расчёта атак, чтобы боевые
 * параметры брались из данных предмета, а не угадывались по описанию.
 *
 * Поиск по названию предмета регистронезависимый и идёт по ключевым словам,
 * отсортированным по убыванию длины, поэтому «длинный лук» не матчится как
 * «лук», а «боевой топор» — раньше, чем «топор».
 */

export type WeaponCategory = "простое" | "воинское" | "продвинутое" | "безоружное";
export type DamageType = "колющий" | "рубящий" | "дробящий";

/** Свойства оружия PF2e, влияющие на расчёты. */
export type WeaponTrait =
  | "финт" // finesse — атака по большему из Силы и Ловкости
  | "ловкое" // agile
  | "метательное" // thrown — добавляет полную Силу к урону
  | "propulsive" // добавляет половину Силы к урону
  | "досягаемость" // reach
  | "смертельное" // deadly
  | "фатальное" // fatal
  | "универсальное" // versatile
  | "залповое" // volley
  | "перезарядка" // reload
  | "двуручное" // two-hand
  | "разоружающее" // disarm
  | "цепкое" // grapple
  | "подсечка" // trip
  | "толкающее" // shove
  | "рубящее-веером" // sweep
  | "силовое" // forceful
  | "спаренное" // twin
  | "нелетальное" // nonlethal
  | "монах" // monk — работает с монашескими чертами
  | "турнирное" // jousting — верхом после разгона
  | "смертоносный-бросок"; // backstabber и т.п. (прочие, на урон не влияют)

export interface Pf2eWeapon {
  /** Ключевое слово для поиска в названии предмета (нижний регистр). */
  key: string;
  name: string;
  category: WeaponCategory;
  group: string;
  damageDice: string; // напр. "1к6"
  damageType: DamageType;
  traits: WeaponTrait[];
  /** Дальность в футах для дистанционного/метательного оружия. */
  range?: number;
}

// «Тяжёлого цепа» тут больше нет: в Second Edition такого оружия не
// существует, это оружие первой редакции. Проверено запросом к AoN — ноль
// записей с таким именем.
//
// Отдельной группы «арбалет» в книге тоже нет: арбалеты входят в группу луков
// (Core Rulebook отдаёт им Weapon Group: Bow), а группа Crossbow появилась
// только в ремастере. Группа решает, какая критическая специализация
// срабатывает и какие черты на группу оружия подходят, так что это не
// косметика.
const WEAPONS: Pf2eWeapon[] = [
  // --- Простое ближнее ---
  { key: "кинжал", name: "Кинжал", category: "простое", group: "нож", damageDice: "1к4", damageType: "колющий", traits: ["ловкое", "финт", "метательное", "универсальное"], range: 10 },
  // Был «Боевой нож» — оружие, которого в книге нет: 1к4 колющего с финтом,
  // метанием и смертельным. Ближе всего к нему звёздный нож, им и стал.
  { key: "звёздный нож", name: "Звёздный нож", category: "воинское", group: "нож", damageDice: "1к4", damageType: "колющий", traits: ["ловкое", "финт", "метательное", "смертельное", "универсальное"], range: 20 },
  { key: "дубина", name: "Дубина", category: "простое", group: "дубина", damageDice: "1к6", damageType: "дробящий", traits: ["метательное"], range: 10 },
  { key: "посох", name: "Боевой посох", category: "простое", group: "дубина", damageDice: "1к4", damageType: "дробящий", traits: ["двуручное"] },
  { key: "копьё", name: "Копьё", category: "простое", group: "копьё", damageDice: "1к6", damageType: "колющий", traits: ["метательное"], range: 20 },
  { key: "короткий меч", name: "Короткий меч", category: "воинское", group: "меч", damageDice: "1к6", damageType: "колющий", traits: ["ловкое", "финт", "универсальное"] },
  { key: "булава", name: "Булава", category: "простое", group: "дубина", damageDice: "1к6", damageType: "дробящий", traits: ["толкающее"] },
  { key: "молот", name: "Лёгкий молот", category: "простое", group: "молот", damageDice: "1к6", damageType: "дробящий", traits: ["ловкое", "метательное"], range: 20 },
  { key: "серп", name: "Серп", category: "простое", group: "нож", damageDice: "1к4", damageType: "рубящий", traits: ["ловкое", "финт", "подсечка"] },

  // --- Воинское ближнее ---
  { key: "длинный меч", name: "Длинный меч", category: "воинское", group: "меч", damageDice: "1к8", damageType: "рубящий", traits: ["универсальное"] },
  { key: "боевой топор", name: "Боевой топор", category: "воинское", group: "топор", damageDice: "1к8", damageType: "рубящий", traits: ["рубящее-веером"] },
  { key: "топор", name: "Топор", category: "воинское", group: "топор", damageDice: "1к6", damageType: "рубящий", traits: ["ловкое", "метательное", "рубящее-веером"], range: 10 },
  // Дубинки (Sap) в таблице не было, хотя плут владеет ею с первого уровня по
  // книге: Core Rulebook, Martial, Club, 1d6 B, Agile Nonlethal.
  { key: "дубинка", name: "Дубинка", category: "воинское", group: "дубина", damageDice: "1к6", damageType: "дробящий", traits: ["ловкое", "нелетальное"] },
  { key: "рапира", name: "Рапира", category: "воинское", group: "меч", damageDice: "1к6", damageType: "колющий", traits: ["смертельное", "разоружающее", "финт"] },
  // Секира — двуручный greataxe, 1к12. Раньше здесь стояло 1к8, то есть
  // числа боевого топора: варвар с секирой бил на четыре кости слабее книги.
  { key: "секира", name: "Секира", category: "воинское", group: "топор", damageDice: "1к12", damageType: "рубящий", traits: ["двуручное", "рубящее-веером"] },
  // Ключи длиннее общих: «кавалерийское копьё» не должно находиться как
  // «копьё», а «тяжёлый цеп» — как «цеп», иначе оружие считается чужими
  // числами. Поиск по таблице берёт самое длинное совпадение.
  { key: "кавалерийское копьё", name: "Кавалерийское копьё", category: "воинское", group: "копьё", damageDice: "1к8", damageType: "колющий", traits: ["двуручное", "смертельное", "досягаемость", "турнирное"] },
  { key: "боевой молот", name: "Боевой молот", category: "воинское", group: "молот", damageDice: "1к8", damageType: "дробящий", traits: ["толкающее"] },
  { key: "цеп", name: "Цеп", category: "воинское", group: "цеп", damageDice: "1к6", damageType: "дробящий", traits: ["разоружающее", "рубящее-веером", "подсечка"] },
  { key: "глефа", name: "Глефа", category: "воинское", group: "древковое", damageDice: "1к8", damageType: "рубящий", traits: ["досягаемость", "смертельное", "силовое"] },
  { key: "алебарда", name: "Алебарда", category: "воинское", group: "древковое", damageDice: "1к10", damageType: "колющий", traits: ["досягаемость", "универсальное", "двуручное"] },
  { key: "боевая кирка", name: "Боевая кирка", category: "воинское", group: "кирка", damageDice: "1к6", damageType: "колющий", traits: ["фатальное"] },
  { key: "двуручный меч", name: "Двуручный меч", category: "воинское", group: "меч", damageDice: "1к12", damageType: "рубящий", traits: ["двуручное", "универсальное"] },
  { key: "фальчион", name: "Фальчион", category: "воинское", group: "меч", damageDice: "1к10", damageType: "рубящий", traits: ["двуручное", "силовое", "рубящее-веером"] },
  { key: "скимитар", name: "Скимитар", category: "воинское", group: "меч", damageDice: "1к6", damageType: "рубящий", traits: ["силовое", "рубящее-веером"] },
  { key: "полуторный меч", name: "Полуторный меч", category: "воинское", group: "меч", damageDice: "1к8", damageType: "рубящий", traits: ["двуручное"] },
  { key: "эльфийский кривой", name: "Эльфийский кривой клинок", category: "воинское", group: "меч", damageDice: "1к8", damageType: "рубящий", traits: ["двуручное", "финт", "силовое"] },
  { key: "дварфийский боевой топор", name: "Дварфийский боевой топор", category: "продвинутое", group: "топор", damageDice: "1к8", damageType: "рубящий", traits: ["двуручное", "рубящее-веером"] },
  { key: "кукри", name: "Кукри", category: "воинское", group: "нож", damageDice: "1к6", damageType: "рубящий", traits: ["ловкое", "финт", "подсечка"] },
  { key: "кама", name: "Кама", category: "воинское", group: "нож", damageDice: "1к6", damageType: "рубящий", traits: ["ловкое", "подсечка", "монах"] },
  { key: "плеть", name: "Плеть", category: "воинское", group: "цеп", damageDice: "1к4", damageType: "рубящий", traits: ["досягаемость", "финт", "подсечка", "разоружающее"] },
  { key: "моргенштерн", name: "Моргенштерн", category: "простое", group: "дубина", damageDice: "1к6", damageType: "колющий", traits: ["универсальное"] },
  { key: "трезубец", name: "Трезубец", category: "воинское", group: "копьё", damageDice: "1к8", damageType: "колющий", traits: ["метательное"], range: 20 },
  { key: "коса", name: "Коса", category: "воинское", group: "древковое", damageDice: "1к10", damageType: "рубящий", traits: ["подсечка", "смертельное"] },
  { key: "композитн", name: "Длинный композитный лук", category: "воинское", group: "лук", damageDice: "1к8", damageType: "колющий", traits: ["смертельное", "propulsive", "залповое", "двуручное"], range: 100 },
  { key: "боевой шест", name: "Боевой шест", category: "воинское", group: "дубина", damageDice: "1к8", damageType: "дробящий", traits: ["досягаемость", "подсечка", "двуручное"] },

  // --- Дистанционное ---
  { key: "длинный лук", name: "Длинный лук", category: "воинское", group: "лук", damageDice: "1к8", damageType: "колющий", traits: ["смертельное", "залповое", "двуручное"], range: 100 },
  { key: "короткий лук", name: "Короткий лук", category: "воинское", group: "лук", damageDice: "1к6", damageType: "колющий", traits: ["смертельное", "двуручное"], range: 60 },
  { key: "составной лук", name: "Составной длинный лук", category: "воинское", group: "лук", damageDice: "1к8", damageType: "колющий", traits: ["смертельное", "propulsive", "залповое", "двуручное"], range: 100 },
  { key: "составной короткий", name: "Составной короткий лук", category: "воинское", group: "лук", damageDice: "1к6", damageType: "колющий", traits: ["смертельное", "propulsive", "двуручное"], range: 60 },
  { key: "арбалет", name: "Арбалет", category: "простое", group: "лук", damageDice: "1к8", damageType: "колющий", traits: ["перезарядка"], range: 120 },
  { key: "ручной арбалет", name: "Ручной арбалет", category: "простое", group: "лук", damageDice: "1к6", damageType: "колющий", traits: ["перезарядка"], range: 60 },
  { key: "тяжёлый арбалет", name: "Тяжёлый арбалет", category: "простое", group: "лук", damageDice: "1к10", damageType: "колющий", traits: ["перезарядка"], range: 120 },
  { key: "праща", name: "Праща", category: "простое", group: "праща", damageDice: "1к6", damageType: "дробящий", traits: ["propulsive", "перезарядка"], range: 50 },
  { key: "дротик", name: "Дротик", category: "простое", group: "дротик", damageDice: "1к4", damageType: "колющий", traits: ["ловкое", "метательное"], range: 20 },
  { key: "метательное копьё", name: "Метательное копьё", category: "простое", group: "дротик", damageDice: "1к6", damageType: "колющий", traits: ["метательное"], range: 30 },
];

const WEAPON_INDEX = [...WEAPONS].sort((a, b) => b.key.length - a.key.length);

/** Находит запись оружия по названию предмета (по вхождению ключевого слова). */
/**
 * Группы оружия, встречающиеся в таблице. Из них строится выбор воина при
 * мастерском владении: список берётся из данных, а не выписывается руками,
 * иначе добавленное оружие новой группы в выбор бы не попало.
 */
export const WEAPON_GROUPS: string[] = [
  ...new Set(WEAPONS.map((w) => w.group)),
].sort((a, b) => a.localeCompare(b, "ru"));

/**
 * Ищет оружие по названию предмета: побеждает совпадение, начавшееся раньше, а
 * при равном начале — более длинное. Одной длины ключа мало — так «полулатный
 * доспех» находился как «латный доспех» в таблице брони.
 */
export function findWeapon(itemName: string): Pf2eWeapon | null {
  const n = (itemName ?? "").toLowerCase();
  if (!n) return null;
  let best: Pf2eWeapon | null = null;
  let bestAt = Number.MAX_SAFE_INTEGER;
  for (const w of WEAPON_INDEX) {
    const at = n.indexOf(w.key);
    if (at < 0) continue;
    if (at < bestAt) {
      best = w;
      bestAt = at;
    }
  }
  return best;
}

export function weaponHasTrait(itemName: string, trait: WeaponTrait): boolean {
  return findWeapon(itemName)?.traits.includes(trait) ?? false;
}

/** Оружие с финтом атакует по большему из Силы и Ловкости. */
export function weaponUsesFinesse(itemName: string): boolean {
  return weaponHasTrait(itemName, "финт");
}

/**
 * Прибавка Силы к урону дистанционного/метательного оружия по PF2e:
 * метательное — полная Сила; propulsive — половина (округление вниз для
 * положительной, полная для отрицательной); луки и арбалеты — ноль.
 */
export function rangedStrengthDamage(itemName: string, strMod: number): number {
  const w = findWeapon(itemName);
  if (!w) return 0;
  if (w.traits.includes("метательное")) return strMod;
  if (w.traits.includes("propulsive")) {
    return strMod >= 0 ? Math.floor(strMod / 2) : strMod;
  }
  return 0;
}
