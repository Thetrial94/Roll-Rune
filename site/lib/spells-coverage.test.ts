import { describe, it, expect } from "vitest";

import { SPELLS } from "./magic-spells";
import {
  focusSpells,
  getRichSpellById,
  getFocusSpellById,
  getFocusSpellsByClass,
} from "./spells-data";

const TRADITIONS = ["arcane", "divine", "occult", "primal"] as const;

describe("наполнение списка заклинаний", () => {
  it("в каждом круге с первого по десятый что-то есть", () => {
    for (let rank = 1; rank <= 10; rank++) {
      const list = SPELLS.filter((s) => s.rank === rank && s.kind === "spell");
      expect(list.length, `круг ${rank}`).toBeGreaterThan(0);
    }
  });

  it("у каждой традиции закрыты все круги", () => {
    // Заклинатель двадцатого уровня должен находить, что подготовить, на
    // любом доступном ему круге — включая девятый, который раньше был пуст.
    for (const tradition of TRADITIONS) {
      for (let rank = 1; rank <= 10; rank++) {
        const list = SPELLS.filter(
          (s) => s.rank === rank && s.traditions.includes(tradition),
        );
        expect(list.length, `${tradition}, круг ${rank}`).toBeGreaterThan(0);
      }
    }
  });

  it("на каждом круге у традиции есть из чего выбирать", () => {
    // «Что-то есть» мало: жрец с одним сакральным заклинанием четвёртого
    // круга выбора не делает, он просто берёт единственное. Четыре записи —
    // нижняя граница, при которой список читается как список.
    //
    // Десятый круг исключён намеренно: в книге его заклинаний всего по
    // одному на традицию, и добирать там нечего.
    for (const tradition of TRADITIONS) {
      for (let rank = 1; rank <= 9; rank++) {
        const list = SPELLS.filter(
          (s) =>
            s.rank === rank &&
            s.kind !== "focus" &&
            s.traditions.includes(tradition),
        );
        expect(list.length, `${tradition}, круг ${rank}`).toBeGreaterThanOrEqual(
          4,
        );
      }
    }
  });

  it("кантрипы есть у каждой традиции", () => {
    for (const tradition of TRADITIONS) {
      const list = SPELLS.filter(
        (s) => s.rank === 0 && s.traditions.includes(tradition),
      );
      expect(list.length, tradition).toBeGreaterThan(0);
    }
  });
});

describe("поля заклинания", () => {
  it("у каждого заклинания заполнено хотя бы одно книжное поле", () => {
    // Дистанция, область, цели, спасбросок и длительность вынесены из
    // свободного текста в структуру.
    //
    // Исключение — «Желание», «Чудо» и «Первозданное явление»: они повторяют
    // другое заклинание и берут его дистанцию, область и длительность, поэтому
    // своих у них в книге нет. Это единственный законный случай пустых полей.
    //
    // «Чтение пророчеств» — второй такой случай: заклинание творится на себя
    // и спрашивает о будущем, поэтому в книге у него нет ни дистанции, ни
    // цели, ни длительности. Дописывать их значило бы выдумать.
    const withoutOwnParameters = new Set([
      "wish",
      "miracle",
      "primal-phenomenon",
      "read-omens",
    ]);
    for (const spell of SPELLS) {
      if (withoutOwnParameters.has(spell.id)) continue;
      const filled = [
        spell.range,
        spell.area,
        spell.targets,
        spell.save,
        spell.duration,
      ].filter((v) => v && v.trim().length > 0);
      expect(filled.length, `${spell.id} (${spell.name})`).toBeGreaterThan(0);
    }
  });

  it("область записана одной из книжных форм", () => {
    // В PF2e областей всего несколько видов: взрыв, конус, линия, цилиндр,
    // эманация, стена — плюс отдельные заклинания вроде «Смазки», где область
    // задана клетками. Всё прочее означало бы, что в поле области лежит
    // дистанция.
    for (const spell of SPELLS) {
      if (!spell.area) continue;
      expect(spell.area, `${spell.id}: ${spell.area}`).toMatch(
        /взрыв|конус|линия|цилиндр|эманация|стена|клет/i,
      );
    }
  });

  it("спасбросок называется одним из настоящих", () => {
    for (const spell of SPELLS) {
      if (!spell.save) continue;
      expect(spell.save, `${spell.id}: ${spell.save}`).toMatch(
        /Стойкость|Рефлекс|Воля|бросок атаки|нет/i,
      );
    }
  });
});

/*
 * Два заклинания, которые долго стояли без полей: страница-источник не
 * открывалась, а домысливать числа нельзя. Взяты дословно с legacy-страниц
 * Archives of Nethys — и в обоих нашлось расхождение, поэтому проверка стоит
 * здесь, а не в голове.
 */
describe("выверенные по книге поля", () => {
  it("«Внезапный шквал»: 60 футов, взрыв 20, до начала следующего хода", () => {
    const spell = SPELLS.find((s) => s.id === "unseasonable-squall");
    expect(spell).toBeTruthy();
    // Было 120 футов — вдвое дальше книжного.
    expect(spell?.range).toBe("60 футов");
    expect(spell?.area).toBe("взрыв 20 футов");
    expect(spell?.save).toBe("Стойкость");
    expect(spell?.duration).toBe("до начала вашего следующего хода");
  });

  it("«Ангельский нимб»: признаки legacy, эманация 15 футов, минута", () => {
    const spell = SPELLS.find((s) => s.id === "angelic-halo");
    expect(spell).toBeTruthy();
    expect(spell?.area).toBe("эманация 15 футов");
    expect(spell?.duration).toBe("1 минута");
    // Дистанции и спасброска в книге нет — пустое поле здесь законно.
    expect(spell?.range).toBeUndefined();
    expect(spell?.save).toBeUndefined();
    // Признаки ремастера («лечение», «свет», «манипуляция») в legacy-игре
    // не к месту: в книге это ограждение и аура с дескриптором добра.
    expect(spell?.traits).toContain("ограждение");
    expect(spell?.traits).toContain("аура");
    expect(spell?.traits).toContain("добро");
    expect(spell?.traits).not.toContain("лечение");
  });
});

/*
 * Названия по книге, а не по ремастеру.
 *
 * Девять заклинаний стояли под новыми именами: «Обморожение» вместо «Луча
 * холода», «Силовой залп» вместо «Волшебной стрелы» и так далее. У восьми из
 * них числа совпадают в обеих редакциях, и разница была только в названии, — а
 * у «Луча холода» и «Света» разошлись и числа.
 *
 * Идентификаторы при переименовании не трогали: по ним заклинания лежат в
 * листах игроков.
 */
describe("названия по книге", () => {
  const byId = new Map(SPELLS.map((s) => [s.id, s]));

  const RENAMED: Array<[string, string, string]> = [
    ["frostbite", "Луч холода", "Обморожение"],
    ["ignition", "Порождение пламени", "Поджигание"],
    ["telekinetic-hand", "Рука мага", "Телекинетическая рука"],
    ["force-barrage", "Волшебная стрела", "Силовой залп"],
    ["calm", "Успокоение эмоций", "Успокоение"],
    ["mountain-resilience", "Каменная кожа", "Стойкость горы"],
    ["peaceful-rest", "Мягкое упокоение", "Мирный покой"],
    ["toxic-cloud", "Смертельное облако", "Ядовитое облако"],
    ["rewrite-memory", "Изменение памяти", "Переписать память"],
  ];

  it.each(RENAMED)("%s называется по книге, ремастерное имя рядом", (id, book, remaster) => {
    const spell = byId.get(id);
    expect(spell, id).toBeTruthy();
    expect(spell!.name).toBe(book);
    expect(spell!.remasterName, "имя из ремастера должно быть видно игроку").toContain(remaster);
  });

  it("«Луч холода» бьёт на 120 футов броском атаки, а не спасброском", () => {
    const spell = byId.get("frostbite");
    expect(spell?.range).toBe("120 футов");
    expect(spell?.save).toBe("бросок атаки заклинанием");
  });

  it("«Перелёт» не лежит вторым заклинанием рядом с «Путешествием с ветром»", () => {
    // Это одно заклинание под двумя именами; записи слиты, а старый выбор
    // игрока переезжает по legacyIds.
    expect(byId.get("migration")).toBeUndefined();
    const windWalk = byId.get("wind-walk");
    expect(windWalk?.legacyIds).toContain("migration");
    expect(getRichSpellById("migration")?.id).toBe("wind-walk");
  });

  it("«Свет» зажигает предмет касанием, а не висит шаром в 120 футах", () => {
    const spell = byId.get("light");
    expect(spell?.range).toBe("касание");
    expect(spell?.targets).toContain("предмет");
  });
});

describe("фокусные заклинания", () => {
  it("выдуманных заклинаний не осталось", () => {
    // Эти названия были в переходном списке и во второй редакции не
    // существуют. Возврат любого из них — ошибка.
    const invented = [
      "Школьная сила",
      "Магическая устойчивость",
      "Благословение домена",
      "Природное исцеление",
      "Магический щит",
      "Кровавая вспышка",
      "Несокрушимая доблесть",
      "Удар стража",
      "Успокаивающая песнь",
    ];
    const names = focusSpells.map((s) => s.name);
    for (const bad of invented) {
      expect(names, bad).not.toContain(bad);
    }
  });

  it("у каждого фокусного заклинания указан класс", () => {
    for (const spell of focusSpells) {
      expect(spell.classes.length, spell.id).toBeGreaterThan(0);
    }
  });

  it("у заклинающих классов есть свои фокусные заклинания", () => {
    for (const cls of [
      "бард",
      "жрец",
      "друид",
      "волшебник",
      "чародей",
      "чемпион",
      "следопыт",
      "монах",
    ]) {
      expect(getFocusSpellsByClass(cls).length, cls).toBeGreaterThan(0);
    }
  });

  it("старый выбор игрока не теряется", () => {
    // Все четырнадцать записей прежнего переходного списка обязаны
    // разрешаться в настоящее заклинание того же класса.
    const retired = [
      "focus-bard-1",
      "focus-bard-2",
      "focus-cleric-1",
      "focus-cleric-2",
      "focus-druid-1",
      "focus-druid-2",
      "focus-wizard-1",
      "focus-wizard-2",
      "focus-sorcerer-1",
      "focus-sorcerer-2",
      "focus-paladin-1",
      "focus-paladin-2",
      "focus-ranger-1",
      "focus-ranger-2",
    ];
    for (const id of retired) {
      const found = getFocusSpellById(id);
      expect(found, id).toBeDefined();
      expect(found?.name.length, id).toBeGreaterThan(0);
    }
  });

  it("Воскрешения нет среди заклинаний — в этой редакции это ритуал", () => {
    const names = SPELLS.map((s) => s.name.toLowerCase());
    expect(names).not.toContain("воскрешение");
    expect(names).not.toContain("оживление мёртвого");
  });
});
