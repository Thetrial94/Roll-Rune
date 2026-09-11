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
  { slug: "alchemists-fire-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Alchemist's Fire (lesser) — ур. 1, 3 gp, L" },
  { slug: "acid-flask-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Acid Flask (lesser) — ур. 1, 3 gp, L" },
  { slug: "holy-water", price: "3 зм", bulkTenths: 1, level: 1, book: "Holy Water — ур. 1, 3 gp, L" },
  { slug: "smokestick-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Smokestick (lesser) — ур. 1, 3 gp, L" },
  { slug: "tanglefoot-bag-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Tanglefoot Bag (lesser) — ур. 1, 3 gp, L" },
  { slug: "everburning-torch", price: "15 зм", bulkTenths: 1, level: 1, book: "Everburning Torch — ур. 1, 15 gp, L" },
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

  /* --- Остальное оружие Core Rulebook, стр. 278–282 --- */
  { slug: "blowgun", price: "1 см", bulkTenths: 1, level: 0, book: "Blowgun — 1 sp, L" },
  { slug: "bo-staff", price: "2 см", bulkTenths: 20, level: 0, book: "Bo Staff — 2 sp, 2" },
  { slug: "clan-dagger", price: "2 зм", bulkTenths: 1, level: 0, book: "Clan Dagger — 2 gp, L" },
  { slug: "club", price: "0 зм", bulkTenths: 10, level: 0, book: "Club — цена «—», 1" },
  { slug: "composite-shortbow", price: "14 зм", bulkTenths: 10, level: 0, book: "Composite Shortbow — 14 gp, 1" },
  { slug: "dart", price: "1 мм", bulkTenths: 1, level: 0, book: "Dart — 1 cp, L" },
  { slug: "dogslicer", price: "1 см", bulkTenths: 1, level: 0, book: "Dogslicer — 1 sp, L" },
  { slug: "filcher-s-fork", price: "1 зм", bulkTenths: 1, level: 0, book: "Filcher's Fork — 1 gp, L" },
  { slug: "gauntlet", price: "2 см", bulkTenths: 1, level: 0, book: "Gauntlet — 2 sp, L" },
  { slug: "gnome-flickmace", price: "3 зм", bulkTenths: 10, level: 0, book: "Gnome Flickmace — 3 gp, 1" },
  { slug: "gnome-hooked-hammer", price: "2 зм", bulkTenths: 10, level: 0, book: "Gnome Hooked Hammer — 2 gp, 1" },
  { slug: "greatclub", price: "1 зм", bulkTenths: 20, level: 0, book: "Greatclub — 1 gp, 2" },
  { slug: "greatpick", price: "1 зм", bulkTenths: 20, level: 0, book: "Greatpick — 1 gp, 2" },
  { slug: "guisarme", price: "2 зм", bulkTenths: 20, level: 0, book: "Guisarme — 2 gp, 2" },
  { slug: "halfling-sling-staff", price: "5 зм", bulkTenths: 10, level: 0, book: "Halfling Sling Staff — 5 gp, 1" },
  { slug: "hand-crossbow", price: "3 зм", bulkTenths: 1, level: 0, book: "Hand Crossbow — 3 gp, L" },
  { slug: "hatchet", price: "4 см", bulkTenths: 1, level: 0, book: "Hatchet — 4 sp, L" },
  { slug: "horsechopper", price: "9 см", bulkTenths: 20, level: 0, book: "Horsechopper — 9 sp, 2" },
  { slug: "javelin", price: "1 см", bulkTenths: 1, level: 0, book: "Javelin — 1 sp, L" },
  { slug: "katana", price: "2 зм", bulkTenths: 10, level: 0, book: "Katana — 2 gp, 1" },
  { slug: "katar", price: "3 см", bulkTenths: 1, level: 0, book: "Katar — 3 sp, L" },
  { slug: "light-hammer", price: "3 см", bulkTenths: 1, level: 0, book: "Light Hammer — 3 sp, L" },
  { slug: "light-mace", price: "4 см", bulkTenths: 1, level: 0, book: "Light Mace — 4 sp, L" },
  { slug: "light-pick", price: "4 см", bulkTenths: 1, level: 0, book: "Light Pick — 4 sp, L" },
  { slug: "longspear", price: "5 см", bulkTenths: 20, level: 0, book: "Longspear — 5 sp, 2" },
  { slug: "main-gauche", price: "5 см", bulkTenths: 1, level: 0, book: "Main-gauche — 5 sp, L" },
  { slug: "maul", price: "3 зм", bulkTenths: 20, level: 0, book: "Maul — 3 gp, 2" },
  { slug: "nunchaku", price: "2 см", bulkTenths: 1, level: 0, book: "Nunchaku — 2 sp, L" },
  { slug: "orc-knuckle-dagger", price: "7 см", bulkTenths: 1, level: 0, book: "Orc Knuckle Dagger — 7 sp, L" },
  { slug: "orc-necksplitter", price: "2 зм", bulkTenths: 10, level: 0, book: "Orc Necksplitter — 2 gp, 1" },
  { slug: "pick", price: "7 см", bulkTenths: 10, level: 0, book: "Pick — 7 sp, 1" },
  { slug: "ranseur", price: "2 зм", bulkTenths: 20, level: 0, book: "Ranseur — 2 gp, 2" },
  { slug: "sai", price: "6 см", bulkTenths: 1, level: 0, book: "Sai — 6 sp, L" },
  { slug: "sap", price: "1 см", bulkTenths: 1, level: 0, book: "Sap — 1 sp, L" },
  { slug: "sawtooth-saber", price: "5 зм", bulkTenths: 1, level: 0, book: "Sawtooth Saber — 5 gp, L" },
  { slug: "shield-boss", price: "5 см", bulkTenths: 0, level: 0, book: "Shield Boss — 5 sp, —" },
  { slug: "shield-spikes", price: "5 см", bulkTenths: 0, level: 0, book: "Shield Spikes — 5 sp, —" },
  { slug: "shuriken", price: "1 мм", bulkTenths: 0, level: 0, book: "Shuriken — 1 cp, —" },
  { slug: "sling", price: "0 зм", bulkTenths: 1, level: 0, book: "Sling — цена «—», L" },
  { slug: "spiked-chain", price: "3 зм", bulkTenths: 10, level: 0, book: "Spiked Chain — 3 gp, 1" },
  { slug: "spiked-gauntlet", price: "3 см", bulkTenths: 1, level: 0, book: "Spiked Gauntlet — 3 sp, L" },
  { slug: "starknife", price: "2 зм", bulkTenths: 1, level: 0, book: "Starknife — 2 gp, L" },
  { slug: "temple-sword", price: "2 зм", bulkTenths: 10, level: 0, book: "Temple Sword — 2 gp, 1" },
  { slug: "war-flail", price: "2 зм", bulkTenths: 20, level: 0, book: "War Flail — 2 gp, 2" },

  /* --- Свитки и жезлы: цена по кругу заклинания --- */
  { slug: "scroll-1", price: "4 зм", bulkTenths: 1, level: 1, book: "1st-Level Scroll — 4 gp, L, Item 1" },
  { slug: "scroll-2", price: "12 зм", bulkTenths: 1, level: 3, book: "2nd-Level Scroll — 12 gp, L, Item 3" },
  { slug: "scroll-3", price: "30 зм", bulkTenths: 1, level: 5, book: "3rd-Level Scroll — 30 gp, L, Item 5" },
  { slug: "scroll-4", price: "70 зм", bulkTenths: 1, level: 7, book: "4th-Level Scroll — 70 gp, L, Item 7" },
  { slug: "scroll-5", price: "150 зм", bulkTenths: 1, level: 9, book: "5th-Level Scroll — 150 gp, L, Item 9" },
  { slug: "scroll-6", price: "300 зм", bulkTenths: 1, level: 11, book: "6th-Level Scroll — 300 gp, L, Item 11" },
  { slug: "scroll-7", price: "600 зм", bulkTenths: 1, level: 13, book: "7th-Level Scroll — 600 gp, L, Item 13" },
  { slug: "scroll-8", price: "1300 зм", bulkTenths: 1, level: 15, book: "8th-Level Scroll — 1300 gp, L, Item 15" },
  { slug: "scroll-9", price: "3000 зм", bulkTenths: 1, level: 17, book: "9th-Level Scroll — 3000 gp, L, Item 17" },
  { slug: "scroll-10", price: "8000 зм", bulkTenths: 1, level: 19, book: "10th-Level Scroll — 8000 gp, L, Item 19" },
  { slug: "wand-1", price: "60 зм", bulkTenths: 1, level: 3, book: "Magic Wand, 1st-level spell — 60 gp, L, Item 3" },
  { slug: "wand-2", price: "160 зм", bulkTenths: 1, level: 5, book: "Magic Wand, 2nd-level spell — 160 gp, L, Item 5" },
  { slug: "wand-3", price: "360 зм", bulkTenths: 1, level: 7, book: "Magic Wand, 3rd-level spell — 360 gp, L, Item 7" },
  { slug: "wand-4", price: "700 зм", bulkTenths: 1, level: 9, book: "Magic Wand, 4th-level spell — 700 gp, L, Item 9" },
  { slug: "wand-5", price: "1500 зм", bulkTenths: 1, level: 11, book: "Magic Wand, 5th-level spell — 1500 gp, L, Item 11" },
  { slug: "wand-6", price: "3000 зм", bulkTenths: 1, level: 13, book: "Magic Wand, 6th-level spell — 3000 gp, L, Item 13" },
  { slug: "wand-7", price: "6500 зм", bulkTenths: 1, level: 15, book: "Magic Wand, 7th-level spell — 6500 gp, L, Item 15" },
  { slug: "wand-8", price: "15000 зм", bulkTenths: 1, level: 17, book: "Magic Wand, 8th-level spell — 15000 gp, L, Item 17" },
  { slug: "wand-9", price: "40000 зм", bulkTenths: 1, level: 19, book: "Magic Wand, 9th-level spell — 40000 gp, L, Item 19" },

  /* --- Талисманы (Core Rulebook, стр. 565–570) --- */
  { slug: "bloodseeker-beak", price: "20 зм", bulkTenths: 0, level: 4, book: "Bloodseeker Beak — 20 gp, —, Item 4" },
  { slug: "bronze-bull-pendant", price: "7 зм", bulkTenths: 0, level: 2, book: "Bronze Bull Pendant — 7 gp, —, Item 2" },
  { slug: "crying-angel-pendant", price: "7 зм", bulkTenths: 0, level: 2, book: "Crying Angel Pendant — 7 gp, —, Item 2" },
  { slug: "dazing-coil", price: "900 зм", bulkTenths: 0, level: 14, book: "Dazing Coil — 900 gp, —, Item 14" },
  { slug: "dispelling-sliver", price: "2400 зм", bulkTenths: 0, level: 17, book: "Dispelling Sliver — 2400 gp, —, Item 17" },
  { slug: "dragon-turtle-scale", price: "13 зм", bulkTenths: 0, level: 4, book: "Dragon Turtle Scale — 13 gp, —, Item 4" },
  { slug: "effervescent-ampoule", price: "7 зм", bulkTenths: 0, level: 2, book: "Effervescent Ampoule — 7 gp, —, Item 2" },
  { slug: "emerald-grasshopper", price: "30 зм", bulkTenths: 0, level: 5, book: "Emerald Grasshopper — 30 gp, —, Item 5" },
  { slug: "eye-of-apprehension", price: "400 зм", bulkTenths: 0, level: 12, book: "Eye of Apprehension — 400 gp, —, Item 12" },
  { slug: "fade-band", price: "320 зм", bulkTenths: 0, level: 12, book: "Fade Band — 320 gp, —, Item 12" },
  { slug: "fear-gem", price: "20 зм", bulkTenths: 0, level: 4, book: "Fear Gem — 20 gp, —, Item 4" },
  { slug: "feather-step-stone", price: "8 зм", bulkTenths: 0, level: 3, book: "Feather Step Stone — 8 gp, —, Item 3" },
  { slug: "flame-navette", price: "1800 зм", bulkTenths: 0, level: 16, book: "Flame Navette — 1800 gp, —, Item 16" },
  { slug: "gallows-tooth", price: "100 зм", bulkTenths: 0, level: 8, book: "Gallows Tooth — 100 gp, —, Item 8" },
  { slug: "ghost-dust", price: "1800 зм", bulkTenths: 0, level: 16, book: "Ghost Dust — 1800 gp, —, Item 16" },
  { slug: "grim-trophy", price: "55 зм", bulkTenths: 0, level: 7, book: "Grim Trophy — 55 gp, —, Item 7" },
  { slug: "hunters-bane", price: "6 зм", bulkTenths: 0, level: 2, book: "Hunter's Bane — 6 gp, —, Item 2" },
  { slug: "iron-cube", price: "50 зм", bulkTenths: 0, level: 6, book: "Iron Cube — 50 gp, —, Item 6" },
  { slug: "iron-cudgel", price: "900 зм", bulkTenths: 0, level: 14, book: "Iron Cudgel — 900 gp, —, Item 14" },
  { slug: "iron-equalizer", price: "400 зм", bulkTenths: 0, level: 12, book: "Iron Equalizer — 400 gp, —, Item 12" },
  { slug: "iron-medallion", price: "175 зм", bulkTenths: 0, level: 10, book: "Iron Medallion — 175 gp, —, Item 10" },
  { slug: "jade-bauble", price: "100 зм", bulkTenths: 0, level: 8, book: "Jade Bauble — 100 gp, —, Item 8" },
  { slug: "jade-cat", price: "6 зм", bulkTenths: 0, level: 2, book: "Jade Cat — 6 gp, —, Item 2" },
  { slug: "mending-lattice", price: "525 зм", bulkTenths: 0, level: 13, book: "Mending Lattice — 525 gp, —, Item 13" },
  { slug: "mesmerizing-opal", price: "7 зм", bulkTenths: 0, level: 2, book: "Mesmerizing Opal — 7 gp, —, Item 2" },
  { slug: "monkey-pin", price: "6 зм", bulkTenths: 0, level: 2, book: "Monkey Pin — 6 gp, —, Item 2" },
  { slug: "mummified-bat", price: "175 зм", bulkTenths: 0, level: 10, book: "Mummified Bat — 175 gp, —, Item 10" },
  { slug: "murderers-knot", price: "66 зм", bulkTenths: 0, level: 7, book: "Murderer's Knot — 66 gp, —, Item 7" },
  { slug: "onyx-panther", price: "7 зм", bulkTenths: 0, level: 2, book: "Onyx Panther — 7 gp, —, Item 2" },
  { slug: "owlbear-claw", price: "3 зм", bulkTenths: 0, level: 1, book: "Owlbear Claw — 3 gp, —, Item 1" },
  { slug: "potency-crystal", price: "4 зм", bulkTenths: 0, level: 1, book: "Potency Crystal — 4 gp, —, Item 1" },
  { slug: "savior-spike", price: "7 зм", bulkTenths: 0, level: 2, book: "Savior Spike — 7 gp, —, Item 2" },
  { slug: "shark-tooth-charm", price: "23 зм", bulkTenths: 0, level: 5, book: "Shark Tooth Charm — 23 gp, —, Item 5" },
  { slug: "sneaky-key", price: "22 зм", bulkTenths: 0, level: 5, book: "Sneaky Key — 22 gp, —, Item 5" },
  { slug: "swift-block-cabochon", price: "70 зм", bulkTenths: 0, level: 7, book: "Swift Block Cabochon — 70 gp, —, Item 7" },
  { slug: "tiger-menuki", price: "30 зм", bulkTenths: 0, level: 5, book: "Tiger Menuki — 30 gp, —, Item 5" },
  { slug: "vanishing-coin", price: "160 зм", bulkTenths: 0, level: 10, book: "Vanishing Coin — 160 gp, —, Item 10" },
  { slug: "vipers-fang", price: "850 зм", bulkTenths: 0, level: 14, book: "Viper's Fang — 850 gp, —, Item 14" },
  { slug: "wolf-fang", price: "4 зм", bulkTenths: 0, level: 1, book: "Wolf Fang — 4 gp, —, Item 1" },

  /* --- Алхимия Core Rulebook: яды, эликсиры, снаряжение --- */
  { slug: "arsenic", price: "3 зм", bulkTenths: 1, level: 1, book: "Arsenic — ур. 1, 3 gp, L" },
  { slug: "belladonna", price: "5 зм", bulkTenths: 1, level: 2, book: "Belladonna — ур. 2, 5 gp, L" },
  { slug: "black-adder-venom", price: "6 зм", bulkTenths: 1, level: 2, book: "Black Adder Venom — ур. 2, 6 gp, L" },
  { slug: "black-lotus-extract", price: "6500 зм", bulkTenths: 1, level: 19, book: "Black Lotus Extract — ур. 19, 6500 gp, L" },
  { slug: "blightburn-resin", price: "225 зм", bulkTenths: 1, level: 11, book: "Blightburn Resin — ур. 11, 225 gp, L" },
  { slug: "brimstone-fumes", price: "1500 зм", bulkTenths: 1, level: 16, book: "Brimstone Fumes — ур. 16, 1500 gp, L" },
  { slug: "cytillesh-oil", price: "10 зм", bulkTenths: 1, level: 3, book: "Cytillesh Oil — ур. 3, 10 gp, L" },
  { slug: "deathcap-powder", price: "450 зм", bulkTenths: 1, level: 13, book: "Deathcap Powder — ур. 13, 450 gp, L" },
  { slug: "dragon-bile", price: "925 зм", bulkTenths: 1, level: 15, book: "Dragon Bile — ур. 15, 925 gp, L" },
  { slug: "giant-centipede-venom", price: "4 зм", bulkTenths: 1, level: 1, book: "Giant Centipede Venom — ур. 1, 4 gp, L" },
  { slug: "giant-scorpion-venom", price: "40 зм", bulkTenths: 1, level: 6, book: "Giant Scorpion Venom — ур. 6, 40 gp, L" },
  { slug: "giant-wasp-venom", price: "55 зм", bulkTenths: 1, level: 7, book: "Giant Wasp Venom — ур. 7, 55 gp, L" },
  { slug: "graveroot", price: "10 зм", bulkTenths: 1, level: 3, book: "Graveroot — ур. 3, 10 gp, L" },
  { slug: "hemlock", price: "2250 зм", bulkTenths: 1, level: 17, book: "Hemlock — ур. 17, 2250 gp, L" },
  { slug: "hunting-spider-venom", price: "25 зм", bulkTenths: 1, level: 5, book: "Hunting Spider Venom — ур. 5, 25 gp, L" },
  { slug: "king-s-sleep", price: "4000 зм", bulkTenths: 1, level: 18, book: "King's Sleep — ур. 18, 4000 gp, L" },
  { slug: "lethargy-poison", price: "7 зм", bulkTenths: 1, level: 2, book: "Lethargy Poison — ур. 2, 7 gp, L" },
  { slug: "lich-dust", price: "110 зм", bulkTenths: 1, level: 9, book: "Lich Dust — ур. 9, 110 gp, L" },
  { slug: "malyass-root-paste", price: "55 зм", bulkTenths: 1, level: 7, book: "Malyass Root Paste — ур. 7, 55 gp, L" },
  { slug: "mindfog-mist", price: "1000 зм", bulkTenths: 1, level: 15, book: "Mindfog Mist — ур. 15, 1000 gp, L" },
  { slug: "nettleweed-residue", price: "75 зм", bulkTenths: 1, level: 8, book: "Nettleweed Residue — ур. 8, 75 gp, L" },
  { slug: "nightmare-vapor", price: "1400 зм", bulkTenths: 1, level: 16, book: "Nightmare Vapor — ур. 16, 1400 gp, L" },
  { slug: "purple-worm-venom", price: "500 зм", bulkTenths: 1, level: 13, book: "Purple Worm Venom — ур. 13, 500 gp, L" },
  { slug: "shadow-essence", price: "160 зм", bulkTenths: 1, level: 10, book: "Shadow Essence — ур. 10, 160 gp, L" },
  { slug: "slumber-wine", price: "325 зм", bulkTenths: 1, level: 12, book: "Slumber Wine — ур. 12, 325 gp, L" },
  { slug: "spider-root", price: "110 зм", bulkTenths: 1, level: 9, book: "Spider Root — ур. 9, 110 gp, L" },
  // КС спасброска расходился: поиск с фильтром по легаси-книге давал 46,
  // страница предмета — 44. Страница оказалась ремастерной (там и ступени
  // урона другие: 20к6/22к6/24к6 против книжных 18к6/25к6/30к6). Сверено по
  // Core Rulebook, стр. 553: «Saving Throw DC 46 Fortitude». В карточке 46.
  { slug: "tears-of-death", price: "12000 зм", bulkTenths: 1, level: 20, book: "Tears of Death — ур. 20, 12000 gp, L; КС 46 Стойкости, CRB стр. 553" },
  { slug: "wolfsbane", price: "155 зм", bulkTenths: 1, level: 10, book: "Wolfsbane — ур. 10, 155 gp, L" },
  { slug: "wyvern-poison", price: "80 зм", bulkTenths: 1, level: 8, book: "Wyvern Poison — ур. 8, 80 gp, L" },
  { slug: "cat-s-eye-elixir", price: "7 зм", bulkTenths: 1, level: 2, book: "Cat's Eye Elixir — ур. 2, 7 gp, L" },
  { slug: "infiltrator-s-elixir", price: "6 зм", bulkTenths: 1, level: 2, book: "Infiltrator's Elixir — ур. 2, 6 gp, L" },
  { slug: "leaper-s-elixir-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Leaper's Elixir (Lesser) — ур. 1, 3 gp, L" },
  { slug: "leaper-s-elixir-greater", price: "55 зм", bulkTenths: 1, level: 7, book: "Leaper's Elixir (Greater) — ур. 7, 55 gp, L" },
  { slug: "salamander-elixir-lesser", price: "15 зм", bulkTenths: 1, level: 4, book: "Salamander Elixir (Lesser) — ур. 4, 15 gp, L" },
  { slug: "salamander-elixir-moderate", price: "320 зм", bulkTenths: 1, level: 12, book: "Salamander Elixir (Moderate) — ур. 12, 320 gp, L" },
  { slug: "salamander-elixir-greater", price: "1400 зм", bulkTenths: 1, level: 16, book: "Salamander Elixir (Greater) — ур. 16, 1400 gp, L" },
  { slug: "winter-wolf-elixir-lesser", price: "15 зм", bulkTenths: 1, level: 4, book: "Winter Wolf Elixir (Lesser) — ур. 4, 15 gp, L" },
  { slug: "winter-wolf-elixir-moderate", price: "320 зм", bulkTenths: 1, level: 12, book: "Winter Wolf Elixir (Moderate) — ур. 12, 320 gp, L" },
  { slug: "winter-wolf-elixir-greater", price: "1400 зм", bulkTenths: 1, level: 16, book: "Winter Wolf Elixir (Greater) — ур. 16, 1400 gp, L" },
  { slug: "stone-fist-elixir", price: "13 зм", bulkTenths: 1, level: 4, book: "Stone Fist Elixir — ур. 4, 13 gp, L" },
  { slug: "silversheen", price: "6 зм", bulkTenths: 1, level: 2, book: "Silversheen — ур. 2, 6 gp, L" },
  { slug: "snake-oil", price: "2 зм", bulkTenths: 1, level: 1, book: "Snake Oil — ур. 1, 2 gp, L" },
  { slug: "sunrod", price: "3 зм", bulkTenths: 1, level: 1, book: "Sunrod — ур. 1, 3 gp, L" },
  { slug: "tindertwig", price: "2 см", bulkTenths: 1, level: 1, book: "Tindertwig — ур. 1, 2 sp, L" },
  { slug: "smokestick-greater", price: "53 зм", bulkTenths: 1, level: 7, book: "Smokestick (Greater) — ур. 7, 53 gp, L" },
  { slug: "tanglefoot-bag-moderate", price: "10 зм", bulkTenths: 1, level: 3, book: "Tanglefoot Bag (Moderate) — ур. 3, 10 gp, L" },
  { slug: "tanglefoot-bag-greater", price: "250 зм", bulkTenths: 1, level: 11, book: "Tanglefoot Bag (Greater) — ур. 11, 250 gp, L" },
  { slug: "tanglefoot-bag-major", price: "2500 зм", bulkTenths: 1, level: 17, book: "Tanglefoot Bag (Major) — ур. 17, 2500 gp, L" },
  { slug: "thunderstone-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Thunderstone (Lesser) — ур. 1, 3 gp, L" },
  { slug: "thunderstone-moderate", price: "10 зм", bulkTenths: 1, level: 3, book: "Thunderstone (Moderate) — ур. 3, 10 gp, L" },
  { slug: "thunderstone-greater", price: "250 зм", bulkTenths: 1, level: 11, book: "Thunderstone (Greater) — ур. 11, 250 gp, L" },
  { slug: "thunderstone-major", price: "2500 зм", bulkTenths: 1, level: 17, book: "Thunderstone (Major) — ур. 17, 2500 gp, L" },

  /* --- Остальные зелья Core Rulebook --- */
  { slug: "barkskin-potion", price: "15 зм", bulkTenths: 1, level: 4, book: "Barkskin Potion — ур. 4, 15 gp, L" },
  { slug: "dragons-breath-potion-young", price: "70 зм", bulkTenths: 1, level: 7, book: "Dragon's Breath Potion (Young) — ур. 7, 70 gp, L" },
  { slug: "dragons-breath-potion-adult", price: "400 зм", bulkTenths: 1, level: 12, book: "Dragon's Breath Potion (Adult) — ур. 12, 400 gp, L" },
  { slug: "dragons-breath-potion-wyrm", price: "3000 зм", bulkTenths: 1, level: 17, book: "Dragon's Breath Potion (Wyrm) — ур. 17, 3000 gp, L" },
  { slug: "invisibility-potion", price: "20 зм", bulkTenths: 1, level: 4, book: "Invisibility Potion — ур. 4, 20 gp, L" },
  { slug: "panacea", price: "450 зм", bulkTenths: 1, level: 13, book: "Panacea — ур. 13, 450 gp, L" },
  { slug: "potion-of-leaping", price: "21 зм", bulkTenths: 1, level: 5, book: "Potion of Leaping — ур. 5, 21 gp, L" },
  { slug: "potion-of-quickness", price: "90 зм", bulkTenths: 1, level: 8, book: "Potion of Quickness — ур. 8, 90 gp, L" },
  { slug: "potion-of-tongues", price: "320 зм", bulkTenths: 1, level: 12, book: "Potion of Tongues — ур. 12, 320 gp, L" },
  { slug: "potion-of-undetectability", price: "4400 зм", bulkTenths: 1, level: 18, book: "Potion of Undetectability — ур. 18, 4400 gp, L" },
  { slug: "potion-of-water-breathing", price: "11 зм", bulkTenths: 1, level: 3, book: "Potion of Water Breathing — ур. 3, 11 gp, L" },
  { slug: "serum-of-sex-shift", price: "60 зм", bulkTenths: 1, level: 7, book: "Serum of Sex Shift — ур. 7, 60 gp, L" },
  { slug: "truesight-potion", price: "1500 зм", bulkTenths: 1, level: 16, book: "Truesight Potion — ур. 16, 1500 gp, L" },

  /* --- Магические предметы Core Rulebook до 10 уровня --- */
  { slug: "aeon-stone-dull-gray", price: "9 зм", bulkTenths: 1, level: 1, book: "Aeon Stone (Dull Gray) — ур. 1, 9 gp, L" },
  { slug: "aeon-stone-dusty-rose-prism", price: "50 зм", bulkTenths: 1, level: 3, book: "Aeon Stone (Dusty Rose Prism) — ур. 3, 50 gp, L" },
  { slug: "aeon-stone-pearly-white-spindle", price: "60 зм", bulkTenths: 1, level: 3, book: "Aeon Stone (Pearly White Spindle) — ур. 3, 60 gp, L" },
  { slug: "aeon-stone-polished-pebble", price: "50 зм", bulkTenths: 1, level: 3, book: "Aeon Stone (Polished Pebble) — ур. 3, 50 gp, L" },
  { slug: "aeon-stone-azure-briolette", price: "85 зм", bulkTenths: 1, level: 4, book: "Aeon Stone (Azure Briolette) — ур. 4, 85 gp, L" },
  { slug: "aeon-stone-clear-quartz-octagon", price: "90 зм", bulkTenths: 1, level: 4, book: "Aeon Stone (Clear Quartz Octagon) — ур. 4, 90 gp, L" },
  { slug: "aeon-stone-agate-ellipsoid", price: "130 зм", bulkTenths: 1, level: 5, book: "Aeon Stone (Agate Ellipsoid) — ур. 5, 130 gp, L" },
  { slug: "aeon-stone-western-star", price: "225 зм", bulkTenths: 1, level: 6, book: "Aeon Stone (Western Star) — ур. 6, 225 gp, L" },
  { slug: "aeon-stone-gold-nodule", price: "230 зм", bulkTenths: 1, level: 6, book: "Aeon Stone (Gold Nodule) — ур. 6, 230 gp, L" },
  { slug: "aeon-stone-clear-spindle", price: "325 зм", bulkTenths: 1, level: 7, book: "Aeon Stone (Clear Spindle) — ур. 7, 325 gp, L" },
  { slug: "aeon-stone-tourmaline-sphere", price: "350 зм", bulkTenths: 1, level: 7, book: "Aeon Stone (Tourmaline Sphere) — ур. 7, 350 gp, L" },
  { slug: "aeon-stone-cymophane-cabochon", price: "650 зм", bulkTenths: 1, level: 9, book: "Aeon Stone (Cymophane Cabochon) — ур. 9, 650 gp, L" },
  { slug: "aeon-stone-pearlescent-pyramid", price: "900 зм", bulkTenths: 1, level: 10, book: "Aeon Stone (Pearlescent Pyramid) — ур. 10, 900 gp, L" },
  { slug: "brooch-of-shielding", price: "30 зм", bulkTenths: 1, level: 2, book: "Brooch of Shielding — ур. 2, 30 gp, L" },
  { slug: "hand-of-the-mage", price: "30 зм", bulkTenths: 1, level: 2, book: "Hand of the Mage — ур. 2, 30 gp, L" },
  { slug: "bracelet-of-dashing", price: "58 зм", bulkTenths: 1, level: 3, book: "Bracelet of Dashing — ур. 3, 58 gp, L" },
  { slug: "amulet-of-channel-protection", price: "56 зм", bulkTenths: 1, level: 3, book: "Channel Protection Amulet — ур. 3, 56 gp, L" },
  { slug: "hat-of-the-magi", price: "50 зм", bulkTenths: 1, level: 3, book: "Hat of the Magi — ур. 3, 50 gp, L" },
  { slug: "belt-of-lifting", price: "80 зм", bulkTenths: 1, level: 4, book: "Lifting Belt — ур. 4, 80 gp, L" },
  { slug: "diplomats-badge", price: "125 зм", bulkTenths: 1, level: 5, book: "Diplomat's Badge — ур. 5, 125 gp, L" },
  { slug: "necklace-of-fireballs-i", price: "44 зм", bulkTenths: 1, level: 5, book: "Necklace of Fireballs I — ур. 5, 44 gp, L" },
  { slug: "gloves-of-storing", price: "340 зм", bulkTenths: 1, level: 7, book: "Gloves of Storing — ур. 7, 340 gp, L" },
  { slug: "hat-of-disguise-greater", price: "340 зм", bulkTenths: 1, level: 7, book: "Hat of Disguise (Greater) — ур. 7, 340 gp, L" },
  { slug: "horseshoes-of-speed", price: "340 зм", bulkTenths: 1, level: 7, book: "Horseshoes of Speed — ур. 7, 340 gp, L" },
  { slug: "necklace-of-fireballs-ii", price: "115 зм", bulkTenths: 1, level: 7, book: "Necklace of Fireballs II — ур. 7, 115 gp, L" },
  { slug: "ring-of-sustenance", price: "325 зм", bulkTenths: 1, level: 7, book: "Ring of Sustenance — ур. 7, 325 gp, L" },
  { slug: "ring-of-wizardry-i", price: "360 зм", bulkTenths: 1, level: 7, book: "Ring of Wizardry (Type I) — ур. 7, 360 gp, L" },
  { slug: "slippers-of-spider-climbing", price: "325 зм", bulkTenths: 1, level: 7, book: "Slippers of Spider Climbing — ур. 7, 325 gp, L" },
  { slug: "collar-of-inconspicuousness", price: "475 зм", bulkTenths: 1, level: 8, book: "Collar of Inconspicuousness — ур. 8, 475 gp, L" },
  { slug: "collar-of-empathy", price: "600 зм", bulkTenths: 1, level: 9, book: "Collar of Empathy — ур. 9, 600 gp, L" },
  { slug: "eyes-of-the-eagle", price: "700 зм", bulkTenths: 1, level: 9, book: "Eyes of the Eagle — ур. 9, 700 gp, L" },
  { slug: "hat-of-the-magi-greater", price: "650 зм", bulkTenths: 1, level: 9, book: "Hat of the Magi (Greater) — ур. 9, 650 gp, L" },
  { slug: "knapsack-of-halflingkind", price: "675 зм", bulkTenths: 1, level: 9, book: "Knapsack of Halflingkind — ур. 9, 675 gp, L" },
  { slug: "necklace-of-fireballs-iii", price: "300 зм", bulkTenths: 1, level: 9, book: "Necklace of Fireballs III — ур. 9, 300 gp, L" },
  { slug: "phylactery-of-faithfulness", price: "680 зм", bulkTenths: 1, level: 9, book: "Phylactery of Faithfulness — ур. 9, 680 gp, L" },
  { slug: "cape-of-the-mountebank", price: "980 зм", bulkTenths: 1, level: 10, book: "Cape of the Mountebank — ур. 10, 980 gp, L" },
  { slug: "druids-vestments", price: "1000 зм", bulkTenths: 1, level: 10, book: "Druid's Vestments — ур. 10, 1000 gp, L" },
  { slug: "ring-of-counterspells", price: "925 зм", bulkTenths: 1, level: 10, book: "Ring of Counterspells — ур. 10, 925 gp, L" },
  { slug: "ring-of-energy-resistance-greater", price: "975 зм", bulkTenths: 1, level: 10, book: "Ring of Energy Resistance (Greater) — ур. 10, 975 gp, L" },
  { slug: "ring-of-lies", price: "850 зм", bulkTenths: 1, level: 10, book: "Ring of Lies — ур. 10, 850 gp, L" },
  { slug: "ring-of-wizardry-ii", price: "1000 зм", bulkTenths: 1, level: 10, book: "Ring of Wizardry (Type II) — ур. 10, 1000 gp, L" },
  { slug: "figurine-onyx-dog", price: "34 зм", bulkTenths: 1, level: 2, book: "Wondrous Figurine (Onyx Dog) — ур. 2, 34 gp, L" },
  { slug: "holy-prayer-beads", price: "160 зм", bulkTenths: 1, level: 5, book: "Holy Prayer Beads — ур. 5, 160 gp, L" },
  { slug: "chime-of-opening", price: "235 зм", bulkTenths: 1, level: 6, book: "Chime of Opening — ур. 6, 235 gp, L" },
  { slug: "horn-of-fog", price: "230 зм", bulkTenths: 1, level: 6, book: "Horn of Fog — ур. 6, 230 gp, L" },
  { slug: "travelers-any-tool", price: "200 зм", bulkTenths: 1, level: 6, book: "Traveler's Any-Tool — ур. 6, 200 gp, L" },
  { slug: "bottled-air", price: "320 зм", bulkTenths: 1, level: 7, book: "Bottled Air — ур. 7, 320 gp, L" },
  { slug: "decanter-of-endless-water", price: "320 зм", bulkTenths: 1, level: 7, book: "Decanter of Endless Water — ур. 7, 320 gp, L" },
  { slug: "figurine-jade-serpent", price: "340 зм", bulkTenths: 1, level: 7, book: "Wondrous Figurine (Jade Serpent) — ур. 7, 340 gp, L" },
  { slug: "bag-of-holding-ii", price: "300 зм", bulkTenths: 1, level: 7, book: "Bag of Holding (Type II) — ур. 7, 300 gp, L" },
  { slug: "rod-of-wonder", price: "465 зм", bulkTenths: 1, level: 8, book: "Rod of Wonder — ур. 8, 465 gp, L" },
  { slug: "horn-of-blasting", price: "700 зм", bulkTenths: 1, level: 9, book: "Horn of Blasting — ур. 9, 700 gp, L" },
  { slug: "immovable-rod", price: "600 зм", bulkTenths: 1, level: 9, book: "Immovable Rod — ур. 9, 600 gp, L" },
  { slug: "tritons-conch", price: "640 зм", bulkTenths: 1, level: 9, book: "Triton's Conch — ур. 9, 640 gp, L" },
  { slug: "figurine-golden-lions", price: "900 зм", bulkTenths: 1, level: 10, book: "Wondrous Figurine (Golden Lions) — ур. 10, 900 gp, L" },
  /* --- Алхимия с градациями (Player Core 2) ---
     Таблиц градаций для легаси-книги в справочнике нет: страницы этих предметов
     подменены ремастером. Владелец решил 11 сентября брать числа ремастера, и
     каждая строка ниже называет источник прямо в цитате. */
  { slug: "acid-flask-moderate", price: "10 зм", bulkTenths: 1, level: 3, book: "Acid Flask (Moderate) — ур. 3, 10 gp, L; 2d6 persistent acid + 2 acid splash, +1 item bonus to attack rolls (Player Core 2)" },
  { slug: "acid-flask-greater", price: "250 зм", bulkTenths: 1, level: 11, book: "Acid Flask (Greater) — ур. 11, 250 gp, L; 3d6 persistent acid + 3 acid splash, +2 item bonus to attack rolls (Player Core 2)" },
  { slug: "acid-flask-major", price: "2500 зм", bulkTenths: 1, level: 17, book: "Acid Flask (Major) — ур. 17, 2,500 gp, L; 4d6 persistent acid + 4 acid splash, +3 item bonus to attack rolls (Player Core 2)" },
  { slug: "alchemists-fire-moderate", price: "10 зм", bulkTenths: 1, level: 3, book: "Alchemist's Fire (Moderate) — ур. 3, 10 gp, L; 2d8 fire, 2 persistent fire, 2 fire splash, +1 item bonus to attack rolls (Player Core 2)" },
  { slug: "alchemists-fire-greater", price: "250 зм", bulkTenths: 1, level: 11, book: "Alchemist's Fire (Greater) — ур. 11, 250 gp, L; 3d8 fire, 3 persistent fire, 3 fire splash, +2 item bonus to attack rolls (Player Core 2)" },
  { slug: "alchemists-fire-major", price: "2500 зм", bulkTenths: 1, level: 17, book: "Alchemist's Fire (Major) — ур. 17, 2,500 gp, L; 4d8 fire, 4 persistent fire, 4 fire splash, +3 item bonus to attack rolls (Player Core 2)" },
  { slug: "bottled-lightning-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Bottled Lightning (Lesser) — ур. 1, 3 gp, L; 1d6 electricity + 1 electricity splash, target off-guard until the start of your next turn (Player Core 2)" },
  { slug: "bottled-lightning-moderate", price: "10 зм", bulkTenths: 1, level: 3, book: "Bottled Lightning (Moderate) — ур. 3, 10 gp, L; 2d6 electricity + 2 electricity splash, +1 item bonus to attack rolls (Player Core 2)" },
  { slug: "bottled-lightning-greater", price: "250 зм", bulkTenths: 1, level: 11, book: "Bottled Lightning (Greater) — ур. 11, 250 gp, L; 3d6 electricity + 3 electricity splash, +2 item bonus to attack rolls (Player Core 2)" },
  { slug: "bottled-lightning-major", price: "2500 зм", bulkTenths: 1, level: 17, book: "Bottled Lightning (Major) — ур. 17, 2,500 gp, L; 4d6 electricity + 4 electricity splash, +3 item bonus to attack rolls (Player Core 2)" },
  { slug: "frost-vial-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Frost Vial (Lesser) — ур. 1, 3 gp, L; 1d6 cold + 1 cold splash, −5-foot Speed penalty (Player Core 2)" },
  { slug: "frost-vial-moderate", price: "10 зм", bulkTenths: 1, level: 3, book: "Frost Vial (Moderate) — ур. 3, 10 gp, L; 2d6 cold + 2 cold splash, −10-foot Speed penalty, +1 item bonus to attack rolls (Player Core 2)" },
  { slug: "frost-vial-greater", price: "250 зм", bulkTenths: 1, level: 11, book: "Frost Vial (Greater) — ур. 11, 250 gp, L; 3d6 cold + 3 cold splash, −10-foot Speed penalty, +2 item bonus to attack rolls (Player Core 2)" },
  { slug: "frost-vial-major", price: "2500 зм", bulkTenths: 1, level: 17, book: "Frost Vial (Major) — ур. 17, 2,500 gp, L; 4d6 cold + 4 cold splash, −15-foot Speed penalty, +3 item bonus to attack rolls (Player Core 2)" },
  { slug: "bestial-mutagen-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Bestial Mutagen (Lesser) — ур. 1, 4 gp, L; bonus +1, 1 minute, claw 1d4 S, jaws 1d6 P (Player Core 2)" },
  { slug: "bestial-mutagen-moderate", price: "12 зм", bulkTenths: 1, level: 3, book: "Bestial Mutagen (Moderate) — ур. 3, 12 gp, L; bonus +2, 10 minutes, claw 2d6 S, jaws 2d8 P (Player Core 2)" },
  { slug: "bestial-mutagen-greater", price: "300 зм", bulkTenths: 1, level: 11, book: "Bestial Mutagen (Greater) — ур. 11, 300 gp, L; bonus +3, 1 hour, claw 3d8 S, jaws 3d10 P (Player Core 2)" },
  { slug: "bestial-mutagen-major", price: "3000 зм", bulkTenths: 1, level: 17, book: "Bestial Mutagen (Major) — ур. 17, 3,000 gp, L; bonus +4, 1 hour, claw 4d8 S, jaws 4d10 P (Player Core 2)" },
  { slug: "cognitive-mutagen-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Cognitive Mutagen (Lesser) — ур. 1, 4 gp, L; bonus +1, 1 minute (Player Core 2)" },
  { slug: "cognitive-mutagen-moderate", price: "12 зм", bulkTenths: 1, level: 3, book: "Cognitive Mutagen (Moderate) — ур. 3, 12 gp, L; bonus +2, 10 minutes (Player Core 2)" },
  { slug: "cognitive-mutagen-greater", price: "300 зм", bulkTenths: 1, level: 11, book: "Cognitive Mutagen (Greater) — ур. 11, 300 gp, L; bonus +3, 1 hour, trained in one Int-based skill (Player Core 2)" },
  { slug: "cognitive-mutagen-major", price: "3000 зм", bulkTenths: 1, level: 17, book: "Cognitive Mutagen (Major) — ур. 17, 3,000 gp, L; bonus +4, 1 hour, trained in one skill (Player Core 2)" },
  { slug: "juggernaut-mutagen-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Juggernaut Mutagen (Lesser) — ур. 1, 4 gp, L; bonus +1, 1 minute, 5 temp HP (Player Core 2)" },
  { slug: "juggernaut-mutagen-moderate", price: "12 зм", bulkTenths: 1, level: 3, book: "Juggernaut Mutagen (Moderate) — ур. 3, 12 gp, L; bonus +2, 10 minutes, 10 temp HP (Player Core 2)" },
  { slug: "juggernaut-mutagen-greater", price: "300 зм", bulkTenths: 1, level: 11, book: "Juggernaut Mutagen (Greater) — ур. 11, 300 gp, L; bonus +3, 1 hour, 30 temp HP (Player Core 2)" },
  { slug: "juggernaut-mutagen-major", price: "3000 зм", bulkTenths: 1, level: 17, book: "Juggernaut Mutagen (Major) — ур. 17, 3,000 gp, L; bonus +4, 1 hour, 45 temp HP (Player Core 2)" },
  { slug: "quicksilver-mutagen-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Quicksilver Mutagen (Lesser) — ур. 1, 4 gp, L; bonus +1, 1 minute, +5 ft Speed (Player Core 2)" },
  { slug: "quicksilver-mutagen-moderate", price: "12 зм", bulkTenths: 1, level: 3, book: "Quicksilver Mutagen (Moderate) — ур. 3, 12 gp, L; bonus +2, 10 minutes, +10 ft Speed (Player Core 2)" },
  { slug: "quicksilver-mutagen-greater", price: "300 зм", bulkTenths: 1, level: 11, book: "Quicksilver Mutagen (Greater) — ур. 11, 300 gp, L; bonus +3, 1 hour, +15 ft Speed (Player Core 2)" },
  { slug: "quicksilver-mutagen-major", price: "3000 зм", bulkTenths: 1, level: 17, book: "Quicksilver Mutagen (Major) — ур. 17, 3,000 gp, L; bonus +4, 1 hour, +20 ft Speed (Player Core 2)" },
  { slug: "serene-mutagen-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Serene Mutagen (Lesser) — ур. 1, 4 gp, L; bonus +1, 1 minute, +1, or +2 vs. mental (Player Core 2)" },
  { slug: "serene-mutagen-moderate", price: "12 зм", bulkTenths: 1, level: 3, book: "Serene Mutagen (Moderate) — ур. 3, 12 gp, L; bonus +2, 10 minutes, +2, or +3 vs. mental (Player Core 2)" },
  { slug: "serene-mutagen-greater", price: "300 зм", bulkTenths: 1, level: 11, book: "Serene Mutagen (Greater) — ур. 11, 300 gp, L; bonus +3, 1 hour, +3, or +4 vs. mental (Player Core 2)" },
  { slug: "serene-mutagen-major", price: "3000 зм", bulkTenths: 1, level: 17, book: "Serene Mutagen (Major) — ур. 17, 3,000 gp, L; bonus +4, 1 hour, bonus is +4 (Player Core 2)" },
  { slug: "silvertongue-mutagen-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Silvertongue Mutagen (Lesser) — ур. 1, 4 gp, L; bonus +1, 1 minute (Player Core 2)" },
  { slug: "silvertongue-mutagen-moderate", price: "12 зм", bulkTenths: 1, level: 3, book: "Silvertongue Mutagen (Moderate) — ур. 3, 12 gp, L; bonus +2, 10 minutes (Player Core 2)" },
  { slug: "silvertongue-mutagen-greater", price: "300 зм", bulkTenths: 1, level: 11, book: "Silvertongue Mutagen (Greater) — ур. 11, 300 gp, L; bonus +3, 1 hour (Player Core 2)" },
  { slug: "silvertongue-mutagen-major", price: "3000 зм", bulkTenths: 1, level: 17, book: "Silvertongue Mutagen (Major) — ур. 17, 3,000 gp, L; bonus +4, 1 hour (Player Core 2)" },
  { slug: "elixir-of-life-major", price: "1300 зм", bulkTenths: 1, level: 15, book: "Elixir of Life (Major) — ур. 15, 1,300 gp, L; 8d6+21 HP, +3 vs. diseases and poisons (Player Core 2)" },
  { slug: "elixir-of-life-true", price: "8000 зм", bulkTenths: 1, level: 19, book: "Elixir of Life (True) — ур. 19, 8,000 gp, L; 10d6+27 HP, +4 vs. diseases and poisons (Player Core 2)" },
  { slug: "antidote-moderate", price: "35 зм", bulkTenths: 1, level: 6, book: "Antidote (Moderate) — ур. 6, 35 gp, L; +3, 6 hours (Player Core 2)" },
  { slug: "antidote-greater", price: "160 зм", bulkTenths: 1, level: 10, book: "Antidote (Greater) — ур. 10, 160 gp, L; +4, 6 hours (Player Core 2)" },
  { slug: "antidote-major", price: "675 зм", bulkTenths: 1, level: 14, book: "Antidote (Major) — ур. 14, 675 gp, L; +4, 6 hours, cures one 14th-level or lower affliction on a success (Player Core 2)" },
  { slug: "antiplague-moderate", price: "35 зм", bulkTenths: 1, level: 6, book: "Antiplague (Moderate) — ур. 6, 35 gp, L; +3, 24 hours (Player Core 2)" },
  { slug: "antiplague-greater", price: "160 зм", bulkTenths: 1, level: 10, book: "Antiplague (Greater) — ур. 10, 160 gp, L; +4, 24 hours (Player Core 2)" },
  { slug: "antiplague-major", price: "675 зм", bulkTenths: 1, level: 14, book: "Antiplague (Major) — ур. 14, 675 gp, L; +4, 24 hours, cures one 14th-level or lower affliction on a success (Player Core 2)" },
  { slug: "bombers-eye-elixir-lesser", price: "14 зм", bulkTenths: 1, level: 4, book: "Bomber's Eye Elixir (Lesser) — ур. 4, 14 gp, L; reduces cover bonus by 1 (Player Core 2)" },
  { slug: "bombers-eye-elixir-greater", price: "700 зм", bulkTenths: 1, level: 14, book: "Bomber's Eye Elixir (Greater) — ур. 14, 700 gp, L; reduces cover bonus by 2 (Player Core 2)" },
  { slug: "bravos-brew-lesser", price: "7 зм", bulkTenths: 1, level: 2, book: "Bravo's Brew (Lesser) — ур. 2, 7 gp, L; +1 Will, +2 vs. fear, 1 hour (Player Core 2)" },
  { slug: "bravos-brew-moderate", price: "150 зм", bulkTenths: 1, level: 10, book: "Bravo's Brew (Moderate) — ур. 10, 150 gp, L; +2 Will, +3 vs. fear, 1 hour (Player Core 2)" },
  { slug: "bravos-brew-greater", price: "700 зм", bulkTenths: 1, level: 15, book: "Bravo's Brew (Greater) — ур. 15, 700 gp, L; +3 Will, +4 vs. fear, success vs. fear becomes critical success, 1 hour (Player Core 2)" },
  { slug: "cheetahs-elixir-lesser", price: "3 зм", bulkTenths: 1, level: 1, book: "Cheetah's Elixir (Lesser) — ур. 1, 3 gp, L; +5 ft Speed, 1 minute (Player Core 2)" },
  { slug: "cheetahs-elixir-moderate", price: "25 зм", bulkTenths: 1, level: 5, book: "Cheetah's Elixir (Moderate) — ур. 5, 25 gp, L; +10 ft Speed, 10 minutes (Player Core 2)" },
  { slug: "cheetahs-elixir-greater", price: "110 зм", bulkTenths: 1, level: 9, book: "Cheetah's Elixir (Greater) — ур. 9, 110 gp, L; +10 ft Speed, 1 hour (Player Core 2)" },
  { slug: "comprehension-elixir-lesser", price: "7 зм", bulkTenths: 1, level: 2, book: "Comprehension Elixir (Lesser) — ур. 2, 7 gp, L; duration 1 minute (Player Core 2)" },
  { slug: "comprehension-elixir-greater", price: "54 зм", bulkTenths: 1, level: 7, book: "Comprehension Elixir (Greater) — ур. 7, 54 gp, L; duration 10 minutes (Player Core 2)" },
  { slug: "darkvision-elixir-lesser", price: "6 зм", bulkTenths: 1, level: 2, book: "Darkvision Elixir (Lesser) — ур. 2, 6 gp, L; duration 10 minutes (Player Core 2)" },
  { slug: "darkvision-elixir-moderate", price: "11 зм", bulkTenths: 1, level: 4, book: "Darkvision Elixir (Moderate) — ур. 4, 11 gp, L; duration 1 hour (Player Core 2)" },
  { slug: "darkvision-elixir-greater", price: "90 зм", bulkTenths: 1, level: 8, book: "Darkvision Elixir (Greater) — ур. 8, 90 gp, L; duration 24 hours (Player Core 2)" },
  { slug: "eagle-eye-elixir-lesser", price: "4 зм", bulkTenths: 1, level: 1, book: "Eagle-Eye Elixir (Lesser) — ур. 1, 4 gp, L; +1 Perception, +2 vs. secret doors and traps, 1 hour (Player Core 2)" },
  { slug: "eagle-eye-elixir-moderate", price: "27 зм", bulkTenths: 1, level: 5, book: "Eagle-Eye Elixir (Moderate) — ур. 5, 27 gp, L; +2 Perception, +3 vs. secret doors and traps, 1 hour (Player Core 2)" },
  { slug: "eagle-eye-elixir-greater", price: "200 зм", bulkTenths: 1, level: 10, book: "Eagle-Eye Elixir (Greater) — ур. 10, 200 gp, L; +3 Perception, +4 vs. secret doors and traps, 1 hour (Player Core 2)" },
  { slug: "eagle-eye-elixir-major", price: "2000 зм", bulkTenths: 1, level: 16, book: "Eagle-Eye Elixir (Major) — ур. 16, 2,000 gp, L; +3 Perception, +4 vs. secret doors and traps, GM rolls within 10 feet, 1 hour (Player Core 2)" },
  { slug: "mistform-elixir-lesser", price: "18 зм", bulkTenths: 1, level: 4, book: "Mistform Elixir (Lesser) — ур. 4, 18 gp, L; duration 3 rounds (Player Core 2)" },
  { slug: "mistform-elixir-moderate", price: "56 зм", bulkTenths: 1, level: 6, book: "Mistform Elixir (Moderate) — ур. 6, 56 gp, L; duration 1 minute (Player Core 2)" },
  { slug: "mistform-elixir-greater", price: "180 зм", bulkTenths: 1, level: 10, book: "Mistform Elixir (Greater) — ур. 10, 180 gp, L; duration 5 minutes (Player Core 2)" },
  { slug: "sea-touch-elixir-lesser", price: "22 зм", bulkTenths: 1, level: 5, book: "Sea Touch Elixir (Lesser) — ур. 5, 22 gp, L; swim Speed 20 feet, duration 10 minutes (Player Core 2)" },
  { slug: "sea-touch-elixir-moderate", price: "300 зм", bulkTenths: 1, level: 12, book: "Sea Touch Elixir (Moderate) — ур. 12, 300 gp, L; swim Speed 20 feet, duration 1 hour, breathe underwater (Player Core 2)" },
  { slug: "sea-touch-elixir-greater", price: "920 зм", bulkTenths: 1, level: 15, book: "Sea Touch Elixir (Greater) — ур. 15, 920 gp, L; swim Speed 20 feet, duration 24 hours, breathe underwater (Player Core 2)" },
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
