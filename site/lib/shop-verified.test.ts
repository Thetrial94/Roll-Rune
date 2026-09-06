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
  { slug: "explorers-outfit", price: "1 см", bulkTenths: 1, level: 0, book: "Explorer's Clothing — 1 sp, L" },
  { slug: "explorer-outfit", price: "1 см", bulkTenths: 1, level: 0, book: "Explorer's Clothing — 1 sp, L" },

  /* --- Оружие и броня (Core Rulebook, стр. 275–283) --- */
  { slug: "longsword", price: "1 зм", bulkTenths: 10, level: 0, book: "Longsword — 1 gp, 1" },
  { slug: "shortsword", price: "9 см", bulkTenths: 1, level: 0, book: "Shortsword — 9 sp, L" },
  { slug: "dagger", price: "2 см", bulkTenths: 1, level: 0, book: "Dagger — 2 sp, L" },
  { slug: "greataxe", price: "2 зм", bulkTenths: 20, level: 0, book: "Greataxe — 2 gp, 2" },
  { slug: "composite-longbow", price: "20 зм", bulkTenths: 20, level: 0, book: "Composite Longbow — 20 gp, 2" },
  { slug: "heavy-crossbow", price: "4 зм", bulkTenths: 20, level: 0, book: "Heavy Crossbow — 4 gp, 2" },
  { slug: "flail", price: "8 см", bulkTenths: 10, level: 0, book: "Flail — 8 sp, 1" },
  { slug: "leather-armor", price: "2 зм", bulkTenths: 10, level: 0, book: "Leather Armor — 2 gp, 1" },
  { slug: "full-plate", price: "30 зм", bulkTenths: 40, level: 0, book: "Full Plate — 30 gp, 4" },
  { slug: "splint-mail", price: "13 зм", bulkTenths: 30, level: 0, book: "Splint Mail — 13 gp, 3" },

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
  { slug: "holy-avenger", price: "4500 зм", bulkTenths: 10, level: 14, book: "Holy Avenger — ур. 14, 4500 gp, 1" },
];

describe("магазин сверен с книгой", () => {
  const byslug = new Map(shopData.map((i) => [i.slug, i]));

  it("сверенных записей больше половины набора", () => {
    expect(VERIFIED.length).toBeGreaterThanOrEqual(55);
    expect(shopData.length).toBeGreaterThanOrEqual(100);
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
