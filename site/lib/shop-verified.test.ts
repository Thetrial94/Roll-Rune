import { describe, expect, it } from "vitest";
import { shopData } from "@/lib/data";
import { parsePriceToGold } from "@/lib/search-index";

/**
 * Цены, вес и уровень предметов магазина, сверенные с Archives of Nethys
 * 6 сентября 2026 года (`type:Item AND name:"…"`, поля price / bulk / level).
 *
 * Числа переписаны из источника, а не из нашего файла: запись, которую правят
 * «на глаз», должна ронять набор.
 *
 * Что нашлось при первой сверке — весь блок походного снаряжения был оценён не
 * в той монете. Факел, свеча и мел стоили серебром вместо меди, фляга и огниво
 * — золотом вместо меди, свисток серебром вместо меди, верёвка золотом вместо
 * серебра, стрелы и болты золотом вместо серебра. Тяжёлый арбалет стоил
 * пятьдесят золотых вместо четырёх, костюм исследователя — десять золотых
 * вместо серебряка, а «Чернила и перо» оказались книжным «Письменным набором»
 * за золотой, а не за восемь. Паёк в книге недельный, а не дневной.
 *
 * Магические предметы, зелья и алхимия сверку прошли без единой правки —
 * ошибались ровно те записи, что «и так понятно сколько стоят».
 */
interface Verified {
  slug: string;
  /** Цена строкой, как её пишет магазин. */
  price: string;
  /** Bulk в десятых: 1 Bulk = 10, L = 1, невесомый = 0. */
  bulkTenths: number;
  level: number;
  /** Как записано в книге — для человека, который будет сверять снова. */
  book: string;
}

const VERIFIED: Verified[] = [
  /* --- Походное снаряжение (Core Rulebook, стр. 288–292) --- */
  { slug: "torch", price: "1 мм", bulkTenths: 1, level: 0, book: "Torch — 1 cp, L" },
  { slug: "candle", price: "1 мм", bulkTenths: 0, level: 0, book: "Candle — 1 cp, —" },
  { slug: "chalk", price: "1 мм", bulkTenths: 0, level: 0, book: "Chalk — 1 cp (10 pieces), —" },
  { slug: "bedroll", price: "2 мм", bulkTenths: 1, level: 0, book: "Bedroll — 2 cp, L" },
  { slug: "waterskin", price: "5 мм", bulkTenths: 1, level: 0, book: "Waterskin — 5 cp, L" },
  { slug: "flint-and-steel", price: "5 мм", bulkTenths: 0, level: 0, book: "Flint and Steel — 5 cp, —" },
  { slug: "signal-whistle", price: "8 мм", bulkTenths: 0, level: 0, book: "Signal Whistle — 8 cp, —" },
  { slug: "rope", price: "5 см", bulkTenths: 1, level: 0, book: "Rope — 5 sp (50 ft.), L" },
  { slug: "rations", price: "4 см", bulkTenths: 1, level: 0, book: "Rations — 4 sp (1 week), L" },
  { slug: "ink-and-quill", price: "1 зм", bulkTenths: 1, level: 0, book: "Writing Set — 1 gp, L" },
  { slug: "arrows-20", price: "2 см", bulkTenths: 2, level: 0, book: "Arrows — 1 sp за 10, L" },
  { slug: "bolts-20", price: "2 см", bulkTenths: 2, level: 0, book: "Bolts — 1 sp за 10, L" },
  { slug: "backpack", price: "1 см", bulkTenths: 0, level: 0, book: "Backpack — 1 sp, —" },
  { slug: "sack", price: "1 мм", bulkTenths: 1, level: 0, book: "Sack — 1 cp, L" },
  { slug: "belt-pouch", price: "4 мм", bulkTenths: 0, level: 0, book: "Belt Pouch — 4 cp, —" },
  { slug: "crowbar", price: "5 см", bulkTenths: 1, level: 0, book: "Crowbar — 5 sp, L" },
  { slug: "grappling-hook", price: "1 см", bulkTenths: 1, level: 0, book: "Grappling Hook — 1 sp, L" },
  { slug: "climbing-kit", price: "5 см", bulkTenths: 10, level: 0, book: "Climbing Kit — 5 sp, 1" },
  { slug: "healers-tools", price: "5 зм", bulkTenths: 10, level: 0, book: "Healer's Tools — 5 gp, 1" },
  { slug: "repair-kit", price: "2 зм", bulkTenths: 10, level: 0, book: "Repair Kit — 2 gp, 1" },
  { slug: "thieves-tools", price: "3 зм", bulkTenths: 1, level: 0, book: "Thieves' Tools — 3 gp, L" },
  { slug: "caltrops", price: "3 см", bulkTenths: 1, level: 0, book: "Caltrops — 3 sp, L" },
  { slug: "compass", price: "1 зм", bulkTenths: 0, level: 0, book: "Compass — 1 gp, —" },
  { slug: "chest", price: "6 см", bulkTenths: 20, level: 0, book: "Chest — 6 sp, 2" },

  /* --- Одежда (Core Rulebook, стр. 287–291) --- */
  { slug: "travelers-outfit", price: "1 см", bulkTenths: 0, level: 0, book: "Clothing (Ordinary) — 1 sp, —" },
  { slug: "explorers-outfit", price: "1 см", bulkTenths: 1, level: 0, book: "Clothing (Explorer's) — 1 sp, L" },
  { slug: "nobles-outfit", price: "2 зм", bulkTenths: 1, level: 0, book: "Clothing (Fine) — 2 gp, L" },
  { slug: "cold-weather-outfit", price: "4 см", bulkTenths: 1, level: 0, book: "Clothing (Winter) — 4 sp, L" },

  /* --- Оружие и броня (Core Rulebook, стр. 275–283) --- */
  { slug: "longsword", price: "1 зм", bulkTenths: 10, level: 0, book: "Longsword — 1 gp, 1" },
  { slug: "shortsword", price: "9 см", bulkTenths: 1, level: 0, book: "Shortsword — 9 sp, L" },
  { slug: "dagger", price: "2 см", bulkTenths: 1, level: 0, book: "Dagger — 2 sp, L" },
  { slug: "greataxe", price: "2 зм", bulkTenths: 20, level: 0, book: "Greataxe — 2 gp, 2" },
  { slug: "composite-longbow", price: "20 зм", bulkTenths: 20, level: 0, book: "Composite Longbow — 20 gp, 2" },
  { slug: "heavy-crossbow", price: "4 зм", bulkTenths: 20, level: 0, book: "Heavy Crossbow — 4 gp, 2" },
  { slug: "flail", price: "8 см", bulkTenths: 10, level: 0, book: "Flail — 8 sp, 1" },
  { slug: "leather-armor", price: "2 зм", bulkTenths: 10, level: 0, book: "Leather Armor — 2 gp, 1" },
  { slug: "full-plate", price: "30 зм", bulkTenths: 40, level: 2, book: "Full Plate — ур. 2, 30 gp, 4" },
  { slug: "splint-mail", price: "13 зм", bulkTenths: 30, level: 1, book: "Splint Mail — ур. 1, 13 gp, 3" },
  { slug: "half-plate", price: "18 зм", bulkTenths: 30, level: 1, book: "Half Plate — ур. 1, 18 gp, 3" },
  { slug: "padded-armor", price: "2 см", bulkTenths: 1, level: 0, book: "Padded Armor — 2 sp, L" },
  { slug: "studded-leather", price: "3 зм", bulkTenths: 10, level: 0, book: "Studded Leather Armor — 3 gp, 1" },
  { slug: "hide-armor", price: "2 зм", bulkTenths: 20, level: 0, book: "Hide Armor — 2 gp, 2" },
  { slug: "chain-shirt", price: "5 зм", bulkTenths: 10, level: 0, book: "Chain Shirt — 5 gp, 1" },
  { slug: "chainmail", price: "6 зм", bulkTenths: 20, level: 0, book: "Chain Mail — 6 gp, 2" },
  { slug: "scale-mail", price: "4 зм", bulkTenths: 20, level: 0, book: "Scale Mail — 4 gp, 2" },
  { slug: "breastplate", price: "8 зм", bulkTenths: 20, level: 0, book: "Breastplate — 8 gp, 2" },
  { slug: "buckler", price: "1 зм", bulkTenths: 1, level: 0, book: "Buckler — 1 gp, L" },
  { slug: "wooden-shield", price: "1 зм", bulkTenths: 10, level: 0, book: "Wooden Shield — 1 gp, 1" },
  { slug: "heavy-steel-shield", price: "2 зм", bulkTenths: 10, level: 0, book: "Steel Shield — 2 gp, 1" },
  { slug: "tower-shield", price: "10 зм", bulkTenths: 40, level: 0, book: "Tower Shield — 10 gp, 4" },

  /* --- Оружие (Core Rulebook, стр. 280–283) --- */
  { slug: "battleaxe", price: "1 зм", bulkTenths: 10, level: 0, book: "Battle Axe — 1 gp, 1" },
  { slug: "warhammer", price: "1 зм", bulkTenths: 10, level: 0, book: "Warhammer — 1 gp, 1" },
  { slug: "rapier", price: "2 зм", bulkTenths: 10, level: 0, book: "Rapier — 2 gp, 1" },
  { slug: "scimitar", price: "1 зм", bulkTenths: 10, level: 0, book: "Scimitar — 1 gp, 1" },
  { slug: "light-crossbow", price: "3 зм", bulkTenths: 10, level: 0, book: "Crossbow — 3 gp, 1" },
  { slug: "spear", price: "1 см", bulkTenths: 10, level: 0, book: "Spear — 1 sp, 1" },
  { slug: "morningstar", price: "1 зм", bulkTenths: 10, level: 0, book: "Morningstar — 1 gp, 1" },
  { slug: "falchion", price: "3 зм", bulkTenths: 20, level: 0, book: "Falchion — 3 gp, 2" },
  { slug: "glaive", price: "1 зм", bulkTenths: 20, level: 0, book: "Glaive — 1 gp, 2" },
  { slug: "halberd", price: "2 зм", bulkTenths: 20, level: 0, book: "Halberd — 2 gp, 2" },
  { slug: "lance", price: "1 зм", bulkTenths: 20, level: 0, book: "Lance — 1 gp, 2" },
  { slug: "whip", price: "1 см", bulkTenths: 10, level: 0, book: "Whip — 1 sp, 1" },
  { slug: "scythe", price: "2 зм", bulkTenths: 20, level: 0, book: "Scythe — 2 gp, 2" },
  { slug: "kama", price: "1 зм", bulkTenths: 1, level: 0, book: "Kama — 1 gp, L" },
  { slug: "kukri", price: "6 см", bulkTenths: 1, level: 0, book: "Kukri — 6 sp, L" },
  { slug: "trident", price: "1 зм", bulkTenths: 10, level: 0, book: "Trident — 1 gp, 1" },
  { slug: "shortbow", price: "3 зм", bulkTenths: 10, level: 0, book: "Shortbow — 3 gp, 1" },
  { slug: "bastard-sword", price: "4 зм", bulkTenths: 10, level: 0, book: "Bastard Sword — 4 gp, 1" },
  { slug: "greatsword", price: "2 зм", bulkTenths: 20, level: 0, book: "Greatsword — 2 gp, 2" },
  { slug: "handaxe", price: "4 см", bulkTenths: 1, level: 0, book: "Hatchet — 4 sp, L" },
  { slug: "longbow", price: "6 зм", bulkTenths: 20, level: 0, book: "Longbow — 6 gp, 2" },
  { slug: "mace", price: "1 зм", bulkTenths: 10, level: 0, book: "Mace — 1 gp, 1" },
  { slug: "sickle", price: "2 см", bulkTenths: 1, level: 0, book: "Sickle — 2 sp, L" },
  { slug: "dwarven-waraxe", price: "3 зм", bulkTenths: 20, level: 0, book: "Dwarven War Axe — 3 gp, 2" },
  { slug: "elven-curve-blade", price: "4 зм", bulkTenths: 20, level: 0, book: "Elven Curve Blade — 4 gp, 2" },
  // В книге у посоха цена не указана вовсе («—»): его подбирают, а не покупают.
  { slug: "quarterstaff", price: "0 зм", bulkTenths: 10, level: 0, book: "Staff — цена «—», 1" },

  /* --- Алхимия и зелья --- */
  { slug: "alchemists-fire", price: "3 зм", bulkTenths: 1, level: 1, book: "Alchemist's Fire (lesser) — ур. 1, 3 gp, L" },
  { slug: "acid-flask", price: "3 зм", bulkTenths: 1, level: 1, book: "Acid Flask (lesser) — ур. 1, 3 gp, L" },
  { slug: "holy-water", price: "3 зм", bulkTenths: 1, level: 1, book: "Holy Water — ур. 1, 3 gp, L" },
  { slug: "smokestick", price: "3 зм", bulkTenths: 1, level: 1, book: "Smokestick (lesser) — ур. 1, 3 gp, L" },
  { slug: "tanglefoot-bag", price: "3 зм", bulkTenths: 1, level: 1, book: "Tanglefoot Bag (lesser) — ур. 1, 3 gp, L" },
  { slug: "sunrod", price: "15 зм", bulkTenths: 1, level: 1, book: "Everburning Torch — ур. 1, 15 gp, L" },
  { slug: "antidote-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Antidote (lesser) — ур. 1, 3 gp, L" },
  { slug: "antiplague-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Antiplague (lesser) — ур. 1, 3 gp, L" },
  { slug: "truth-potion", price: "46 зм", bulkTenths: 1, level: 6, book: "Truth Potion — ур. 6, 46 gp, L" },
  { slug: "healing-potion-minor", price: "4 зм", bulkTenths: 1, level: 1, book: "Healing Potion (minor) — ур. 1, 4 gp, L" },
  { slug: "healing-potion-lesser", price: "12 зм", bulkTenths: 1, level: 3, book: "Healing Potion (lesser) — ур. 3, 12 gp, L" },
  { slug: "healing-potion-moderate", price: "50 зм", bulkTenths: 1, level: 6, book: "Healing Potion (moderate) — ур. 6, 50 gp, L" },
  { slug: "healing-potion-greater", price: "400 зм", bulkTenths: 1, level: 12, book: "Healing Potion (greater) — ур. 12, 400 gp, L" },
  { slug: "healing-potion-major", price: "5000 зм", bulkTenths: 1, level: 18, book: "Healing Potion (major) — ур. 18, 5000 gp, L" },
  { slug: "elixir-of-life-minor", price: "3 зм", bulkTenths: 1, level: 1, book: "Elixir of Life (minor) — ур. 1, 3 gp, L" },
  { slug: "elixir-of-life-lesser", price: "30 зм", bulkTenths: 1, level: 5, book: "Elixir of Life (lesser) — ур. 5, 30 gp, L" },
  { slug: "elixir-of-life-moderate", price: "150 зм", bulkTenths: 1, level: 9, book: "Elixir of Life (moderate) — ур. 9, 150 gp, L" },
  { slug: "elixir-of-life-greater", price: "600 зм", bulkTenths: 1, level: 13, book: "Elixir of Life (greater) — ур. 13, 600 gp, L" },

  /* --- Магические предметы --- */
  { slug: "bag-of-holding-i", price: "75 зм", bulkTenths: 10, level: 4, book: "Bag of Holding (Type I) — ур. 4, 75 gp, 1" },
  { slug: "cloak-of-elvenkind", price: "360 зм", bulkTenths: 1, level: 7, book: "Cloak of Elvenkind — ур. 7, 360 gp, L" },
  { slug: "boots-of-elvenkind", price: "145 зм", bulkTenths: 1, level: 5, book: "Boots of Elvenkind — ур. 5, 145 gp, L" },
  { slug: "goggles-of-night", price: "150 зм", bulkTenths: 1, level: 5, book: "Goggles of Night — ур. 5, 150 gp, L" },
  { slug: "hat-of-disguise", price: "30 зм", bulkTenths: 0, level: 2, book: "Hat of Disguise — ур. 2, 30 gp, —" },
  { slug: "winged-boots", price: "850 зм", bulkTenths: 1, level: 10, book: "Winged Boots — ур. 10, 850 gp, L" },
  { slug: "boots-of-speed", price: "3000 зм", bulkTenths: 1, level: 13, book: "Boots of Speed — ур. 13, 3000 gp, L" },
  { slug: "bracers-of-armor-i", price: "450 зм", bulkTenths: 1, level: 8, book: "Bracers of Armor I — ур. 8, 450 gp, L" },
  { slug: "ring-of-energy-resistance", price: "245 зм", bulkTenths: 0, level: 6, book: "Ring of Energy Resistance — ур. 6, 245 gp, —" },
  { slug: "ring-of-the-ram", price: "220 зм", bulkTenths: 0, level: 6, book: "Ring of the Ram — ур. 6, 220 gp, —" },
  { slug: "rope-of-climbing", price: "45 зм", bulkTenths: 1, level: 3, book: "Rope of Climbing (lesser) — ур. 3, 45 gp, L" },
  { slug: "staff-of-fire", price: "60 зм", bulkTenths: 10, level: 3, book: "Staff of Fire — ур. 3, 60 gp, 1" },
  { slug: "staff-of-healing", price: "90 зм", bulkTenths: 10, level: 4, book: "Staff of Healing — ур. 4, 90 gp, 1" },
  { slug: "belt-of-giant-strength", price: "15000 зм", bulkTenths: 1, level: 17, book: "Belt of Giant Strength — ур. 17, 15000 gp, L" },
  { slug: "circlet-of-persuasion", price: "15000 зм", bulkTenths: 1, level: 17, book: "Circlet of Persuasion — ур. 17, 15000 gp, —" },
  { slug: "warding-tattoo", price: "140 зм", bulkTenths: 0, level: 5, book: "Warding Tattoo — ур. 5, 140 gp, — (Secrets of Magic)" },
  { slug: "holy-avenger", price: "4500 зм", bulkTenths: 10, level: 14, book: "Holy Avenger — ур. 14, 4500 gp, 1" },
];

describe("магазин сверен с книгой", () => {
  const byslug = new Map(shopData.map((i) => [i.slug, i]));

  it("сверен весь набор, а не выборка", () => {
    // Одежда и «Тяжёлый цеп» были из первой редакции: девять записей заменены
    // на четыре книжных, а вместо них заведено двенадцать настоящих предметов
    // походного снаряжения, которых в наборе не было.
    expect(shopData.length).toBeGreaterThanOrEqual(100);
    const unverified = shopData
      .filter((i) => !VERIFIED.some((v) => v.slug === i.slug))
      .map((i) => i.slug);
    expect(unverified, "не сверено с книгой").toEqual([]);
  });

  for (const item of VERIFIED) {
    it(`${item.slug}: ${item.book}`, () => {
      const ours = byslug.get(item.slug);
      expect(ours, `нет предмета ${item.slug}`).toBeTruthy();
      expect(ours!.price, "цена").toBe(item.price);
      expect(ours!.bulkTenths, "вес").toBe(item.bulkTenths);
      expect(ours!.level, "уровень").toBe(item.level);
    });
  }

  it("медная монета считается в золоте правильно", () => {
    // Разбор цены знал про медь и раньше, но в наборе не было ни одной медной
    // цены: всё походное снаряжение стоило серебром или золотом.
    expect(parsePriceToGold("1 мм")).toBeCloseTo(0.01);
    expect(parsePriceToGold("5 мм")).toBeCloseTo(0.05);
    expect(parsePriceToGold("5 см")).toBeCloseTo(0.5);
    const copper = shopData.filter((i) => /мм/.test(i.price));
    expect(copper.length).toBeGreaterThanOrEqual(7);
  });

  it("цены записаны монетами, которые магазин умеет разбирать", () => {
    for (const item of shopData) {
      expect(item.price, item.slug).toMatch(/^\d+(?:\s*(?:зм|см|мм))(?:\s|$)/);
    }
  });

  it("сортировка по цене понимает медь", () => {
    // Свой разбор в магазине знал только про золото и серебро: факел за медяк
    // встал бы рядом с мечом за золотой.
    // Посох в книге бесплатный, поэтому он и стоит первым; дальше должна идти
    // медь, а не серебро.
    const byPrice = [...shopData]
      .filter((i) => parsePriceToGold(i.price) > 0)
      .sort((a, b) => parsePriceToGold(a.price) - parsePriceToGold(b.price));
    expect(byPrice[0].price).toMatch(/мм$/);
    const torch = parsePriceToGold("1 мм");
    const longsword = parsePriceToGold("1 зм");
    expect(torch).toBeLessThan(longsword);
  });
});
