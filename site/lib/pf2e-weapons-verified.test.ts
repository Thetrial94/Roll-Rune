import { describe, expect, it } from "vitest";
import { ALL_WEAPONS, findWeapon, type Pf2eWeapon } from "@/lib/pf2e-weapons";
import { shopData } from "@/lib/data";

/**
 * Таблица оружия, сверенная с Archives of Nethys 6 сентября 2026 года
 * (`type:Item AND weapon_category:… AND source:"Core Rulebook"`, поля damage /
 * weapon_group / trait / range).
 *
 * Числа отсюда идут прямо в броски атаки и урона, а сверялись они впервые.
 * Что нашлось:
 *
 *   • у булавы стояли свойства цепа — «разоружающее» и «рубящее-веером»
 *     вместо книжного «толкающее»;
 *   • у длинного лука было свойство «досягаемость» — свойство ближнего боя,
 *     которого у лука нет вовсе, а «смертельное к10» не было ни у одного из
 *     четырёх луков;
 *   • боевой шест числился колющим копьём вместо дробящей дубины и терял
 *     подсечку;
 *   • эльфийский кривой клинок стоял продвинутым и одноручным, хотя в книге он
 *     воинский и двуручный;
 *   • у камы был финт, которого в книге нет;
 *   • у посоха и полуторного меча «универсальное» подменяло «двуручное»: это
 *     разные свойства, и первое давало выбор типа урона, которого нет;
 *   • у фальчиона пропало «силовое», у кинжала — «универсальное»;
 *   • дварфийского боевого топора не было в таблице вовсе, хотя он продаётся:
 *     удар им считался как безоружный;
 *   • «Боевой нож» — оружие, которого в книге нет.
 *
 * Свойства сверяются те, что приложение умеет считать: финт, ловкое, метание,
 * propulsive, досягаемость, двуручное. Прочие («парирование», «монашеское»,
 * «нелетальное») на расчёты не влияют и в таблице не заведены.
 */
interface Verified {
  /** По какому названию предмета оружие находится в таблице. */
  lookup: string;
  damageDice: string;
  damageType: Pf2eWeapon["damageType"];
  category: Pf2eWeapon["category"];
  group: string;
  /** Свойства, которые обязаны быть. */
  traits: string[];
  /** Свойства, которых быть не должно. */
  notTraits?: string[];
  range?: number;
  book: string;
}

const VERIFIED: Verified[] = [
  /* --- Простое ближнее --- */
  { lookup: "дубина", damageDice: "1к6", damageType: "дробящий", category: "простое", group: "дубина", traits: ["метательное"], range: 10, book: "Club — 1d6 B, club, Thrown 10 ft." },
  { lookup: "кинжал", damageDice: "1к4", damageType: "колющий", category: "простое", group: "нож", traits: ["ловкое", "финт", "метательное", "универсальное"], range: 10, book: "Dagger — 1d4 P, knife, Agile Finesse Thrown 10 ft. Versatile S" },
  { lookup: "булава", damageDice: "1к6", damageType: "дробящий", category: "простое", group: "дубина", traits: ["толкающее"], notTraits: ["разоружающее", "рубящее-веером"], book: "Mace — 1d6 B, club, Shove" },
  { lookup: "моргенштерн", damageDice: "1к6", damageType: "дробящий", category: "простое", group: "дубина", traits: ["универсальное"], book: "Morningstar — 1d6 B, club, Versatile P" },
  { lookup: "серп", damageDice: "1к4", damageType: "рубящий", category: "простое", group: "нож", traits: ["ловкое", "финт", "подсечка"], book: "Sickle — 1d4 S, knife, Agile Finesse Trip" },
  { lookup: "копьё", damageDice: "1к6", damageType: "колющий", category: "простое", group: "копьё", traits: ["метательное"], range: 20, book: "Spear — 1d6 P, spear, Thrown 20 ft." },
  { lookup: "боевой посох", damageDice: "1к4", damageType: "дробящий", category: "простое", group: "дубина", traits: ["двуручное"], notTraits: ["универсальное"], book: "Staff — 1d4 B, club, Two-Hand 1d8" },
  { lookup: "короткий меч", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "меч", traits: ["ловкое", "финт", "универсальное"], book: "Shortsword — Core Rulebook, Martial, Sword, 1d6 P, Agile Finesse Versatile S" },
  { lookup: "дубинка", damageDice: "1к6", damageType: "дробящий", category: "воинское", group: "дубина", traits: ["ловкое", "нелетальное"], book: "Sap — Core Rulebook, Martial, Club, 1d6 B, Agile Nonlethal" },
  { lookup: "лёгкий молот", damageDice: "1к6", damageType: "дробящий", category: "воинское", group: "молот", traits: ["ловкое", "метательное"], range: 20, book: "Light Hammer — 1d6 B, hammer, Agile Thrown 20 ft." },

  /* --- Воинское ближнее --- */
  { lookup: "длинный меч", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "меч", traits: ["универсальное"], book: "Longsword — 1d8 S, sword, Versatile P" },
  { lookup: "боевой топор", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "топор", traits: ["рубящее-веером"], book: "Battle Axe — 1d8 S, axe, Sweep" },
  { lookup: "топор", damageDice: "1к6", damageType: "рубящий", category: "воинское", group: "топор", traits: ["ловкое", "метательное", "рубящее-веером"], range: 10, book: "Hatchet — 1d6 S, axe, Agile Sweep Thrown 10 ft." },
  { lookup: "секира", damageDice: "1к12", damageType: "рубящий", category: "воинское", group: "топор", traits: ["двуручное", "рубящее-веером"], book: "Greataxe — 1d12 S, axe, Sweep" },
  { lookup: "двуручный меч", damageDice: "1к12", damageType: "рубящий", category: "воинское", group: "меч", traits: ["двуручное", "универсальное"], book: "Greatsword — 1d12 S, sword, Versatile P" },
  { lookup: "полуторный меч", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "меч", traits: ["двуручное"], notTraits: ["универсальное"], book: "Bastard Sword — 1d8 S, sword, Two-Hand 1d12" },
  { lookup: "фальчион", damageDice: "1к10", damageType: "рубящий", category: "воинское", group: "меч", traits: ["двуручное", "силовое", "рубящее-веером"], book: "Falchion — 1d10 S, sword, Forceful Sweep" },
  { lookup: "скимитар", damageDice: "1к6", damageType: "рубящий", category: "воинское", group: "меч", traits: ["силовое", "рубящее-веером"], book: "Scimitar — 1d6 S, sword, Forceful Sweep" },
  { lookup: "рапира", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "меч", traits: ["смертельное", "разоружающее", "финт"], book: "Rapier — 1d6 P, sword, Deadly d8 Disarm Finesse" },
  { lookup: "боевой молот", damageDice: "1к8", damageType: "дробящий", category: "воинское", group: "молот", traits: ["толкающее"], book: "Warhammer — 1d8 B, hammer, Shove" },
  { lookup: "цеп", damageDice: "1к6", damageType: "дробящий", category: "воинское", group: "цеп", traits: ["разоружающее", "рубящее-веером", "подсечка"], book: "Flail — 1d6 B, flail, Disarm Sweep Trip" },
  { lookup: "плеть", damageDice: "1к4", damageType: "рубящий", category: "воинское", group: "цеп", traits: ["досягаемость", "финт", "подсечка", "разоружающее"], book: "Whip — 1d4 S, flail, Disarm Finesse Nonlethal Reach Trip" },
  { lookup: "глефа", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "древковое", traits: ["досягаемость", "смертельное", "силовое"], book: "Glaive — 1d8 S, polearm, Deadly d8 Forceful Reach" },
  { lookup: "алебарда", damageDice: "1к10", damageType: "колющий", category: "воинское", group: "древковое", traits: ["досягаемость", "универсальное", "двуручное"], book: "Halberd — 1d10 P, polearm, Reach Versatile S" },
  { lookup: "коса", damageDice: "1к10", damageType: "рубящий", category: "воинское", group: "древковое", traits: ["подсечка", "смертельное"], book: "Scythe — 1d10 S, polearm, Deadly d10 Trip" },
  { lookup: "кавалерийское копьё", damageDice: "1к8", damageType: "колющий", category: "воинское", group: "копьё", traits: ["двуручное", "смертельное", "досягаемость", "турнирное"], book: "Lance — Core Rulebook, Martial, Spear, 1d8 P, Deadly d8 Jousting 1d6 Reach, Hands 2" },
  { lookup: "трезубец", damageDice: "1к8", damageType: "колющий", category: "воинское", group: "копьё", traits: ["метательное"], range: 20, book: "Trident — 1d8 P, spear, Thrown 20 ft." },
  { lookup: "боевая кирка", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "кирка", traits: ["фатальное"], book: "Pick — 1d6 P, pick, Fatal d10" },
  { lookup: "кукри", damageDice: "1к6", damageType: "рубящий", category: "воинское", group: "нож", traits: ["ловкое", "финт", "подсечка"], book: "Kukri — 1d6 S, knife, Agile Finesse Trip" },
  { lookup: "кама", damageDice: "1к6", damageType: "рубящий", category: "воинское", group: "нож", traits: ["ловкое", "подсечка", "монах"], notTraits: ["финт"], book: "Kama — Core Rulebook, Martial, Uncommon, Knife, 1d6 S, Agile Monk Trip" },
  { lookup: "звёздный нож", damageDice: "1к4", damageType: "колющий", category: "воинское", group: "нож", traits: ["ловкое", "финт", "метательное", "смертельное", "универсальное"], range: 20, book: "Starknife — 1d4 P, knife, Agile Deadly d6 Finesse Thrown 20 ft. Versatile S" },
  { lookup: "боевой шест", damageDice: "1к8", damageType: "дробящий", category: "воинское", group: "дубина", traits: ["досягаемость", "подсечка", "двуручное"], book: "Bo Staff — 1d8 B, club, Monk Parry Reach Trip" },
  { lookup: "эльфийский кривой клинок", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "меч", traits: ["двуручное", "финт", "силовое"], book: "Elven Curve Blade — 1d8 S, sword, Elf Finesse Forceful, две руки" },

  /* --- Продвинутое --- */
  { lookup: "дварфийский боевой топор", damageDice: "1к8", damageType: "рубящий", category: "продвинутое", group: "топор", traits: ["двуручное", "рубящее-веером"], book: "Dwarven War Axe — 1d8 S, axe, Dwarf Sweep Two-Hand d12" },

  /* --- Дистанционное --- */
  { lookup: "длинный лук", damageDice: "1к8", damageType: "колющий", category: "воинское", group: "лук", traits: ["смертельное", "залповое", "двуручное"], notTraits: ["досягаемость", "propulsive"], range: 100, book: "Longbow — 1d8 P, bow, Deadly d10 Volley 30 ft., 100 ft." },
  // Одно и то же оружие книги под двумя именами: «Составной длинный лук» в
  // таблице и «Длинный композитный лук» — так он зовётся в магазине. Сверяем
  // оба имени, чтобы числа не разъехались между ними.
  { lookup: "составной длинный лук", damageDice: "1к8", damageType: "колющий", category: "воинское", group: "лук", traits: ["смертельное", "propulsive", "залповое", "двуручное"], range: 100, book: "Composite Longbow — 1d8 P, bow, Deadly d10 Propulsive Volley 30 ft., 100 ft." },
  { lookup: "длинный композитный лук", damageDice: "1к8", damageType: "колющий", category: "воинское", group: "лук", traits: ["смертельное", "propulsive", "залповое", "двуручное"], range: 100, book: "Composite Longbow — 1d8 P, bow, Deadly d10 Propulsive Volley 30 ft., 100 ft." },
  { lookup: "короткий лук", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "лук", traits: ["смертельное", "двуручное"], notTraits: ["propulsive"], range: 60, book: "Shortbow — 1d6 P, bow, Deadly d10, 60 ft." },
  { lookup: "составной короткий лук", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "лук", traits: ["смертельное", "propulsive", "двуручное"], range: 60, book: "Composite Shortbow — 1d6 P, bow, Deadly d10 Propulsive, 60 ft." },
  { lookup: "арбалет", damageDice: "1к8", damageType: "колющий", category: "простое", group: "лук", traits: ["перезарядка"], range: 120, book: "Crossbow — Core Rulebook, Simple, Bow, 1d8 P, Reload 1, 120 ft." },
  { lookup: "ручной арбалет", damageDice: "1к6", damageType: "колющий", category: "простое", group: "лук", traits: ["перезарядка"], range: 60, book: "Hand Crossbow — Core Rulebook, Simple, Bow, 1d6 P, Reload 1, 60 ft." },
  { lookup: "тяжёлый арбалет", damageDice: "1к10", damageType: "колющий", category: "простое", group: "лук", traits: ["перезарядка"], range: 120, book: "Heavy Crossbow — Core Rulebook, Simple, Bow, 1d10 P, Reload 2, 120 ft." },
  { lookup: "праща", damageDice: "1к6", damageType: "дробящий", category: "простое", group: "праща", traits: ["propulsive", "перезарядка"], range: 50, book: "Sling — 1d6 B, sling, Propulsive Reload 1, 50 ft." },
  { lookup: "дротик", damageDice: "1к4", damageType: "колющий", category: "простое", group: "дротик", traits: ["ловкое", "метательное"], range: 20, book: "Dart — 1d4 P, dart, Agile Thrown 20 ft." },
  { lookup: "метательное копьё", damageDice: "1к6", damageType: "колющий", category: "простое", group: "дротик", traits: ["метательное"], range: 30, book: "Javelin — 1d6 P, dart, Thrown 30 ft." },

  /* --- Остальное оружие Core Rulebook --- */
  { lookup: "боевой цеп", damageDice: "1к10", damageType: "дробящий", category: "воинское", group: "цеп", traits: ["двуручное"], book: "War Flail — 1d10 B, flail, Disarm Sweep Trip" },
  { lookup: "большая кирка", damageDice: "1к10", damageType: "колющий", category: "воинское", group: "кирка", traits: ["двуручное"], book: "Greatpick — 1d10 P, pick, Fatal 1d12" },
  { lookup: "вилка карманника", damageDice: "1к4", damageType: "колющий", category: "воинское", group: "копьё", traits: ["ловкое", "финт", "метательное"], range: 20, book: "Filcher's Fork — 1d4 P, spear, Agile Backstabber Deadly Finesse Halfling Thrown Uncommon" },
  { lookup: "гизарма", damageDice: "1к10", damageType: "рубящий", category: "воинское", group: "древковое", traits: ["досягаемость", "двуручное"], book: "Guisarme — 1d10 S, polearm, Reach Trip" },
  { lookup: "гномий крюкастый молот", damageDice: "1к6", damageType: "дробящий", category: "воинское", group: "молот", traits: ["двуручное"], book: "Gnome Hooked Hammer — 1d6 B, hammer, Gnome Trip Two-Hand Uncommon Versatile" },
  { lookup: "гномий хлыстобулав", damageDice: "1к6", damageType: "дробящий", category: "продвинутое", group: "цеп", traits: ["досягаемость"], book: "Gnome Flickmace — 1d6 B, flail, Gnome Reach Sweep Uncommon" },
  { lookup: "дага", damageDice: "1к4", damageType: "колющий", category: "воинское", group: "нож", traits: ["ловкое", "финт"], book: "Main-gauche — 1d4 P, knife, Agile Disarm Finesse Parry Versatile S" },
  { lookup: "длинное копьё", damageDice: "1к8", damageType: "колющий", category: "простое", group: "копьё", traits: ["досягаемость", "двуручное"], book: "Longspear — 1d8 P, spear, Reach" },
  { lookup: "духовая трубка", damageDice: "1", damageType: "колющий", category: "простое", group: "дротик", traits: ["ловкое"], range: 20, book: "Blowgun — 1 P, dart, Agile Nonlethal" },
  { lookup: "катана", damageDice: "1к6", damageType: "рубящий", category: "воинское", group: "меч", traits: ["двуручное"], book: "Katana — 1d6 S, sword, Deadly d8 Two-Hand 1d10 Uncommon Versatile P" },
  { lookup: "катар", damageDice: "1к4", damageType: "колющий", category: "простое", group: "нож", traits: ["ловкое"], book: "Katar — 1d4 P, knife, Agile Deadly d6 Monk Uncommon" },
  { lookup: "клановый кинжал", damageDice: "1к4", damageType: "колющий", category: "простое", group: "нож", traits: ["ловкое"], book: "Clan Dagger — 1d4 P, knife, Uncommon Agile Dwarf Parry Versatile B" },
  { lookup: "конеруб", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "древковое", traits: ["досягаемость", "двуручное"], book: "Horsechopper — 1d8 S, polearm, Goblin Reach Trip Uncommon Versatile P" },
  { lookup: "латная перчатка", damageDice: "1к4", damageType: "дробящий", category: "простое", group: "кулачное", traits: ["ловкое"], book: "Gauntlet — 1d4 B, brawling, Agile Free-Hand" },
  { lookup: "лёгкая булава", damageDice: "1к4", damageType: "дробящий", category: "простое", group: "дубина", traits: ["ловкое", "финт"], book: "Light Mace — 1d4 B, club, Agile Finesse Shove" },
  { lookup: "лёгкая кирка", damageDice: "1к4", damageType: "колющий", category: "воинское", group: "кирка", traits: ["ловкое"], book: "Light Pick — 1d4 P, pick, Agile Fatal 1d8" },
  { lookup: "молот-колотушка", damageDice: "1к12", damageType: "дробящий", category: "воинское", group: "молот", traits: ["двуручное"], book: "Maul — 1d12 B, hammer, Shove" },
  { lookup: "нунчаку", damageDice: "1к6", damageType: "дробящий", category: "воинское", group: "дубина", traits: ["финт"], book: "Nunchaku — 1d6 B, club, Backswing Disarm Finesse Monk Uncommon" },
  { lookup: "орочий кастетный кинжал", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "нож", traits: ["ловкое"], book: "Orc Knuckle Dagger — 1d6 P, knife, Agile Disarm Orc Uncommon" },
  { lookup: "орочий шеелом", damageDice: "1к8", damageType: "рубящий", category: "продвинутое", group: "топор", traits: [], book: "Orc Necksplitter — 1d8 S, axe, Forceful Orc Sweep Uncommon" },
  { lookup: "палица", damageDice: "1к10", damageType: "дробящий", category: "воинское", group: "дубина", traits: ["двуручное"], book: "Greatclub — 1d10 B, club, Backswing Shove" },
  { lookup: "пилозубая сабля", damageDice: "1к6", damageType: "рубящий", category: "продвинутое", group: "меч", traits: ["ловкое", "финт"], book: "Sawtooth Saber — 1d6 S, sword, Agile Finesse Twin Uncommon" },
  { lookup: "пращевой посох полуросликов", damageDice: "1к10", damageType: "дробящий", category: "воинское", group: "праща", traits: ["propulsive", "двуручное"], range: 80, book: "Halfling Sling Staff — 1d10 B, sling, Halfling Propulsive Uncommon" },
  { lookup: "рансер", damageDice: "1к10", damageType: "колющий", category: "воинское", group: "древковое", traits: ["досягаемость", "двуручное"], book: "Ranseur — 1d10 P, polearm, Disarm Reach" },
  { lookup: "сай", damageDice: "1к4", damageType: "колющий", category: "воинское", group: "нож", traits: ["ловкое", "финт"], book: "Sai — 1d4 P, knife, Agile Disarm Finesse Monk Uncommon Versatile B" },
  { lookup: "собакорез", damageDice: "1к6", damageType: "рубящий", category: "воинское", group: "меч", traits: ["ловкое", "финт"], book: "Dogslicer — 1d6 S, sword, Agile Backstabber Finesse Goblin Uncommon" },
  { lookup: "сюрикэн", damageDice: "1к4", damageType: "колющий", category: "воинское", group: "дротик", traits: ["ловкое", "метательное"], range: 20, book: "Shuriken — 1d4 P, dart, Agile Monk Thrown Uncommon" },
  { lookup: "храмовый меч", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "меч", traits: [], book: "Temple Sword — 1d8 S, sword, Monk Trip Uncommon" },
  { lookup: "шипованная перчатка", damageDice: "1к4", damageType: "колющий", category: "простое", group: "кулачное", traits: ["ловкое"], book: "Spiked Gauntlet — 1d4 P, brawling, Agile Free-Hand" },
  { lookup: "шипованная цепь", damageDice: "1к8", damageType: "рубящий", category: "воинское", group: "цеп", traits: ["финт", "двуручное"], book: "Spiked Chain — 1d8 S, flail, Disarm Finesse Trip Uncommon" },
  { lookup: "щитовой умбон", damageDice: "1к6", damageType: "дробящий", category: "воинское", group: "щит", traits: [], book: "Shield Boss — 1d6 B, shield, Attached to Shield" },
  { lookup: "щитовые шипы", damageDice: "1к6", damageType: "колющий", category: "воинское", group: "щит", traits: [], book: "Shield Spikes — 1d6 P, shield, Attached to Shield" },
];

describe("таблица оружия сверена с книгой", () => {
  it("сверено всё оружие книги, а не выборка", () => {
    expect(VERIFIED.length).toBeGreaterThanOrEqual(74);
  });

  it("каждое оружие находится по собственному названию", () => {
    // «Составной длинный лук» жил с ключом «составной лук», которого в его
    // собственном названии нет: удар им считался по обычному длинному луку и
    // терял propulsive — половину Силы к урону.
    const lost = ALL_WEAPONS.filter(
      (w) => findWeapon(w.name)?.name !== w.name,
    ).map((w) => `${w.name} → ${findWeapon(w.name)?.name ?? "ничего"}`);
    expect(lost, "оружие не находится по своему же названию").toEqual([]);
  });

  it("у каждой строки таблицы есть сверенная запись", () => {
    // Проверка в обратную сторону: прежде она шла только от сверенного списка
    // к таблице, и оружие, добавленное мимо сверки, было невидимо.
    const checked = new Set(VERIFIED.map((v) => findWeapon(v.lookup)?.name));
    const unchecked = ALL_WEAPONS.filter((w) => !checked.has(w.name)).map(
      (w) => w.name,
    );
    expect(unchecked, "оружие в таблице, но с ним никто не сверялся").toEqual(
      [],
    );
  });

  for (const w of VERIFIED) {
    it(`${w.lookup}: ${w.book}`, () => {
      const found = findWeapon(w.lookup);
      expect(found, `оружие «${w.lookup}» не находится в таблице`).toBeTruthy();
      expect(found!.damageDice, "кость урона").toBe(w.damageDice);
      expect(found!.damageType, "тип урона").toBe(w.damageType);
      expect(found!.category, "категория").toBe(w.category);
      expect(found!.group, "группа").toBe(w.group);
      for (const trait of w.traits) {
        expect(found!.traits, `нет свойства «${trait}»`).toContain(trait);
      }
      for (const trait of w.notTraits ?? []) {
        expect(found!.traits, `лишнее свойство «${trait}»`).not.toContain(trait);
      }
      if (w.range !== undefined) {
        expect(found!.range, "дальность").toBe(w.range);
      }
    });
  }

  it("«Тяжёлого цепа» и «Боевого ножа» в таблице нет", () => {
    // Оружие первой редакции и выдуманное: в книге ни того, ни другого нет.
    expect(findWeapon("тяжёлый цеп")?.name).not.toBe("Тяжёлый цеп");
    expect(findWeapon("боевой нож")?.name).not.toBe("Боевой нож");
  });

  it("у каждого оружия из магазина есть строка в таблице", () => {
    // Дварфийский боевой топор продавался, а в таблице его не было: удар им
    // считался как безоружный, без кости урона и без свойств.
    const missing = shopData
      .filter((i) => i.category === "weapon")
      .filter((i) => !findWeapon(i.name))
      .map((i) => i.name);
    expect(missing, "оружие продаётся, а числа взять неоткуда").toEqual([]);
  });
});
