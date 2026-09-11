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
   * Числовой тег на черте — это обещание игроку: «здесь изменится число на
   * листе». Обещание должно быть чьё-то.
   *
   * Обмер 11 сентября показал, что из девяноста четырёх помеченных черт
   * восемьдесят одна не давала никакого бонуса вовсе: тег стоял по слову в
   * тексте, а не по механике. «Кошачье падение» числилось дающим бонус к урону
   * (оно укорачивает падение), «Подводный разбойник» — к атаке (он снимает
   * штраф), «Блок щитом» — к КД (это реакция), «Уверенность» — к навыку (она
   * заменяет бросок, а не прибавляет к нему). Теги сняты.
   *
   * Осталось два вида: те, что приложение применяет само, и те, чей бонус
   * настоящий, но узкий или ситуативный — лист такое число показать не может,
   * и мастер применяет его руками. Второй список именной: молча висеть
   * обещание не может.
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

  /** Черты, чей бонус считает приложение. */
  const APPLIED = new Set([
    ...Object.keys(FEAT_EFFECTS),
    ...Object.keys(FEAT_INNATE_SPELLS),
    "canny-acumen",
    "diehard",
    "armor-proficiency",
    "weapon-proficiency",
    // Через разбор текста в `lib/feat-effects.ts`: скорость и языки.
    "nimble-elf-elf",
    "nimble-elf-half-elf",
    "nimble-hooves-tiefling",
    "multilingual",
  ]);

  /**
   * Бонус настоящий, но на лист его не положить: он действует в одном виде
   * местности, против одного вида угроз или в одной проверке из десяти.
   * Значение живёт в тексте черты, который игрок читает.
   */
  const BY_HAND: Record<string, string> = {
    "breath-control": "+1 только против вдыхаемых угроз",
    "intimidating-prowess": "+1 к Запугиванию при Силе 20, +2 у мастера",
    "natural-medicine": "+2 к Медицине только со свежими ингредиентами",
    "oddity-identification": "+2 к Магии только на часть признаков",
    "specialty-crafting": "+1 к Ремеслу одного выбранного вида",
    "terrain-expertise": "+1 к Выживанию в одной выбранной местности",
    "virtuosic-performer": "+1 к Спектаклю одного выбранного вида",
    "wary-disarmament": "+2 только против ловушки, которую сам задел",
  };

  it("у каждого числового тега есть тот, кто его применяет", () => {
    const orphans = allFeats
      .filter((f) => {
        const tags = (f as { tags?: string[] }).tags ?? [];
        return (
          tags.some((t) => NUMERIC_TAGS.has(t)) &&
          !APPLIED.has(f.id) &&
          !(f.id in BY_HAND)
        );
      })
      .map((f) => `${f.name} [${f.id}]`);
    expect(orphans, "тег обещает число, а применять его некому").toEqual([]);
  });

  it("список «руками» не разрастается молча", () => {
    // Каждая строка здесь — сознательное решение, а не свалка. Выросло —
    // значит кто-то добавил помеченную черту и не подключил её.
    expect(Object.keys(BY_HAND).length).toBe(8);
  });

  it("в списке «руками» нет черт, которые приложение уже считает", () => {
    const both = Object.keys(BY_HAND).filter((id) => APPLIED.has(id));
    expect(both, "черта и применяется, и числится ручной").toEqual([]);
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

describe("зелья, одежда и магия против книги", () => {
  /**
   * Одежда Core Rulebook, стр. 287 — все четыре вида. Полный состав: обмер
   * 11 сентября показал, что здесь книга закрыта целиком, и проверка держит
   * это дальше.
   */
  const BOOK_CLOTHING: [string, string][] = [
    ["Обычная одежда", "Clothing (Ordinary)"],
    ["Костюм исследователя", "Clothing (Explorer's)"],
    ["Тонкая одежда", "Clothing (Fine)"],
    ["Зимняя одежда", "Clothing (Winter)"],
  ];

  /**
   * Зелья Core Rulebook с одной ценой. Семейства с градациями (полёт,
   * сопротивление, плавание, уменьшение) сюда не входят: Archives of Nethys
   * не отдаёт их таблицы для легаси-книги, и цены оттуда не процитировать.
   */
  const BOOK_POTIONS: [string, string][] = [
    ["Зелье дубовой кожи", "Barkskin Potion"],
    ["Зелье драконьего дыхания (юного)", "Dragon's Breath Potion (Young)"],
    ["Зелье драконьего дыхания (взрослого)", "Dragon's Breath Potion (Adult)"],
    ["Зелье драконьего дыхания (древнего)", "Dragon's Breath Potion (Wyrm)"],
    ["Зелье невидимости", "Invisibility Potion"],
    ["Панацея", "Panacea"],
    ["Зелье прыжка", "Potion of Leaping"],
    ["Зелье скорости", "Potion of Quickness"],
    ["Зелье языков", "Potion of Tongues"],
    ["Зелье незримости", "Potion of Undetectability"],
    ["Зелье водного дыхания", "Potion of Water Breathing"],
    ["Сыворотка перемены", "Serum of Sex Shift"],
    ["Зелье истинного зрения", "Truesight Potion"],
    ["Целебное зелье (малое)", "Healing Potion (Minor)"],
    ["Зелье правды", "Truth Potion"],
  ];

  /**
   * Магические предметы Core Rulebook до десятого уровня — тот срез, который
   * покупают. Выше десятого это добыча, которую выдаёт мастер; её в магазине
   * нет намеренно. Два предмета того же среза — «Пояс пяти королей» и «Плащ
   * летучей мыши» — не заведены: их действие неоткуда процитировать.
   */
  const BOOK_MAGIC: [string, string][] = [
    ["Камень эона (тускло-серый)", "Aeon Stone (Dull Gray)"],
    ["Камень эона (пыльно-розовая призма)", "Aeon Stone (Dusty Rose Prism)"],
    ["Камень эона (жемчужное веретено)", "Aeon Stone (Pearly White Spindle)"],
    ["Камень эона (обкатанный голыш)", "Aeon Stone (Polished Pebble)"],
    ["Камень эона (лазурная бриолета)", "Aeon Stone (Azure Briolette)"],
    ["Камень эона (прозрачный восьмигранник)", "Aeon Stone (Clear Quartz Octagon)"],
    ["Камень эона (агатовый эллипсоид)", "Aeon Stone (Agate Ellipsoid)"],
    ["Камень эона (западная звезда)", "Aeon Stone (Western Star)"],
    ["Камень эона (золотой самородок)", "Aeon Stone (Gold Nodule)"],
    ["Камень эона (прозрачное веретено)", "Aeon Stone (Clear Spindle)"],
    ["Камень эона (турмалиновая сфера)", "Aeon Stone (Tourmaline Sphere)"],
    ["Камень эона (кимофановый кабошон)", "Aeon Stone (Cymophane Cabochon)"],
    ["Камень эона (перламутровая пирамида)", "Aeon Stone (Pearlescent Pyramid)"],
    ["Брошь защиты", "Brooch of Shielding"],
    ["Рука мага", "Hand of the Mage"],
    ["Браслет рывка", "Bracelet of Dashing"],
    ["Амулет защиты от канала", "Channel Protection Amulet"],
    ["Шляпа магов", "Hat of the Magi"],
    ["Пояс подъёма", "Lifting Belt"],
    ["Знак дипломата", "Diplomat's Badge"],
    ["Ожерелье огненных шаров I", "Necklace of Fireballs I"],
    ["Перчатки хранения", "Gloves of Storing"],
    ["Шляпа маскировки (сильная)", "Hat of Disguise (Greater)"],
    ["Подковы скорости", "Horseshoes of Speed"],
    ["Ожерелье огненных шаров II", "Necklace of Fireballs II"],
    ["Кольцо насыщения", "Ring of Sustenance"],
    ["Кольцо волшебства I", "Ring of Wizardry (Type I)"],
    ["Тапки паучьего лаза", "Slippers of Spider Climbing"],
    ["Ошейник неприметности", "Collar of Inconspicuousness"],
    ["Ошейник сочувствия", "Collar of Empathy"],
    ["Глаза орла", "Eyes of the Eagle"],
    ["Шляпа магов (сильная)", "Hat of the Magi (Greater)"],
    ["Ранец полуросликов", "Knapsack of Halflingkind"],
    ["Ожерелье огненных шаров III", "Necklace of Fireballs III"],
    ["Филактерия верности", "Phylactery of Faithfulness"],
    ["Плащ шарлатана", "Cape of the Mountebank"],
    ["Облачение друида", "Druid's Vestments"],
    ["Кольцо контрзаклинания", "Ring of Counterspells"],
    ["Кольцо сопротивления стихии (сильное)", "Ring of Energy Resistance (Greater)"],
    ["Кольцо лжи", "Ring of Lies"],
    ["Кольцо волшебства II", "Ring of Wizardry (Type II)"],
    ["Фигурка (ониксовый пёс)", "Wondrous Figurine (Onyx Dog)"],
    ["Святые чётки", "Holy Prayer Beads"],
    ["Колокольчик отпирания", "Chime of Opening"],
    ["Рог тумана", "Horn of Fog"],
    ["Универсальный инструмент путника", "Traveler's Any-Tool"],
    ["Бутылка воздуха", "Bottled Air"],
    ["Кувшин бесконечной воды", "Decanter of Endless Water"],
    ["Фигурка (нефритовая змея)", "Wondrous Figurine (Jade Serpent)"],
    ["Сумка хранения (II тип)", "Bag of Holding (Type II)"],
    ["Жезл чудес", "Rod of Wonder"],
    ["Рог разрушения", "Horn of Blasting"],
    ["Незыблемый стержень", "Immovable Rod"],
    ["Раковина тритона", "Triton's Conch"],
    ["Фигурка (золотые львы)", "Wondrous Figurine (Golden Lions)"],
    ["Сумка хранения (I тип)", "Bag of Holding (Type I)"],
    ["Плащ эльфов", "Cloak of Elvenkind"],
    ["Сапоги эльфов", "Boots of Elvenkind"],
    ["Очки ночи", "Goggles of Night"],
    ["Шляпа маскировки", "Hat of Disguise"],
    ["Наручи брони I", "Bracers of Armor I"],
    ["Кольцо сопротивления стихии", "Ring of Energy Resistance"],
    ["Кольцо тарана", "Ring of the Ram"],
    ["Негасимый факел", "Everburning Torch"],
  ];

  it("вся одежда книги есть в магазине", () => {
    const names = new Set(shopData.map((i) => i.name));
    const missing = BOOK_CLOTHING.filter(([ru]) => !names.has(ru)).map(
      ([ru, en]) => `${ru} (${en})`,
    );
    expect(missing, "в книге есть, у нас нет").toEqual([]);
  });

  it("зелья книги с ценой есть в магазине", () => {
    const names = new Set(shopData.map((i) => i.name));
    const missing = BOOK_POTIONS.filter(([ru]) => !names.has(ru)).map(
      ([ru, en]) => `${ru} (${en})`,
    );
    expect(missing, "в книге есть, у нас нет").toEqual([]);
  });

  it("магия книги до десятого уровня есть в магазине", () => {
    const names = new Set(shopData.map((i) => i.name));
    const missing = BOOK_MAGIC.filter(([ru]) => !names.has(ru)).map(
      ([ru, en]) => `${ru} (${en})`,
    );
    expect(missing, "в книге есть, у нас нет").toEqual([]);
  });

  it("магия выше десятого уровня в магазин не просачивается", () => {
    // Граница среза — решение, а не случайность: если завтра появится
    // предмет двенадцатого уровня, пусть это будет осознанный шаг.
    const KNOWN_HIGH = new Set([
      "Сапоги скорости",
      "Пояс силы великана",
      "Диадема убеждения",
      "Оберегающая татуировка",
      "Посох огня",
      "Посох исцеления",
      "Верёвка лазания",
      "Святой мститель",
    ]);
    const over = shopData
      .filter(
        (i) =>
          (i.category === "magic-item" || i.category === "artifact") &&
          i.level > 10 &&
          !KNOWN_HIGH.has(i.name),
      )
      .map((i) => `${i.name} — ур. ${i.level}`);
    expect(over, "предмет выше среза без решения").toEqual([]);
  });
});

describe("семейства с градациями заведены целиком", () => {
  /**
   * Проверка в обратную сторону для алхимии.
   *
   * До 11 сентября у семейств с градациями лежала ровно одна запись — та, что
   * завели первой. Кислота в склянке была только слабой, противоядие только
   * слабым, а шести мутагенов не было вовсе: таблиц градаций для легаси-книги в
   * справочнике нет, страницы этих предметов подменены ремастером, и
   * процитировать числа было неоткуда. Владелец решил брать числа Player Core 2.
   *
   * Дыру в семействе не видела ни одна проверка: та, что сверяла цены, шла по
   * тому, что лежит. Здесь наоборот — состав семейства пришпилен к источнику,
   * поэтому пропавшая градация роняет набор.
   */
  const GRADES = ["minor", "lesser", "moderate", "greater", "major", "true"];

  /** Семейство: слуг без градации → градации, которые есть в источнике. */
  const FAMILIES: Record<string, string[]> = {
    // Бомбы: лестница одна для всех — 1/3/11/17 уровни, 3/10/250/2500 зм.
    "acid-flask": ["lesser", "moderate", "greater", "major"],
    "alchemists-fire": ["lesser", "moderate", "greater", "major"],
    "bottled-lightning": ["lesser", "moderate", "greater", "major"],
    "frost-vial": ["lesser", "moderate", "greater", "major"],
    "tanglefoot-bag": ["lesser", "moderate", "greater", "major"],
    thunderstone: ["lesser", "moderate", "greater", "major"],
    // В ремастере дымовая палочка называется Smoke Ball и градаций у неё две.
    smokestick: ["lesser", "greater"],
    // Мутагены: 1/3/11/17 уровни, 4/12/300/3000 зм.
    "bestial-mutagen": ["lesser", "moderate", "greater", "major"],
    "cognitive-mutagen": ["lesser", "moderate", "greater", "major"],
    "juggernaut-mutagen": ["lesser", "moderate", "greater", "major"],
    "quicksilver-mutagen": ["lesser", "moderate", "greater", "major"],
    "serene-mutagen": ["lesser", "moderate", "greater", "major"],
    "silvertongue-mutagen": ["lesser", "moderate", "greater", "major"],
    // Эликсиры.
    "elixir-of-life": ["minor", "lesser", "moderate", "greater", "major", "true"],
    antidote: ["lesser", "moderate", "greater", "major"],
    antiplague: ["lesser", "moderate", "greater", "major"],
    "bombers-eye-elixir": ["lesser", "greater"],
    "bravos-brew": ["lesser", "moderate", "greater"],
    "cheetahs-elixir": ["lesser", "moderate", "greater"],
    "comprehension-elixir": ["lesser", "greater"],
    "darkvision-elixir": ["lesser", "moderate", "greater"],
    "eagle-eye-elixir": ["lesser", "moderate", "greater", "major"],
    "mistform-elixir": ["lesser", "moderate", "greater"],
    "sea-touch-elixir": ["lesser", "moderate", "greater"],
    "leaper-s-elixir": ["lesser", "greater"],
    "salamander-elixir": ["lesser", "moderate", "greater"],
    "winter-wolf-elixir": ["lesser", "moderate", "greater"],
    "healing-potion": ["minor", "lesser", "moderate", "greater", "major"],
  };

  /**
   * Отдельный случай: у части магических предметов книга не даёт лестницы
   * градаций, а даёт обычную вещь и одну усиленную — «Шляпа личины» и «Шляпа
   * личины (большая)». Базовый слуг у них без хвоста, и это правильно, а не
   * недопереименование.
   */
  const BASE_PLUS_GREATER = [
    "hat-of-disguise",
    "hat-of-the-magi",
    "ring-of-energy-resistance",
  ];

  /**
   * Семейства, которых в магазине нет намеренно. Причина у обеих одна: цены в
   * источнике нет вовсе — предмет только изготавливается, купить его негде.
   */
  const NOT_SOLD: Record<string, string> = {
    "philosophers-stone": "Philosopher's Stone — ур. 20, цены в источнике нет",
    "elixir-of-rejuvenation": "Elixir of Rejuvenation — ур. 20, цены в источнике нет",
  };

  const slugs = new Set(shopData.map((i) => i.slug));

  it("у каждого семейства все градации источника", () => {
    const broken: string[] = [];
    for (const [base, grades] of Object.entries(FAMILIES)) {
      const missing = grades.filter((g) => !slugs.has(`${base}-${g}`));
      if (missing.length > 0) broken.push(`${base}: нет ${missing.join(", ")}`);
    }
    expect(broken, "семейство заведено не целиком").toEqual([]);
  });

  it("градаций сверх источника нет", () => {
    const extra: string[] = [];
    for (const slug of slugs) {
      const m = /^(.+)-(minor|lesser|moderate|greater|major|true)$/.exec(slug);
      if (!m) continue;
      const [, base, grade] = m;
      const known = FAMILIES[base];
      // Не всякий слуг с таким хвостом — градация: «holy-water» хвоста не имеет,
      // а вот «dragons-breath-potion-young» имеет свой набор ступеней и сюда не
      // попадает. Если база незнакома — значит семейство не описано здесь.
      if (BASE_PLUS_GREATER.includes(base)) {
        // Такое семейство состоит из базы и «большой» ступени — обе должны быть.
        if (grade !== "greater") extra.push(`${slug}: у «${base}» есть только большая ступень`);
      } else if (!known) {
        extra.push(`${slug}: семейство «${base}» не описано`);
      } else if (!known.includes(grade)) {
        extra.push(`${slug}: градации «${grade}» в источнике нет`);
      }
    }
    expect(extra, "лишняя градация или неописанное семейство").toEqual([]);
  });

  it("базовый слуг без градации не остаётся", () => {
    // Пока семейство было из одной записи, слуг писался без хвоста:
    // «acid-flask». После достройки такой слуг означает недопереименованное
    // семейство — две записи на одну и ту же слабую градацию.
    const bare = Object.keys(FAMILIES).filter((base) => slugs.has(base));
    expect(bare, "слуг без градации при заведённом семействе").toEqual([]);
  });

  it("у базы с «большой» ступенью есть и то и другое", () => {
    for (const base of BASE_PLUS_GREATER) {
      expect(slugs.has(base), base).toBe(true);
      expect(slugs.has(`${base}-greater`), base).toBe(true);
    }
  });

  it("семейства, которых нет, названы с причиной", () => {
    for (const [base, why] of Object.entries(NOT_SOLD)) {
      expect(why.length, base).toBeGreaterThan(20);
      for (const g of GRADES) expect(slugs.has(`${base}-${g}`), base).toBe(false);
    }
    expect(Object.keys(NOT_SOLD).length).toBe(2);
  });
});

describe("подпись магазина называет все разряды", () => {
  /**
   * Подпись под заголовком магазина перечисляла разряды словами, и список
   * отстал от товара: магазин вырос до одиннадцати разрядов, а в подписи
   * остались восемь — не было ни зелий, ни одежды, ни артефактов.
   *
   * Проверка идёт от данных к тексту: каждый разряд, в котором что-то лежит,
   * должен быть назван.
   */
  it("каждый непустой разряд упомянут", () => {
    const page = readFileSync(
      new URL("../app/shop/page.tsx", import.meta.url),
      "utf8",
    );
    const subtitle = /subtitle="([^"]+)"/.exec(page)?.[1] ?? "";
    expect(subtitle.length, "подпись магазина не найдена").toBeGreaterThan(20);

    const used = new Set(shopData.map((i) => i.category));
    // Слово в подписи стоит в родительном или множественном числе, поэтому
    // сверяем по основе, а не по точному совпадению с ярлыком.
    const STEM: Record<string, string> = {
      weapon: "Оружие",
      armor: "Броня",
      clothing: "одежда",
      gear: "снаряжение",
      potion: "зель",
      alchemical: "алхими",
      poison: "яды",
      talisman: "талисман",
      scroll: "свитк",
      "magic-item": "магическ",
      artifact: "артефакт",
    };
    const missing = [...used].filter((c) => {
      const stem = STEM[c];
      return !stem || !subtitle.toLowerCase().includes(stem.toLowerCase());
    });
    expect(missing, "разряд есть в товаре, а в подписи не назван").toEqual([]);
  });
});
