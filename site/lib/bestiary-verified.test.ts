/**
 * Двадцать пять записей бестиария, сверенных по Archives of Nethys.
 *
 * Пополнения 1.71.0 и 1.72.0 набирались с pf2.ru, и часть чисел туда попала
 * чужая. 5 сентября все двадцать пять прошли сверку по legacy-статблокам
 * (Bestiary, Bestiary 2, Howl of the Wild) — восемь записей пришлось править.
 *
 * Таблица ниже переписана из источника, а не из нашего файла: в этом и смысл.
 * Если кто-нибудь снова возьмёт число из ремастера, проверка это покажет.
 */

import { describe, expect, it } from "vitest";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";

interface Checked {
  id: string;
  level: number;
  ac: number;
  hp: number;
  perception: number;
  fortitude: number;
  reflex: number;
  will: number;
  speed: number;
}

/** Числа из legacy-статблоков AoN. Скорость — наземная, у летающих — полёт. */
const VERIFIED: Checked[] = [
  { id: "skeleton-guard", level: -1, ac: 16, hp: 4, perception: 2, fortitude: 2, reflex: 8, will: 2, speed: 25 },
  { id: "zombie-shambler", level: -1, ac: 12, hp: 20, perception: 0, fortitude: 6, reflex: 0, will: 2, speed: 25 },
  { id: "kobold-warrior", level: -1, ac: 16, hp: 8, perception: 3, fortitude: 4, reflex: 7, will: 3, speed: 25 },
  { id: "orc-brute", level: 0, ac: 15, hp: 15, perception: 5, fortitude: 6, reflex: 4, will: 2, speed: 25 },
  { id: "wolf", level: 1, ac: 15, hp: 24, perception: 7, fortitude: 6, reflex: 9, will: 5, speed: 35 },
  { id: "hunting-spider", level: 1, ac: 17, hp: 16, perception: 7, fortitude: 6, reflex: 9, will: 5, speed: 25 },
  // Гуль: было КД 17, хиты 16 и скорость 25 — всё трое мимо книги.
  { id: "ghoul-stalker", level: 1, ac: 16, hp: 20, perception: 7, fortitude: 4, reflex: 9, will: 5, speed: 30 },
  { id: "animated-armor", level: 2, ac: 17, hp: 20, perception: 6, fortitude: 10, reflex: 3, will: 4, speed: 20 },
  // Скелет-воитель: Стойкость стояла +5 — это ремастер, в книге +7.
  { id: "skeletal-champion", level: 2, ac: 19, hp: 25, perception: 8, fortitude: 7, reflex: 10, will: 6, speed: 25 },
  // Умертвие: хитов было 40 вместо пятидесяти.
  { id: "wight", level: 3, ac: 18, hp: 50, perception: 10, fortitude: 11, reflex: 6, will: 10, speed: 25 },
  { id: "ogre-warrior", level: 3, ac: 17, hp: 50, perception: 5, fortitude: 11, reflex: 6, will: 5, speed: 25 },
  // Дриада: КД было 17 вместо девятнадцати.
  { id: "dryad", level: 3, ac: 19, hp: 55, perception: 10, fortitude: 6, reflex: 11, will: 10, speed: 25 },
  { id: "owlbear", level: 4, ac: 21, hp: 70, perception: 13, fortitude: 13, reflex: 7, will: 11, speed: 25 },
  { id: "minotaur", level: 4, ac: 20, hp: 70, perception: 12, fortitude: 13, reflex: 8, will: 10, speed: 25 },
  { id: "manticore", level: 6, ac: 23, hp: 90, perception: 14, fortitude: 16, reflex: 12, will: 12, speed: 25 },
  { id: "wraith", level: 6, ac: 24, hp: 80, perception: 14, fortitude: 8, reflex: 14, will: 14, speed: 40 },
  { id: "lich", level: 12, ac: 31, hp: 190, perception: 20, fortitude: 17, reflex: 21, will: 23, speed: 25 },
  { id: "sea-serpent", level: 12, ac: 35, hp: 210, perception: 22, fortitude: 25, reflex: 21, will: 21, speed: 20 },
  { id: "ankou", level: 14, ac: 36, hp: 280, perception: 25, fortitude: 23, reflex: 28, will: 24, speed: 75 },
  { id: "veiled-master", level: 14, ac: 34, hp: 270, perception: 25, fortitude: 26, reflex: 22, will: 24, speed: 10 },
  { id: "phoenix", level: 15, ac: 36, hp: 300, perception: 27, fortitude: 27, reflex: 31, will: 28, speed: 25 },
  { id: "titanosaur", level: 16, ac: 38, hp: 370, perception: 27, fortitude: 33, reflex: 28, will: 29, speed: 30 },
  { id: "kraken", level: 18, ac: 42, hp: 360, perception: 34, fortitude: 35, reflex: 28, will: 32, speed: 10 },
  { id: "simurgh", level: 18, ac: 41, hp: 350, perception: 32, fortitude: 30, reflex: 29, will: 32, speed: 40 },
  { id: "ancient-red-dragon", level: 19, ac: 45, hp: 425, perception: 35, fortitude: 35, reflex: 32, will: 35, speed: 60 },
];

const byId = new Map(BESTIARY_CREATURES.map((c) => [c.id, c]));

describe("сверка бестиария с книгой", () => {
  it.each(VERIFIED)("$id — числа как в статблоке", (want) => {
    const creature = byId.get(want.id);
    expect(creature, `нет записи ${want.id}`).toBeTruthy();
    expect(creature!.level, "уровень").toBe(want.level);
    expect(creature!.ac, "КД").toBe(want.ac);
    expect(creature!.hp, "хиты").toBe(want.hp);
    expect(creature!.perception, "Восприятие").toBe(want.perception);
    expect(creature!.saves.fortitude, "Стойкость").toBe(want.fortitude);
    expect(creature!.saves.reflex, "Реакция").toBe(want.reflex);
    expect(creature!.saves.will, "Воля").toBe(want.will);
    expect(creature!.speed, "скорость").toBe(want.speed);
  });

  it("у всех сверенных записей источник — книга со страницей", () => {
    for (const { id } of VERIFIED) {
      expect(byId.get(id)?.source, id).toMatch(/^AoN, .+ pg\. \d+$/);
    }
  });
});

/*
 * Удары, которые правились отдельно: у них расходились не числа статблока, а
 * сам список. Их стоит держать под проверкой поимённо — именно так ошибка и
 * пряталась: статблок сходился, а бил монстр не тем.
 */
describe("удары, которые расходились", () => {
  const strike = (id: string, name: string) =>
    byId.get(id)?.strikes.find((s) => s.name === name);

  it("живая броня бьёт глефой на +11", () => {
    expect(strike("animated-armor", "Глефа")?.bonus).toBe(11);
  });

  it("у умертвия один удар — коготь 1к6+4, а не кинжал 1к4+6", () => {
    const wight = byId.get("wight");
    expect(wight?.strikes).toHaveLength(1);
    expect(wight?.strikes[0].name).toBe("Коготь");
    expect(wight?.strikes[0].damage).toContain("1к6+4");
    expect(wight?.strikes.some((s) => s.name === "Кинжал")).toBe(false);
  });

  it("касание злого духа — 2к8+5 с иссушением жизни", () => {
    expect(strike("wraith", "Касание духа")?.damage).toContain("2к8+5");
  });

  it("коготь скрытого владыки бьёт на +30", () => {
    expect(strike("veiled-master", "Когти")?.bonus).toBe(30);
  });

  it("у симурга есть удар хвостом", () => {
    expect(strike("simurgh", "Хвост")?.damage).toContain("4к8+10");
  });

  it("гуль бьёт челюстями 1к6+1 и когтем 1к4+1", () => {
    expect(strike("ghoul-stalker", "Челюсти")?.damage).toContain("1к6+1");
    expect(strike("ghoul-stalker", "Когти")?.damage).toContain("1к4+1");
  });

  it("у гуля способности из его же статблока, а не чужие", () => {
    const names = byId.get("ghoul-stalker")?.abilities?.map((a) => a.name) ?? [];
    expect(names.join(" ")).toContain("Гульская лихорадка");
    // «Смрад» и «Шёпот гулей» принадлежат другим существам.
    expect(names.join(" ")).not.toContain("Смрад");
    expect(names.join(" ")).not.toContain("Шёпот");
  });
});
