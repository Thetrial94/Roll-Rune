import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { CLASS_CHOICES } from "@/lib/class-choices";
import { FEAT_CHOICE_REQ } from "@/lib/feat-prerequisites";
import { allFeats } from "@/lib/feats-data";
import { FEAT_EFFECTS } from "@/lib/feat-mechanics";
import { FEAT_INNATE_SPELLS } from "@/lib/feat-innate-spells";
import { classList } from "@/lib/feats-data";
import { characterClassLabels, shopData } from "@/lib/data";

/**
 * Проверки в обратную сторону.
 *
 * Всё, что было написано раньше, шло от данных к книге: взять запись и
 * убедиться, что числа верны. Такая проверка не видит ничего из того, что
 * пропало по дороге или разъехалось между файлами, — а именно так и нашлись
 * четыре поломки разом:
 *
 *   • движок требований ждал муз `muse-enigma` и `muse-polymath`, а список для
 *     показа предлагал `muse-lore` и `muse-war` — совпадала одна муза из трёх;
 *   • шаг мастера повышения сравнивал класс со строкой «колдун», которой ни
 *     одни данные породить не могут, — шаг не срабатывал ни разу;
 *   • список названий классов знал одиннадцать классов из двенадцати, и
 *     Изобретатель молча выпадал из подсказок и из магазина;
 *   • черты «Владение бронёй» и «Владение оружием» были помечены как влияющие
 *     на КД и атаку и не влияли ни на что.
 *
 * Здесь пять проверок, каждая идёт от того, чего ждёт код или книга, к тому,
 * дают ли это данные.
 */

describe("движок требований и списки выбора", () => {
  it("каждый ключ выбора, который требует черта, существует", () => {
    const keys = new Set(CLASS_CHOICES.map((c) => c.key));
    const unknown = Object.entries(FEAT_CHOICE_REQ)
      .filter(([, req]) => !keys.has(req.key))
      .map(([featId, req]) => `${featId} → ${req.key}`);
    expect(unknown, "черта требует несуществующий выбор").toEqual([]);
  });

  it("каждый вариант, который требует черта, есть в этом выборе", () => {
    const byKey = new Map(
      CLASS_CHOICES.map((c) => [c.key, new Set(c.options.map((o) => o.id))]),
    );
    const unknown: string[] = [];
    for (const [featId, req] of Object.entries(FEAT_CHOICE_REQ)) {
      const options = byKey.get(req.key);
      if (!options) continue;
      for (const id of req.options) {
        if (!options.has(id)) unknown.push(`${featId} → ${req.key}/${id}`);
      }
    }
    expect(unknown, "черта требует вариант, которого нельзя выбрать").toEqual([]);
  });

});

describe("мёртвых наборов данных нет", () => {
  /**
   * `lib/class-options-data.ts` жил своей жизнью: четыре покровителя, три музы
   * и две доктрины со своими идентификаторами. Музы и доктрины оттуда не читал
   * никто, покровителей читала одна недостижимая ветка — и всё это считалось
   * содержимым приложения, пока не полез в код. Проверка простая: файл с
   * данными, который никто не импортирует, — мёртвый.
   */
  it("каждый файл данных кем-то используется", () => {
    const libDir = new URL("./", import.meta.url);
    const rootDir = new URL("../", import.meta.url);
    const files = readdirSync(libDir)
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .map((f) => f.replace(/\.ts$/, ""));

    const sources: string[] = [];
    const walk = (dir: URL) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === ".next") continue;
        const child = new URL(
          entry.name + (entry.isDirectory() ? "/" : ""),
          dir,
        );
        if (entry.isDirectory()) walk(child);
        else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
          sources.push(readFileSync(child, "utf-8"));
        }
      }
    };
    walk(new URL("lib/", rootDir));
    walk(new URL("components/", rootDir));
    walk(new URL("app/", rootDir));

    const orphans = files.filter((name) => {
      const needle = `"@/lib/${name}"`;
      const relative = `"./${name}"`;
      const hits = sources.filter(
        (src) => src.includes(needle) || src.includes(relative),
      );
      return hits.length === 0;
    });
    // Точки входа, которые подключаются не импортом: их перечисляем явно.
    const ENTRY_POINTS = new Set(["blob-remote.offline"]);
    expect(
      orphans.filter((o) => !ENTRY_POINTS.has(o)),
      "файл данных, который никто не импортирует",
    ).toEqual([]);
  });
});

describe("списки классов согласованы", () => {
  it("справочник черт и названия классов знают одни и те же классы", () => {
    const fromLabels = new Set(
      Object.values(characterClassLabels).map((n) => n.toLowerCase()),
    );
    const fromFeats = new Set(classList.map((n) => n.toLowerCase()));
    expect([...fromFeats].filter((n) => !fromLabels.has(n))).toEqual([]);
    expect([...fromLabels].filter((n) => !fromFeats.has(n))).toEqual([]);
  });

  it("у каждого класса есть предметы в магазине", () => {
    const empty = Object.keys(characterClassLabels).filter(
      (cls) =>
        !shopData.some((i) =>
          (i.compatibleClasses as string[]).includes(cls),
        ),
    );
    expect(empty, "класс есть, а фильтр магазина по нему пуст").toEqual([]);
  });
});

describe("ветки интерфейса достижимы", () => {
  it("мастер повышения сравнивает класс только с настоящими именами", () => {
    // Так и жил шаг «Выбор покровителя»: сравнение с «колдун», которого нет.
    const source = readFileSync(
      new URL("../components/level-up-wizard.tsx", import.meta.url),
      "utf-8",
    );
    const known = new Set(classList.map((n) => n.toLowerCase()));
    const compared = [
      ...source.matchAll(/className\s*===\s*"([^"]+)"/g),
    ].map((m) => m[1]);
    const unknown = compared.filter((n) => !known.has(n.toLowerCase()));
    expect(unknown, "сравнение с несуществующим классом").toEqual([]);
  });
});

describe("черты, заявленные как влияющие на числа", () => {
  /**
   * Черта с тегом вроде `hp_bonus` обещает игроку изменение на листе. Либо
   * механика есть, либо черта названа здесь — молча висеть обещание не может.
   *
   * Теги на черте стоят и там, где числа меняет не лист, а мастер: «Быстрый
   * обыск» помечен `skill_bonus`, хотя вдвое сокращает время обыска. Поэтому
   * список исключений большой и это нормально — важно, что он явный.
   */
  const NUMERIC_TAGS = new Set([
    "hp_bonus",
    "speed_bonus",
    "ac_bonus",
    "save_bonus",
    "attack_bonus",
    "damage_bonus",
    "skill_bonus",
    "language",
  ]);

  it("либо подключена, либо явно в списке известных", () => {
    const wired = new Set([
      ...Object.keys(FEAT_EFFECTS),
      ...Object.keys(FEAT_INNATE_SPELLS),
      "canny-acumen",
      "diehard",
      "armor-proficiency",
      "weapon-proficiency",
    ]);
    const tagged = allFeats.filter((f) => {
      const tags = (f as { tags?: string[] }).tags ?? [];
      return tags.some((t) => NUMERIC_TAGS.has(t));
    });
    const pending = tagged.filter((f) => !wired.has(f.id)).map((f) => f.id);
    // Число зафиксировано: подключил черту — уменьши, добавил помеченную —
    // либо подключи, либо осознанно увеличь.
    expect(pending.length).toBe(94);
  });
});

describe("ассортимент магазина против книги", () => {
  /**
   * Список из Core Rulebook, стр. 274–275. Проверка идёт от книги к нам:
   * именно так нашлась пропавшая кольчужная рубаха, которую ни одна прежняя
   * проверка увидеть не могла — сверялось только то, что уже лежит в файле.
   */
  const BOOK_ARMOR: [string, string][] = [
    ["Стёганый доспех", "Padded Armor"],
    ["Кожаный доспех", "Leather Armor"],
    ["Усиленный кожаный доспех", "Studded Leather Armor"],
    ["Кольчужная рубаха", "Chain Shirt"],
    ["Доспех из шкуры", "Hide Armor"],
    ["Чешуйчатый доспех", "Scale Mail"],
    ["Кольчатый доспех", "Chain Mail"],
    ["Нагрудник", "Breastplate"],
    ["Наборный доспех", "Splint Mail"],
    ["Полулаты", "Half Plate"],
    ["Полный латный доспех", "Full Plate"],
  ];
  const BOOK_SHIELDS: [string, string][] = [
    ["Баклер", "Buckler"],
    ["Деревянный щит", "Wooden Shield"],
    ["Тяжёлый стальной щит", "Steel Shield"],
    ["Башенный щит", "Tower Shield"],
  ];

  /**
   * Всё покупаемое оружие Core Rulebook, стр. 278–282. Без боеприпасов,
   * кулака, удара щитом и алхимической бомбы: первое продаётся отдельной
   * строкой расходников, остальное не покупается вовсе.
   */
  const BOOK_WEAPONS: [string, string][] = [
    ["Алебарда", "Halberd"],
    ["Арбалет", "Crossbow"],
    ["Боевая кирка", "Pick"],
    ["Боевой молот", "Warhammer"],
    ["Боевой топор", "Battle Axe"],
    ["Боевой цеп", "War Flail"],
    ["Боевой шест", "Bo Staff"],
    ["Большая кирка", "Greatpick"],
    ["Булава", "Mace"],
    ["Вилка карманника", "Filcher's Fork"],
    ["Гизарма", "Guisarme"],
    ["Глефа", "Glaive"],
    ["Гномий крюкастый молот", "Gnome Hooked Hammer"],
    ["Гномий хлыстобулав", "Gnome Flickmace"],
    ["Дага", "Main-gauche"],
    ["Дварфийский боевой топор", "Dwarven War Axe"],
    ["Двуручный меч", "Greatsword"],
    ["Длинное копьё", "Longspear"],
    ["Длинный лук", "Longbow"],
    ["Длинный меч", "Longsword"],
    ["Дротик", "Dart"],
    ["Дубина", "Club"],
    ["Дубинка", "Sap"],
    ["Духовая трубка", "Blowgun"],
    ["Звёздный нож", "Starknife"],
    ["Кавалерийское копьё", "Lance"],
    ["Кама", "Kama"],
    ["Катана", "Katana"],
    ["Катар", "Katar"],
    ["Кинжал", "Dagger"],
    ["Клановый кинжал", "Clan Dagger"],
    ["Конеруб", "Horsechopper"],
    ["Копьё", "Spear"],
    ["Короткий лук", "Shortbow"],
    ["Короткий меч", "Shortsword"],
    ["Коса", "Scythe"],
    ["Кукри", "Kukri"],
    ["Латная перчатка", "Gauntlet"],
    ["Лёгкая булава", "Light Mace"],
    ["Лёгкая кирка", "Light Pick"],
    ["Лёгкий молот", "Light Hammer"],
    ["Метательное копьё", "Javelin"],
    ["Молот-колотушка", "Maul"],
    ["Моргенштерн", "Morningstar"],
    ["Нунчаку", "Nunchaku"],
    ["Орочий кастетный кинжал", "Orc Knuckle Dagger"],
    ["Орочий шеелом", "Orc Necksplitter"],
    ["Палица", "Greatclub"],
    ["Пилозубая сабля", "Sawtooth Saber"],
    ["Плеть", "Whip"],
    ["Полуторный меч", "Bastard Sword"],
    ["Посох", "Staff"],
    ["Праща", "Sling"],
    ["Пращевой посох полуросликов", "Halfling Sling Staff"],
    ["Рансер", "Ranseur"],
    ["Рапира", "Rapier"],
    ["Ручной арбалет", "Hand Crossbow"],
    ["Сай", "Sai"],
    ["Секира", "Greataxe"],
    ["Серп", "Sickle"],
    ["Скимитар", "Scimitar"],
    ["Собакорез", "Dogslicer"],
    ["Составной длинный лук", "Composite Longbow"],
    ["Составной короткий лук", "Composite Shortbow"],
    ["Сюрикэн", "Shuriken"],
    ["Топор", "Hatchet"],
    ["Трезубец", "Trident"],
    ["Тяжёлый арбалет", "Heavy Crossbow"],
    ["Фальчион", "Falchion"],
    ["Храмовый меч", "Temple Sword"],
    ["Цеп", "Flail"],
    ["Шипованная перчатка", "Spiked Gauntlet"],
    ["Шипованная цепь", "Spiked Chain"],
    ["Щитовой умбон", "Shield Boss"],
    ["Щитовые шипы", "Shield Spikes"],
    ["Эльфийский кривой клинок", "Elven Curve Blade"],
  ];

  it("всё оружие книги есть в магазине", () => {
    const names = new Set(shopData.map((i) => i.name));
    const missing = BOOK_WEAPONS.filter(([ru]) => !names.has(ru)).map(
      ([ru, en]) => `${ru} (${en})`,
    );
    expect(missing, "в книге есть, у нас нет").toEqual([]);
  });

  it("вся броня и все щиты книги есть в магазине", () => {
    const names = new Set(shopData.map((i) => i.name));
    const missing = [...BOOK_ARMOR, ...BOOK_SHIELDS]
      .filter(([ru]) => !names.has(ru))
      .map(([ru, en]) => `${ru} (${en})`);
    expect(missing, "в книге есть, у нас нет").toEqual([]);
  });
});
