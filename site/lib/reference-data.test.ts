import { describe, it, expect } from "vitest";
import {
  BESTIARY_CREATURES,
  BESTIARY_HAZARDS,
  BESTIARY_ENVIRONMENTS,
} from "@/lib/bestiary-data";
import { SPELLS, spellsByTradition, findSpell } from "@/lib/magic-spells";
import {
  spellsByLevel,
  focusSpells,
  getSpellById,
  getFocusSpellById,
  getFocusSpellsByClass,
} from "@/lib/spells-data";
import { TRADITION_LABEL } from "@/lib/spellcasting";
import {
  shopData,
  shopCategoryLabels,
  worldData,
  categoryTitles,
  type ShopCategory,
  type WorldCategory,
} from "@/lib/data";
import {
  DOMAINS,
  DEITY_ARCHETYPES,
  findDeityByName,
  DIVINE_FONT_LABEL,
  findDomain,
  domainsOf,
} from "@/lib/deities-data";

/**
 * Справочники растут вручную, поэтому за ними следит отдельная проверка:
 * она ловит опечатки и дубли раньше, чем их увидит игрок.
 */

describe("бестиарий", () => {
  it("набор не пустой и покрывает низкие и высокие уровни", () => {
    expect(BESTIARY_CREATURES.length).toBeGreaterThanOrEqual(35);
    const levels = BESTIARY_CREATURES.map((c) => c.level);
    expect(Math.min(...levels)).toBeLessThanOrEqual(0);
    expect(Math.max(...levels)).toBeGreaterThanOrEqual(15);
  });

  it("на каждом уровне партии есть кого поставить", () => {
    // Генератор подбирает существ от уровня партии −4 до +4, поэтому дыр
    // в середине шкалы быть не должно.
    for (let level = 1; level <= 12; level++) {
      const near = BESTIARY_CREATURES.filter(
        (c) => c.level >= level - 4 && c.level <= level + 4,
      );
      expect(near.length, `уровень партии ${level}`).toBeGreaterThan(0);
    }
  });

  it("на каждом уровне партии есть из кого выбирать, а не единственный вариант", () => {
    // Генератору нужен выбор: иначе «Сгенерировать» каждый раз даёт один и
    // тот же состав, сколько бы случайности внутри ни было.
    // Шкала целиком, от первого уровня до двадцатого: раньше выше
    // одиннадцатого набор кончался и генератор собирал бой из чего попало.
    for (let level = 1; level <= 20; level++) {
      const near = BESTIARY_CREATURES.filter(
        (c) => c.level >= level - 4 && c.level <= level + 4,
      );
      expect(near.length, `уровень партии ${level}`).toBeGreaterThanOrEqual(6);
      const families = new Set(near.flatMap((c) => c.traits));
      expect(
        families.size,
        `семейства на уровне ${level}`,
      ).toBeGreaterThanOrEqual(8);
    }
  });

  it("в наборе есть нежить, звери, конструкции и феи, а не одни гуманоиды", () => {
    const traits = new Set(BESTIARY_CREATURES.flatMap((c) => c.traits));
    for (const family of [
      "нежить",
      "животное",
      "конструкция",
      "фея",
      "зверь",
    ]) {
      expect(traits.has(family), `нет семейства «${family}»`).toBe(true);
    }
  });

  it("идентификаторы уникальны", () => {
    const ids = BESTIARY_CREATURES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("названия не повторяются", () => {
    const names = BESTIARY_CREATURES.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("у каждого существа заполнены имя, трейты и статы", () => {
    for (const creature of BESTIARY_CREATURES) {
      expect(creature.name.trim().length, creature.id).toBeGreaterThan(0);
      expect(creature.traits.length, creature.id).toBeGreaterThan(0);
      expect(creature.level, creature.id).toBeGreaterThanOrEqual(-1);
      expect(creature.level, creature.id).toBeLessThanOrEqual(25);
    }
  });

  it("статы правдоподобны: КД, хиты, Восприятие и скорость положительны", () => {
    for (const creature of BESTIARY_CREATURES) {
      expect(creature.ac ?? 0, creature.id).toBeGreaterThan(0);
      expect(creature.hp ?? 0, creature.id).toBeGreaterThan(0);
      expect(creature.perception ?? 0, creature.id).toBeGreaterThanOrEqual(0);
      expect(creature.speed ?? 0, creature.id).toBeGreaterThan(0);
    }
  });

  it("окружения существ есть в общем списке фильтра", () => {
    for (const creature of BESTIARY_CREATURES) {
      for (const environment of creature.environments ?? []) {
        expect(BESTIARY_ENVIRONMENTS, creature.id).toContain(environment);
      }
    }
  });

  it("опасности уникальны и разложены по уровням", () => {
    const ids = BESTIARY_HAZARDS.map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(BESTIARY_HAZARDS.some((h) => h.complex)).toBe(true);
    expect(BESTIARY_HAZARDS.some((h) => !h.complex)).toBe(true);
    for (const hazard of BESTIARY_HAZARDS) {
      expect(hazard.level, hazard.id).toBeGreaterThan(0);
    }
  });
});

describe("заклинания", () => {
  it("идентификаторы уникальны и находятся по поиску", () => {
    const ids = SPELLS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const spell of SPELLS) {
      expect(findSpell(spell.id)?.name, spell.id).toBe(spell.name);
    }
  });

  it("названия не повторяются", () => {
    const names = SPELLS.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("у каждого заклинания есть традиция, признаки, действия и описание", () => {
    for (const spell of SPELLS) {
      expect(spell.traditions.length, spell.id).toBeGreaterThan(0);
      expect(spell.traits.length, spell.id).toBeGreaterThan(0);
      expect(spell.actions.trim().length, spell.id).toBeGreaterThan(0);
      expect(spell.short.trim().length, spell.id).toBeGreaterThan(10);
    }
  });

  it("традиции только из известных четырёх", () => {
    for (const spell of SPELLS) {
      for (const tradition of spell.traditions) {
        expect(Object.keys(TRADITION_LABEL), spell.id).toContain(tradition);
      }
    }
  });

  it("круг согласован с видом заклинания", () => {
    for (const spell of SPELLS) {
      if (spell.kind === "cantrip") expect(spell.rank, spell.id).toBe(0);
      else if (spell.kind === "focus") {
        // Композиции барда бывают кантрипами: «Воодушевляющая отвага» имеет
        // нулевой круг и не тратит фокусное очко, но выбирается там же, где
        // прочие композиции, поэтому лежит среди фокусных.
        expect(spell.rank, spell.id).toBeGreaterThanOrEqual(0);
      } else expect(spell.rank, spell.id).toBeGreaterThan(0);
      expect(spell.rank, spell.id).toBeLessThanOrEqual(10);
    }
  });

  it("в каждой традиции есть кантрипы и заклинания низких кругов", () => {
    for (const tradition of Object.keys(TRADITION_LABEL) as Array<
      "arcane" | "divine" | "occult" | "primal"
    >) {
      const list = spellsByTradition(tradition);
      expect(list.length, tradition).toBeGreaterThan(0);
      expect(
        list.some((s) => s.kind === "cantrip"),
        `кантрипы: ${tradition}`,
      ).toBe(true);
      expect(
        list.some((s) => s.kind === "spell" && s.rank <= 3),
        `низкие круги: ${tradition}`,
      ).toBe(true);
    }
  });

  it("фокус-заклинания есть и помечены признаком «фокус»", () => {
    const focus = SPELLS.filter((s) => s.kind === "focus");
    expect(focus.length).toBeGreaterThanOrEqual(4);
    for (const spell of focus) {
      // «Вдохновить отвагу» — композиционный кантрип: очков фокуса он не
      // тратит, и признака «фокус» в книге у него нет. Признак композиции
      // здесь равноценен.
      expect(
        spell.traits.includes("фокус") || spell.traits.includes("композиция"),
        spell.id,
      ).toBe(true);
    }
  });
});

describe("единый список заклинаний", () => {
  it("лист персонажа и экран магии читают один источник", () => {
    const fromSheet = Object.values(spellsByLevel).flat();
    const notFocus = SPELLS.filter((s) => s.kind !== "focus");
    expect(fromSheet).toHaveLength(notFocus.length);
    for (const spell of notFocus) {
      const same = fromSheet.find((s) => s.id === spell.id);
      expect(same?.name, spell.id).toBe(spell.name);
      expect(same?.level, spell.id).toBe(spell.rank);
    }
  });

  it("каждое заклинание находится по своему идентификатору", () => {
    for (const spell of SPELLS.filter((s) => s.kind !== "focus")) {
      expect(getSpellById(spell.id)?.name, spell.id).toBe(spell.name);
    }
  });

  it("круги от нулевого до восьмого и десятый не пустые", () => {
    // Круг 9 пока не наполнен — это остаток этапа A, см. дорожную карту.
    for (const rank of [0, 1, 2, 3, 4, 5, 6, 7, 8, 10]) {
      expect(spellsByLevel[rank]?.length ?? 0, `круг ${rank}`).toBeGreaterThan(
        0,
      );
    }
  });

  it("старые идентификаторы не потеряны: заклинания игроков находятся", () => {
    // Эти идентификаторы лежат в сохранённых персонажах с прежней версии.
    const legacy = [
      "spell-1a",
      "spell-1b",
      "spell-1e",
      "spell-1g",
      "spell-1h",
      "spell-1k",
      "spell-1o",
      "spell-1p",
      "spell-2a",
      "spell-2b",
      "spell-2d",
      "spell-2g",
      "spell-3a",
      "spell-4a",
    ];
    for (const id of legacy) {
      expect(getSpellById(id)?.name, id).toBeTruthy();
    }
  });

  it("старые идентификаторы ведут на заклинание того же круга", () => {
    expect(getSpellById("spell-2a")?.level).toBe(3); // Огненный шар — третий круг
    expect(getSpellById("spell-1b")?.level).toBe(0); // Свет — кантрип
    expect(getSpellById("spell-4a")?.level).toBe(4); // Стена огня
  });

  it("несуществующий идентификатор ничего не возвращает", () => {
    expect(getSpellById("нет-такого")).toBeUndefined();
    expect(getFocusSpellById("нет-такого")).toBeUndefined();
  });

  it("фокус-заклинания из общего списка попадают в набор листа", () => {
    for (const spell of SPELLS.filter((s) => s.kind === "focus")) {
      expect(getFocusSpellById(spell.id)?.name, spell.id).toBe(spell.name);
    }
  });

  it("у каждого заклинательского класса есть фокус-заклинания", () => {
    for (const className of [
      "бард",
      "жрец",
      "друид",
      "волшебник",
      "чародей",
      "чемпион",
      "следопыт",
    ]) {
      expect(
        getFocusSpellsByClass(className).length,
        className,
      ).toBeGreaterThan(0);
    }
  });

  it("идентификаторы фокус-заклинаний не пересекаются", () => {
    const ids = focusSpells.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("магазин", () => {
  it("предметов не меньше сотни, как обещано в описании раздела", () => {
    expect(shopData.length).toBeGreaterThanOrEqual(100);
  });

  it("идентификаторы и названия уникальны", () => {
    const slugs = shopData.map((i) => i.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const names = shopData.map((i) => i.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("в каждой категории что-то есть", () => {
    for (const category of Object.keys(shopCategoryLabels) as ShopCategory[]) {
      const list = shopData.filter((i) => i.category === category);
      expect(list.length, category).toBeGreaterThan(0);
    }
  });

  it("у предмета заполнены цена, Bulk, оба описания и классы", () => {
    for (const item of shopData) {
      expect(item.price.trim().length, item.slug).toBeGreaterThan(0);
      expect(Number.isInteger(item.bulkTenths), item.slug).toBe(true);
      expect(item.shortDescription.trim().length, item.slug).toBeGreaterThan(
        10,
      );
      expect(item.description.trim().length, item.slug).toBeGreaterThan(30);
      expect(item.compatibleClasses.length, item.slug).toBeGreaterThan(0);
    }
  });

  it("Bulk каждого предмета — законное значение из книги", () => {
    // Значения в книге бывают только: — (0), L (1) и целые Bulk (10, 20, ...).
    // Дробных Bulk в PF2e не существует. Исключение — связки боеприпасов:
    // «Стрелы (10)» весят L, поэтому связка из 20 честно весит 2L.
    const ammoBundles = new Set(["arrows-20", "bolts-20"]);
    for (const item of shopData) {
      const t = item.bulkTenths;
      expect(t, item.slug).toBeGreaterThanOrEqual(0);
      const legal = ammoBundles.has(item.slug)
        ? t >= 1 && t <= 9
        : t <= 1 || t % 10 === 0;
      expect(legal, `${item.slug}: ${t}`).toBe(true);
      expect(t, item.slug).toBeLessThanOrEqual(60);
    }
  });

  it("оружие и броня не бывают невесомыми", () => {
    // Кроме тех, у кого в книге в графе груза стоит прочерк: сюрикэн, умбон и
    // шипы на щите весят так мало, что книга их не считает вовсе. Список
    // именной — чтобы новая «невесомая» броня не проскочила молча.
    const WEIGHTLESS = new Set(["shuriken", "shield-boss", "shield-spikes"]);
    for (const item of shopData) {
      if (item.category === "weapon" || item.category === "armor") {
        if (WEIGHTLESS.has(item.slug)) {
          expect(item.bulkTenths, item.slug).toBe(0);
          continue;
        }
        expect(item.bulkTenths, item.slug).toBeGreaterThan(0);
      }
    }
  });

  it("двуручное тяжёлое оружие тяжелее кинжала", () => {
    const bulk = (slug: string) =>
      shopData.find((i) => i.slug === slug)?.bulkTenths;
    // Контрольные точки из Core Rulebook.
    expect(bulk("dagger")).toBe(1);
    expect(bulk("longsword")).toBe(10);
    expect(bulk("greatsword")).toBe(20);
    expect(bulk("full-plate")).toBe(40);
    expect(bulk("tower-shield")).toBe(40);
    expect(bulk("healing-potion-minor")).toBe(1);
  });

  it("уровень предмета — целое число и не выше двадцатого", () => {
    for (const item of shopData) {
      expect(Number.isInteger(item.level), item.slug).toBe(true);
      expect(item.level, item.slug).toBeGreaterThanOrEqual(0);
      expect(item.level, item.slug).toBeLessThanOrEqual(20);
    }
  });

  it("у магических предметов и зелий уровень проставлен", () => {
    // Обычное снаряжение нулевого уровня, а вот магия и расходники без уровня
    // не бывают: именно по нему подбирают предмет под персонажа.
    for (const item of shopData) {
      if (item.category === "magic-item" || item.category === "potion") {
        expect(item.level, item.slug).toBeGreaterThan(0);
      }
    }
  });

  it("уровень в поле совпадает с уровнем в описании", () => {
    // Описание пишется руками, поле — источник для фильтра. Разойтись они не
    // должны, иначе фильтр покажет не то, что написано в карточке.
    for (const item of shopData) {
      const inText = item.description.match(/предмет (\d+) уровня/);
      if (!inText) continue;
      expect(item.level, `${item.slug}: в описании ${inText[1]}`).toBe(
        Number(inText[1]),
      );
    }
  });

  it("цена записана монетами, а не прочерком", () => {
    for (const item of shopData) {
      expect(item.price, item.slug).toMatch(/\d+\s*(зм|см|мм)/);
    }
  });

  it("в магазине не осталось предметов первой редакции", () => {
    // Эти вещи существуют только в первой редакции: если такое имя вернулось,
    // значит в набор снова попали чужие данные.
    const foreign = [
      "бычьей силы",
      "кошачьей грации",
      "щита веры",
      "магической брони",
      "дубовой коры",
      "природной брони",
      "Диадема интеллекта",
      "Жемчужина силы",
      "Ионный камень",
      "Мануал големов",
      "Рог Вальхаллы",
      "Мантия архимага",
    ];
    for (const name of foreign) {
      const found = shopData.find((i) => i.name.includes(name));
      expect(found?.name, name).toBeUndefined();
    }
  });

  it("зелья и магические предметы сверены по источнику", () => {
    const checked = shopData.filter(
      (i) =>
        i.category === "potion" ||
        i.category === "magic-item" ||
        i.category === "artifact",
    );
    // Пометка о сверке живёт в поле source, а не в описании: описание читает
    // игрок, и служебной строке «Проверено по Archives of Nethys.» там не место.
    //
    // Значений ровно два, и второе называет редакцию: градации алхимии заведены
    // по Player Core 2, потому что таблиц градаций для легаси-книги в
    // справочнике нет. Список закрытый — новая пометка должна ронять набор, а
    // не тихо появляться.
    const ALLOWED = ["Archives of Nethys", "Archives of Nethys (Player Core 2)"];
    for (const item of checked) {
      expect(ALLOWED, item.slug).toContain(item.source);
      expect(item.description, item.slug).not.toContain("Archives of Nethys");
    }
  });
});

describe("справочник мира", () => {
  it("пять категорий, как обещано в описании раздела", () => {
    const ids = worldData.map((c) => c.id);
    expect(ids).toEqual([
      "races",
      "classes",
      "bestiary",
      "deities",
      "locations",
    ]);
  });

  it("у каждой категории есть подпись", () => {
    for (const category of worldData) {
      expect(
        categoryTitles[category.id as WorldCategory],
        category.id,
      ).toBeTruthy();
    }
  });

  it("в каждой категории не меньше одиннадцати записей", () => {
    for (const category of worldData) {
      expect(category.entries.length, category.id).toBeGreaterThanOrEqual(11);
    }
  });

  it("идентификаторы записей уникальны внутри категории", () => {
    for (const category of worldData) {
      const slugs = category.entries.map((e) => e.slug);
      expect(new Set(slugs).size, category.id).toBe(slugs.length);
    }
  });

  it("у записи заполнены имя, оба описания и картинка", () => {
    for (const category of worldData) {
      for (const entry of category.entries) {
        expect(entry.name.trim().length, entry.slug).toBeGreaterThan(0);
        expect(
          entry.shortDescription.trim().length,
          entry.slug,
        ).toBeGreaterThan(10);
        expect(entry.description.trim().length, entry.slug).toBeGreaterThan(50);
        expect(entry.image.startsWith("data:image/"), entry.slug).toBe(true);
      }
    }
  });

  it("перекрёстные ссылки ведут на существующие записи", () => {
    const known = new Set(
      worldData.flatMap((c) => c.entries.map((e) => `${c.id}:${e.slug}`)),
    );
    for (const category of worldData) {
      for (const entry of category.entries) {
        for (const link of entry.relatedEntries ?? []) {
          expect(known, `${entry.slug} → ${link.slug}`).toContain(
            `${link.category}:${link.slug}`,
          );
        }
      }
    }
  });
});

describe("боги и домены", () => {
  it("домены на месте и не повторяются", () => {
    expect(DOMAINS.length).toBeGreaterThanOrEqual(30);
    const keys = DOMAINS.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    const names = DOMAINS.map((d) => d.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("у домена есть оба фокусных заклинания и название из правил", () => {
    for (const domain of DOMAINS) {
      expect(domain.spell.trim().length, domain.key).toBeGreaterThan(0);
      expect(domain.advanced.trim().length, domain.key).toBeGreaterThan(0);
      expect(domain.english.trim().length, domain.key).toBeGreaterThan(0);
      // Английское название в скобках нужно, чтобы находить заклинание в книге.
      expect(domain.spell, domain.key).toMatch(/\(.+\)/);
      expect(domain.advanced, domain.key).toMatch(/\(.+\)/);
    }
  });

  it("домен находится по ключу", () => {
    expect(findDomain("healing")?.name).toBe("Исцеление");
    expect(findDomain("нет-такого")).toBeUndefined();
  });

  it("архетипы божеств уникальны и заполнены", () => {
    const slugs = DEITY_ARCHETYPES.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(DEITY_ARCHETYPES.length).toBeGreaterThanOrEqual(12);
    for (const deity of DEITY_ARCHETYPES) {
      expect(deity.portfolio.trim().length, deity.slug).toBeGreaterThan(0);
      expect(deity.favoredWeapon.trim().length, deity.slug).toBeGreaterThan(0);
      expect(deity.skill.trim().length, deity.slug).toBeGreaterThan(0);
      expect(DIVINE_FONT_LABEL[deity.font], deity.slug).toBeTruthy();
    }
  });

  /*
   * Дескриптор — не украшение: по нему проверяется требование «доброе или
   * злое божество». Если бы все архетипы вышли нейтральными, черта стала бы
   * недоступной никому, и это было бы незаметно.
   */
  it("у каждого архетипа есть дескриптор, и добрые и злые среди них есть", () => {
    for (const deity of DEITY_ARCHETYPES) {
      expect(["good", "evil", "neutral"], deity.slug).toContain(deity.sanctity);
    }
    expect(DEITY_ARCHETYPES.some((d) => d.sanctity === "good")).toBe(true);
    expect(DEITY_ARCHETYPES.some((d) => d.sanctity === "evil")).toBe(true);
    // «Улучшенная власть над нежитью» требует повреждающего источника —
    // значит, такое божество тоже должно быть.
    expect(
      DEITY_ARCHETYPES.some((d) => d.font === "harm" || d.font === "both"),
    ).toBe(true);
  });

  it("архетип находится по тому, что написано в поле «Божество»", () => {
    const tyrant = findDeityByName("Тиран");
    expect(tyrant?.slug).toBe("tyrant");
    expect(findDeityByName("  тиран  ")?.slug).toBe("tyrant");
    expect(findDeityByName("tyrant")?.slug).toBe("tyrant");
    // Имя своего мира приложению ни о чём не говорит — и врать оно не станет.
    expect(findDeityByName("Аврелий Светоносный")).toBeUndefined();
    expect(findDeityByName("")).toBeUndefined();
  });

  it("домены архетипов существуют", () => {
    for (const deity of DEITY_ARCHETYPES) {
      expect(deity.domains.length, deity.slug).toBeGreaterThanOrEqual(3);
      expect(domainsOf(deity).length, deity.slug).toBe(deity.domains.length);
    }
  });

  it("раздел «Боги» в справочнике собран из тех же архетипов", () => {
    const category = worldData.find((c) => c.id === "deities")!;
    expect(category.entries.map((e) => e.slug).sort()).toEqual(
      DEITY_ARCHETYPES.map((d) => d.slug).sort(),
    );
  });

  it("боги описаны как архетипы, без чужого сеттинга", () => {
    const category = worldData.find((c) => c.id === "deities")!;
    for (const entry of category.entries) {
      expect(entry.description, entry.slug).toContain("Домены:");
      expect(entry.description, entry.slug).toContain("архетип");
    }
  });
});

describe("поля заклинаний", () => {
  it("спасбросок записан одним из четырёх видов", () => {
    // «Реакция» на сайте-источнике — это наш «Рефлекс»; в наборе должно быть
    // только четыре формы, иначе фильтры и подсказки разъезжаются.
    // «Безумные обезьяны» — единственное исключение: книга даёт им выбор
    // между Стойкостью и Рефлексом в зависимости от выбранной проказы.
    const allowed =
      /^(Стойкость|Рефлекс|Воля|бросок атаки заклинанием|Стойкость или Рефлекс)( \(.*\))?$/;
    const bad = SPELLS.filter((sp) => sp.save && !allowed.test(sp.save)).map(
      (sp) => `${sp.id}: ${sp.save}`,
    );
    expect(bad).toEqual([]);
  });

  it("у боевых заклинаний есть дистанция или область", () => {
    // Заклинание, которое во что-то бьёт, обязано говорить, куда достаёт.
    const bad = SPELLS.filter(
      (sp) => sp.kind === "spell" && sp.save && !sp.range && !sp.area,
    ).map((sp) => sp.id);
    expect(bad).toEqual([]);
  });

  it("длительность и дистанция записаны по-русски", () => {
    const latin = /[A-Za-z]/;
    const bad = SPELLS.filter(
      (sp) =>
        (sp.range && latin.test(sp.range)) ||
        (sp.duration && latin.test(sp.duration)),
    ).map((sp) => sp.id);
    expect(bad).toEqual([]);
  });
});
