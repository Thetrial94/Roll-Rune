/**
 * Щиты: твёрдость, ОЗ и порог поломки — и то, что происходит при «Блоке щитом».
 *
 * В приложении щит был только строкой на листе и бонусом к КД. Реакция «Блок
 * щитом» ничего не считала: щит не тратил твёрдость, не ломался и не мог быть
 * уничтожен. По правилам это работает так: щит предотвращает урон, равный своей
 * твёрдости, а остаток получают И персонаж, И щит — не пополам, а оба целиком.
 * Когда ОЗ щита падают до порога поломки, щит сломан и бонуса к КД больше не
 * даёт; на нуле — уничтожен.
 *
 * Числа взяты из карточек щитов в справочнике снаряжения приложения (Core
 * Rulebook): они уже сверялись при переводе магазина на вторую редакцию.
 */

export interface Pf2eShield {
  /** Ключевые слова названия, по которым щит узнаётся в строке листа. */
  keywords: string[];
  name: string;
  /** Бонус к КД, пока щит поднят. */
  acBonus: number;
  hardness: number;
  hp: number;
  /** Порог поломки: на этих ОЗ и ниже щит сломан. */
  brokenThreshold: number;
}

const SHIELDS: Pf2eShield[] = [
  {
    keywords: ["баклер"],
    name: "Баклер",
    acBonus: 1,
    hardness: 3,
    hp: 6,
    brokenThreshold: 3,
  },
  {
    keywords: ["деревянный щит", "деревянный"],
    name: "Деревянный щит",
    acBonus: 2,
    hardness: 3,
    hp: 12,
    brokenThreshold: 6,
  },
  {
    keywords: ["башенный щит", "башенный"],
    name: "Башенный щит",
    acBonus: 2,
    hardness: 5,
    hp: 20,
    brokenThreshold: 10,
  },
  {
    keywords: ["стальной щит", "стальной", "щит"],
    name: "Стальной щит",
    acBonus: 2,
    hardness: 5,
    hp: 20,
    brokenThreshold: 10,
  },
];

/**
 * Ищет щит по строке с листа. Порядок в таблице важен: «щит» стоит последним
 * ключевым словом, чтобы «деревянный щит» не находился как стальной.
 */
export function findShield(shieldName: string | undefined): Pf2eShield | null {
  const value = (shieldName ?? "").trim().toLowerCase();
  if (!value) return null;
  for (const shield of SHIELDS) {
    if (shield.keywords.some((k) => value.includes(k))) return shield;
  }
  return null;
}

export interface ShieldBlockResult {
  /** Сколько урона предотвращено твёрдостью. */
  prevented: number;
  /** Сколько урона всё же получил персонаж. */
  damageTaken: number;
  /** Сколько ОЗ потерял щит. */
  shieldDamage: number;
  /** ОЗ щита после блока. */
  shieldHp: number;
  broken: boolean;
  destroyed: boolean;
}

/**
 * Блок щитом. `currentHp` — сколько ОЗ у щита сейчас; не задано — целый щит.
 */
export function shieldBlock(
  shield: Pf2eShield,
  damage: number,
  currentHp?: number,
): ShieldBlockResult {
  const incoming = Math.max(0, Math.floor(damage));
  const prevented = Math.min(incoming, shield.hardness);
  const excess = incoming - prevented;
  const before = currentHp ?? shield.hp;
  const shieldHp = Math.max(0, before - excess);
  return {
    prevented,
    // Остаток проходит и по персонажу, и по щиту — оба получают его целиком.
    damageTaken: excess,
    shieldDamage: before - shieldHp,
    shieldHp,
    broken: shieldHp <= shield.brokenThreshold,
    destroyed: shieldHp === 0,
  };
}

/** Сломанный щит бонуса к КД не даёт. */
export function shieldAcBonus(
  shield: Pf2eShield,
  currentHp?: number,
): number {
  const hp = currentHp ?? shield.hp;
  return hp <= shield.brokenThreshold ? 0 : shield.acBonus;
}
