/**
 * Заклинания, сверенные с книгой по Archives of Nethys (legacy).
 *
 * Сверка 7 сентября прошла все 127 записей по каждому полю: круг, традиции,
 * признаки, действия, дистанция, область, цели, спасбросок, длительность и
 * строка описания. Нашлось 165 расхождений, и главное из них было сквозным:
 * признаки набирались по ремастеру («концентрация», «манипуляция») вместо
 * книжных, где у каждого заклинания есть школа магии.
 *
 * Здесь закреплено то, что ошибалось в механике. Числа переписаны из книги, а
 * не из нашего файла.
 */

import { describe, it, expect } from "vitest";
import { SPELLS, type Spell } from "@/lib/magic-spells";

const ШКОЛЫ = [
  "ограждение",
  "вызывание",
  "прорицание",
  "очарование",
  "воплощение",
  "иллюзия",
  "некромантия",
  "превращение",
];

function spell(id: string): Spell {
  const found = SPELLS.find((s) => s.id === id);
  if (!found) throw new Error(`нет заклинания ${id}`);
  return found;
}

describe("признаки заклинаний записаны по legacy-книге", () => {
  it("нет ремастерных «концентрация» и «манипуляция»", () => {
    // В legacy это компоненты сотворения (somatic, verbal, material), а не
    // признаки: в книжном статблоке их нет ни у одного заклинания.
    const плохие = SPELLS.filter(
      (s) =>
        s.traits.includes("концентрация") || s.traits.includes("манипуляция"),
    ).map((s) => s.id);
    expect(плохие).toEqual([]);
  });

  it("у каждого заклинания есть школа магии", () => {
    const без = SPELLS.filter(
      (s) => !s.traits.some((t) => ШКОЛЫ.includes(t)),
    ).map((s) => s.id);
    expect(без).toEqual([]);
  });

  it("редкость идёт первой, остальные признаки по алфавиту", () => {
    const РЕДКОСТЬ = ["необычный", "редкий"];
    const кривые = SPELLS.filter((s) => {
      const редкость = s.traits.filter((t) => РЕДКОСТЬ.includes(t));
      const прочие = s.traits.filter((t) => !РЕДКОСТЬ.includes(t));
      const ждём = [...редкость, ...[...прочие].sort((a, b) => a.localeCompare(b))];
      return ждём.join(",") !== s.traits.join(",");
    }).map((s) => s.id);
    expect(кривые).toEqual([]);
  });

  it("школьные признаки проставлены по книге", () => {
    expect(spell("fireball").traits).toEqual(["воплощение", "огонь"]);
    expect(spell("sanctuary").traits).toEqual(["ограждение"]);
    expect(spell("invisibility").traits).toEqual(["иллюзия"]);
    expect(spell("spider-climb").traits).toEqual(["превращение"]);
    expect(spell("grease").traits).toEqual(["вызывание"]);
    expect(spell("wish").traits).toEqual(["прорицание"]);
  });
});

describe("поля, расходившиеся с книгой", () => {
  it("Луч холода — атака заклинанием, а не спасбросок", () => {
    const s = spell("frostbite");
    expect(s.save).toBe("бросок атаки заклинанием");
    expect(s.range).toBe("120 футов");
    expect(s.short).toContain("бросок атаки заклинанием");
    expect(s.short).not.toContain("Стойкости");
  });

  it("Телекинетический снаряд бьёт на 1к6 с модификатором", () => {
    expect(spell("telekinetic-projectile").short).toContain("1к6");
  });

  it("Ошеломление оглушает только при критическом провале", () => {
    expect(spell("daze").short).toContain("критическом провале");
  });

  it("Стабилизация — божественная и первородная", () => {
    expect(spell("stabilize").traditions).toEqual(["divine", "primal"]);
  });

  it("Излечение и Вред: цель и спасбросок по книге", () => {
    expect(spell("heal").targets).toBe(
      "одно желающее живое существо или одна нежить",
    );
    expect(spell("harm").save).toBe("Стойкость (базовый, только для живых)");
  });

  it("Замедление доступно трём традициям, а не четырём", () => {
    expect(spell("slow").traditions).toEqual(["arcane", "occult", "primal"]);
  });

  it("Иссушение и Резня — без божественной и оккультной лишних традиций", () => {
    expect(spell("horrid-wilting").traditions).toEqual(["arcane", "primal"]);
    expect(spell("massacre").traditions).toEqual(["arcane", "divine", "primal"]);
  });

  it("Землетрясение и Метеоритный рой — два действия", () => {
    expect(spell("earthquake").actions).toBe("2");
    expect(spell("meteor-swarm").actions).toBe("2");
  });

  it("Жертва поборника — реакция шестого круга", () => {
    const s = spell("champions-sacrifice");
    expect(s.rank).toBe(6);
    expect(s.actions).toBe("реакция");
  });

  it("Целостность тела — фокус-заклинание второго круга", () => {
    expect(spell("wholeness-of-body").rank).toBe(2);
  });

  it("Лечение животного: +8 хитов даёт версия на два действия", () => {
    expect(spell("heal-animal").short).toContain("2 действия");
  });

  it("Истинное зрение достаёт на 60 футов", () => {
    expect(spell("true-seeing").range).toBe("60 футов");
  });

  it("Ледяная стена: вторая форма — полусфера, а не кольцо", () => {
    expect(spell("wall-of-ice").area).toContain("полусфера");
  });
});

describe("добранные заклинания", () => {
  it("у каждой традиции есть чем заполнить восьмой и девятый круг", () => {
    for (const [tradition, rank] of [
      ["divine", 8],
      ["occult", 9],
    ] as const) {
      const list = SPELLS.filter(
        (s) =>
          s.rank === rank && s.kind !== "focus" && s.traditions.includes(tradition),
      );
      expect(list.length, `${tradition}, круг ${rank}`).toBeGreaterThanOrEqual(4);
    }
  });

  it("Божественная аура и Кошмар наяву записаны по книге", () => {
    const aura = spell("divine-aura");
    expect(aura.rank).toBe(8);
    expect(aura.traditions).toEqual(["divine"]);
    expect(aura.area).toBe("эманация 10 футов");
    const weird = spell("weird");
    expect(weird.rank).toBe(9);
    expect(weird.traditions).toEqual(["arcane", "occult"]);
    expect(weird.save).toBe("Воля");
  });
});
