/**
 * Ритуалы, сверенные по Archives of Nethys.
 *
 * Тридцать четыре записи не проверялись ни разу с тех пор, как были написаны.
 * 5 сентября они прошли сверку целиком: круг, время проведения, основная
 * проверка с рангом владения, число помощников и их проверки. Числа сошлись
 * все — расхождение нашлось одно, и оно про редакцию, а не про цифры:
 * «Рунная ловушка» в книге вовсе не ритуал, а заклинание «Охранная руна».
 *
 * Таблица переписана из источника, а не из нашего файла: иначе она заверяла бы
 * ту же ошибку, которую призвана ловить.
 */

import { describe, expect, it } from "vitest";
import { RITUALS } from "@/lib/rituals";

interface Checked {
  en: string;
  rank: number;
  cast: string;
  primary: string[];
  rankName: string;
  helpers: number;
}

const VERIFIED: Checked[] = [
  { en: "Angelic Messenger", rank: 1, cast: "1 день", primary: ["Религия"], rankName: "экспертный", helpers: 0 },
  { en: "Animate Object", rank: 2, cast: "1 день", primary: ["Мистицизм"], rankName: "экспертный", helpers: 1 },
  { en: "Consecrate", rank: 2, cast: "3 дня", primary: ["Религия"], rankName: "обученный", helpers: 2 },
  { en: "Create Undead", rank: 2, cast: "1 день", primary: ["Мистицизм", "Оккультизм", "Религия"], rankName: "экспертный", helpers: 1 },
  { en: "Heartbond", rank: 2, cast: "1 час", primary: ["Природа", "Религия"], rankName: "экспертный", helpers: 2 },
  { en: "Inveigle", rank: 2, cast: "1 день", primary: ["Мистицизм", "Оккультизм", "Религия"], rankName: "экспертный", helpers: 0 },
  { en: "Geas", rank: 3, cast: "1 день", primary: ["Мистицизм", "Оккультизм", "Религия"], rankName: "экспертный", helpers: 1 },
  { en: "Reincarnate", rank: 3, cast: "4 часа", primary: ["Природа"], rankName: "экспертный", helpers: 2 },
  { en: "Rune Trap", rank: 3, cast: "1 час", primary: ["Мистицизм", "Природа", "Оккультизм", "Религия"], rankName: "экспертный", helpers: 1 },
  { en: "Unseen Custodians", rank: 3, cast: "1 день", primary: ["Мистицизм", "Оккультизм"], rankName: "экспертный", helpers: 2 },
  { en: "Atone", rank: 4, cast: "1 день", primary: ["Природа", "Религия"], rankName: "экспертный", helpers: 1 },
  { en: "Blight", rank: 4, cast: "1 день", primary: ["Природа"], rankName: "экспертный", helpers: 1 },
  { en: "Plant Growth", rank: 4, cast: "1 день", primary: ["Природа"], rankName: "экспертный", helpers: 1 },
  { en: "Reinforced Rations", rank: 4, cast: "4 часа", primary: ["Знание (кулинария)", "Ремесло"], rankName: "экспертный", helpers: 0 },
  { en: "Rest Eternal", rank: 4, cast: "1 день", primary: ["Религия"], rankName: "экспертный", helpers: 2 },
  { en: "Astral Projection", rank: 5, cast: "1 час", primary: ["Мистицизм", "Оккультизм"], rankName: "мастерский", helpers: 2 },
  { en: "Call Spirit", rank: 5, cast: "1 час", primary: ["Оккультизм", "Религия"], rankName: "экспертный", helpers: 1 },
  { en: "Mind Swap", rank: 5, cast: "1 день", primary: ["Оккультизм"], rankName: "экспертный", helpers: 1 },
  { en: "Planar Ally", rank: 5, cast: "1 день", primary: ["Религия"], rankName: "экспертный", helpers: 2 },
  { en: "Resurrect", rank: 5, cast: "1 день", primary: ["Религия"], rankName: "экспертный", helpers: 2 },
  { en: "Awaken Animal", rank: 6, cast: "1 день", primary: ["Природа"], rankName: "мастерский", helpers: 3 },
  { en: "Commune", rank: 6, cast: "1 день", primary: ["Оккультизм", "Религия"], rankName: "мастерский", helpers: 1 },
  { en: "Commune with Nature", rank: 6, cast: "1 день", primary: ["Природа"], rankName: "мастерский", helpers: 1 },
  { en: "Planar Binding", rank: 6, cast: "1 день", primary: ["Мистицизм", "Оккультизм"], rankName: "мастерский", helpers: 4 },
  { en: "Primal Call", rank: 6, cast: "1 день", primary: ["Природа"], rankName: "мастерский", helpers: 4 },
  { en: "Ward Domain", rank: 6, cast: "1 день", primary: ["Мистицизм", "Природа", "Оккультизм"], rankName: "мастерский", helpers: 3 },
  { en: "Legend Lore", rank: 7, cast: "1 день", primary: ["Оккультизм"], rankName: "мастерский", helpers: 2 },
  { en: "Planar Displacement", rank: 7, cast: "1 день", primary: ["Мистицизм", "Природа", "Оккультизм", "Религия"], rankName: "мастерский", helpers: 2 },
  { en: "Teleportation Circle", rank: 7, cast: "1 день", primary: ["Мистицизм", "Оккультизм"], rankName: "мастерский", helpers: 2 },
  { en: "Control Weather", rank: 8, cast: "1 день", primary: ["Природа"], rankName: "мастерский", helpers: 1 },
  { en: "Freedom", rank: 8, cast: "1 день", primary: ["Мистицизм", "Оккультизм"], rankName: "легендарный", helpers: 2 },
  { en: "Imprisonment", rank: 8, cast: "1 день", primary: ["Мистицизм", "Оккультизм"], rankName: "легендарный", helpers: 6 },
  { en: "Clone", rank: 9, cast: "7 дней", primary: ["Ремесло"], rankName: "легендарный", helpers: 3 },
  { en: "Halt Death", rank: 10, cast: "8 часов", primary: ["Знание (военное дело)"], rankName: "легендарный", helpers: 3 },
];

const byEn = new Map(RITUALS.map((r) => [r.englishName, r]));

describe("сверка ритуалов с книгой", () => {
  it.each(VERIFIED)("$en — как в источнике", (want) => {
    const ritual = byEn.get(want.en);
    if (!ritual) throw new Error(`нет ритуала ${want.en}`);
    expect(ritual.rank, "круг").toBe(want.rank);
    expect(ritual.castingTime, "проведение").toBe(want.cast);
    expect(ritual.primarySkills, "основная проверка").toEqual(want.primary);
    expect(ritual.primaryRank, "ранг владения").toBe(want.rankName);
    expect(ritual.secondaryCasters, "помощники").toBe(want.helpers);
  });

  it("сверены все ритуалы, а не выборка", () => {
    const checked = new Set(VERIFIED.map((v) => v.en));
    const missing = RITUALS.filter((r) => !checked.has(r.englishName)).map((r) => r.englishName);
    expect(missing, "ритуал не прошёл сверку").toEqual([]);
  });
});

/*
 * Три ритуала пришли из ремастерных изданий: двух в книге нет вовсе, а
 * «Рунная ловушка» была там не ритуалом, а заклинанием. Это видно игроку —
 * пометка выводится в карточке.
 */
describe("пометки о редакции", () => {
  it("«Рунная ловушка» честно говорит, чем была в книге", () => {
    const trap = byEn.get("Rune Trap");
    expect(trap?.edition).toContain("Охранная руна");
    expect(trap?.edition).toContain("заклинание");
  });

  it("оба ритуала из Battlecry! помечены", () => {
    expect(byEn.get("Reinforced Rations")?.edition).toContain("Battlecry!");
    expect(byEn.get("Halt Death")?.edition).toContain("Battlecry!");
  });

  it("у остальных пометки нет — они книжные", () => {
    const marked = RITUALS.filter((r) => r.edition).map((r) => r.englishName).sort();
    expect(marked).toEqual(["Halt Death", "Reinforced Rations", "Rune Trap"]);
  });
});
