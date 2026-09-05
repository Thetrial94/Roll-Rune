/**
 * Весь бестиарий, сверенный по Archives of Nethys.
 *
 * 5 сентября через поисковый узел AoN прошли все шестьдесят две записи. Первый
 * заход — двадцать пять из пополнений 1.71.0 и 1.72.0, набранных с pf2.ru: там
 * восемь оказались с чужими числами. Второй заход — остальные тридцать семь:
 * там числа сошлись, но у четверых стояли ремастерные броски и статы вместо
 * книжных (гарпия целиком, камни у трёх великанов).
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

  /* --- Второй заход: записи, стоявшие в наборе раньше --- */
  { id: "goblin-warrior", level: -1, ac: 16, hp: 6, perception: 2, fortitude: 5, reflex: 7, will: 3, speed: 25 },
  { id: "phantasmal-minion", level: -1, ac: 13, hp: 4, perception: 0, fortitude: 0, reflex: 4, will: 0, speed: 30 },
  { id: "goblin-commando", level: 1, ac: 17, hp: 18, perception: 5, fortitude: 7, reflex: 8, will: 5, speed: 25 },
  { id: "boggard-scout", level: 1, ac: 16, hp: 24, perception: 7, fortitude: 9, reflex: 5, will: 7, speed: 20 },
  { id: "sewer-ooze", level: 1, ac: 8, hp: 40, perception: 3, fortitude: 9, reflex: 1, will: 3, speed: 10 },
  { id: "python", level: 1, ac: 15, hp: 20, perception: 6, fortitude: 8, reflex: 10, will: 4, speed: 20 },
  { id: "reefclaw", level: 1, ac: 20, hp: 17, perception: 8, fortitude: 7, reflex: 9, will: 4, speed: 5 },
  { id: "bugbear-prowler", level: 2, ac: 17, hp: 34, perception: 7, fortitude: 9, reflex: 8, will: 5, speed: 25 },
  { id: "boggard-warrior", level: 2, ac: 17, hp: 38, perception: 8, fortitude: 10, reflex: 5, will: 8, speed: 20 },
  { id: "hryngar-taskmaster", level: 2, ac: 18, hp: 30, perception: 8, fortitude: 8, reflex: 4, will: 8, speed: 20 },
  { id: "wererat", level: 2, ac: 19, hp: 45, perception: 8, fortitude: 6, reflex: 10, will: 8, speed: 25 },
  { id: "bugbear-tormentor", level: 3, ac: 20, hp: 44, perception: 8, fortitude: 9, reflex: 10, will: 6, speed: 25 },
  { id: "boggard-swampseer", level: 3, ac: 18, hp: 40, perception: 11, fortitude: 9, reflex: 7, will: 11, speed: 20 },
  { id: "kholo-bonekeeper", level: 3, ac: 19, hp: 45, perception: 8, fortitude: 8, reflex: 6, will: 10, speed: 25 },
  { id: "goblin-rabble", level: 4, ac: 20, hp: 60, perception: 11, fortitude: 11, reflex: 14, will: 8, speed: 30 },
  { id: "goblin-get-gang", level: 5, ac: 21, hp: 90, perception: 12, fortitude: 13, reflex: 14, will: 9, speed: 25 },
  // Гарпия: стояла ремастерная — КД 21, хиты 75 и челюсти вместо дубины.
  { id: "harpy", level: 5, ac: 22, hp: 68, perception: 12, fortitude: 9, reflex: 15, will: 12, speed: 20 },
  { id: "basilisk", level: 5, ac: 22, hp: 75, perception: 11, fortitude: 14, reflex: 8, will: 11, speed: 20 },
  { id: "giant-frilled-lizard", level: 5, ac: 22, hp: 75, perception: 11, fortitude: 13, reflex: 12, will: 9, speed: 30 },
  { id: "big-boss-goblin", level: 6, ac: 22, hp: 100, perception: 16, fortitude: 17, reflex: 11, will: 14, speed: 25 },
  { id: "hill-giant", level: 7, ac: 24, hp: 140, perception: 13, fortitude: 17, reflex: 12, will: 13, speed: 35 },
  { id: "stegosaurus", level: 7, ac: 23, hp: 125, perception: 15, fortitude: 17, reflex: 13, will: 13, speed: 25 },
  { id: "stone-giant", level: 8, ac: 27, hp: 150, perception: 16, fortitude: 18, reflex: 14, will: 14, speed: 35 },
  { id: "boggard-cultist", level: 8, ac: 27, hp: 135, perception: 16, fortitude: 14, reflex: 17, will: 18, speed: 20 },
  { id: "chimera", level: 8, ac: 27, hp: 135, perception: 16, fortitude: 18, reflex: 16, will: 14, speed: 25 },
  { id: "bida", level: 8, ac: 27, hp: 135, perception: 15, fortitude: 18, reflex: 15, will: 18, speed: 40 },
  { id: "frost-giant", level: 9, ac: 29, hp: 150, perception: 17, fortitude: 23, reflex: 16, will: 16, speed: 30 },
  { id: "greater-hell-hound", level: 9, ac: 28, hp: 150, perception: 19, fortitude: 21, reflex: 19, will: 16, speed: 40 },
  { id: "eshmok", level: 9, ac: 27, hp: 200, perception: 18, fortitude: 16, reflex: 19, will: 18, speed: 25 },
  { id: "fire-giant", level: 10, ac: 31, hp: 175, perception: 18, fortitude: 23, reflex: 16, will: 18, speed: 25 },
  { id: "boggard-dreadknot", level: 10, ac: 29, hp: 180, perception: 19, fortitude: 21, reflex: 19, will: 16, speed: 25 },
  { id: "adult-rime-dragon", level: 10, ac: 29, hp: 175, perception: 20, fortitude: 22, reflex: 16, will: 19, speed: 40 },
  { id: "cloud-giant", level: 11, ac: 30, hp: 220, perception: 22, fortitude: 25, reflex: 18, will: 21, speed: 30 },
  { id: "elemental-tsunami", level: 11, ac: 31, hp: 195, perception: 22, fortitude: 21, reflex: 22, will: 19, speed: 35 },
  // Два разных статблока: у нас числа из Pathfinder #148, а не из Draconic
  // Codex (там КД 33 и Стойкость +25).
  { id: "adult-magma-dragon", level: 13, ac: 34, hp: 270, perception: 23, fortitude: 26, reflex: 21, will: 23, speed: 40 },
  { id: "ancient-mocking-dragon", level: 17, ac: 39, hp: 325, perception: 32, fortitude: 27, reflex: 32, will: 29, speed: 40 },
  { id: "baomal", level: 20, ac: 48, hp: 315, perception: 34, fortitude: 36, reflex: 30, will: 34, speed: 50 },
];

const byId = new Map(BESTIARY_CREATURES.map((c) => [c.id, c]));

describe("сверка бестиария с книгой", () => {
  it.each(VERIFIED)("$id — числа как в статблоке", (want) => {
    const creature = byId.get(want.id);
    if (!creature) throw new Error(`нет записи ${want.id}`);
    expect(creature.level, "уровень").toBe(want.level);
    expect(creature.ac, "КД").toBe(want.ac);
    expect(creature.hp, "хиты").toBe(want.hp);
    expect(creature.perception, "Восприятие").toBe(want.perception);
    expect(creature.saves?.fortitude, "Стойкость").toBe(want.fortitude);
    expect(creature.saves?.reflex, "Реакция").toBe(want.reflex);
    expect(creature.saves?.will, "Воля").toBe(want.will);
    expect(creature.speed, "скорость").toBe(want.speed);
  });

  it("сверены все записи бестиария, а не выборка", () => {
    const checked = new Set(VERIFIED.map((v) => v.id));
    const missing = BESTIARY_CREATURES.filter((c) => !checked.has(c.id)).map((c) => c.id);
    expect(missing, "запись не прошла сверку по книге").toEqual([]);
  });

  it("у всех записей источник — книга со страницей", () => {
    for (const creature of BESTIARY_CREATURES) {
      expect(creature.source, creature.id).toMatch(/^AoN, .+ pg\. \d+$/);
    }
  });
});

/*
 * Удары, которые правились отдельно: у них расходились не числа статблока, а
 * сам список. Их стоит держать под проверкой поимённо — именно так ошибка и
 * пряталась: статблок сходился, а бил монстр не тем.
 */
describe("удары, которые расходились", () => {
  const strikes = (id: string) => byId.get(id)?.strikes ?? [];
  const strike = (id: string, name: string) =>
    strikes(id).find((s) => s.name === name);

  it("живая броня бьёт глефой на +11", () => {
    expect(strike("animated-armor", "Глефа")?.bonus).toBe(11);
  });

  it("у умертвия один удар — коготь 1к6+4, а не кинжал 1к4+6", () => {
    const list = strikes("wight");
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe("Коготь");
    expect(list[0].damage).toContain("1к6+4");
    expect(list.some((s) => s.name === "Кинжал")).toBe(false);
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

  it("гарпия бьёт дубиной и когтем, а не челюстями", () => {
    const harpy = byId.get("harpy");
    expect(harpy?.strikes?.map((x) => x.name)).toEqual([
      "Дубина",
      "Коготь",
      "Дубина (метнуть)",
    ]);
    expect(strike("harpy", "Дубина")?.bonus).toBe(12);
  });

  it("у гарпии пленительная песня, а не смрад и чума из ремастера", () => {
    const names = (byId.get("harpy")?.abilities ?? []).map((a) => a.name).join(" ");
    expect(names).toContain("Пленительная песня");
    expect(names).not.toContain("Смрад");
    expect(names).not.toContain("чума");
  });

  /*
   * Великаны швыряют камни. Ремастер заменил камень ледяного великана
   * сосулькой, огненного — струёй пламени, а облачному бросок вовсе не оставил;
   * у нас книга, значит камень есть у всех троих.
   */
  it("у трёх великанов есть бросок камня", () => {
    expect(strike("frost-giant", "Камень")?.damage).toContain("2к10+9");
    expect(strike("fire-giant", "Камень")?.damage).toContain("2к8+13");
    expect(strike("cloud-giant", "Камень")?.damage).toContain("2к10+13");
    for (const id of ["frost-giant", "fire-giant", "cloud-giant"]) {
      const names = strikes(id).map((x) => x.name).join(" ");
      expect(names, id).not.toContain("Сосулька");
      expect(names, id).not.toContain("Пламя");
    }
  });

  it("у гуля способности из его же статблока, а не чужие", () => {
    const names = byId.get("ghoul-stalker")?.abilities?.map((a) => a.name) ?? [];
    expect(names.join(" ")).toContain("Гульская лихорадка");
    // «Смрад» и «Шёпот гулей» принадлежат другим существам.
    expect(names.join(" ")).not.toContain("Смрад");
    expect(names.join(" ")).not.toContain("Шёпот");
  });
});
