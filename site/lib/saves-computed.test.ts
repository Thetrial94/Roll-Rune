/**
 * Спасброски и Внимание считаются по правилам, а не берутся из листа.
 *
 * Лист хранил итог полем (`fortitude`) и четыре слагаемых к нему, а складывал
 * их редактор — руками игрока. У персонажа, заведённого не через мастер
 * повышения, все четыре были нулями, и лист пятого уровня показывал
 * «Стойкость 0» рядом с подписью «Владение (Эксперт)»: числа не было, а ранг
 * приложение знало. Функция `computeSave` при этом существовала и не
 * вызывалась ниоткуда — как и `computePerception`.
 *
 * Теперь считает одна функция, и её зовут все: лист, редактор, карточка на
 * главной, выгрузка в PDF и предпросмотр повышения уровня.
 */
import { describe, it, expect } from "vitest";

import { computeSave, saveBreakdown } from "@/lib/combat-calc";
import {
  perceptionItemBonus,
  perceptionTotal,
} from "@/lib/perception-breakdown";
import type { Pf2eCharacter } from "@/lib/models";

/** Следопыт 5 уровня: Тел 12 (+1), Лвк 18 (+4), Мдр 16 (+3). */
const ranger = (over: Partial<Pf2eCharacter> = {}) =>
  ({
    level: 5,
    characterClass: "Следопыт",
    constitution: 12,
    dexterity: 18,
    wisdom: 16,
    perception: 0,
    fortitude: 0,
    fortitudeBase: 0,
    fortitudeAbility: 0,
    fortitudeItem: 0,
    fortitudeTemp: 0,
    reflex: 0,
    reflexBase: 0,
    reflexAbility: 0,
    reflexItem: 0,
    reflexTemp: 0,
    will: 0,
    willBase: 0,
    willAbility: 0,
    willItem: 0,
    willTemp: 0,
    feats: [],
    ...over,
  }) as unknown as Pf2eCharacter;

describe("спасброски считаются по правилам", () => {
  it("пустой лист больше не показывает ноль", () => {
    // Следопыт 5 уровня: все три спасброска — эксперт, то есть 4 + 5 = 9,
    // плюс модификатор характеристики.
    expect(computeSave(ranger(), "fortitude")).toBe(10); // +1 Тел
    expect(computeSave(ranger(), "reflex")).toBe(13); // +4 Лвк
    expect(computeSave(ranger(), "will")).toBe(12); // +3 Мдр
  });

  it("вписанный руками итог ничего не решает", () => {
    // Раньше именно это число и показывалось.
    expect(computeSave(ranger({ fortitude: 99 }), "fortitude")).toBe(10);
  });

  it("предметный и временный бонусы с листа складываются", () => {
    expect(
      computeSave(ranger({ fortitudeItem: 1, fortitudeTemp: 2 }), "fortitude")
    ).toBe(13);
  });

  it("руны брони и бонусы черт входят в итог", () => {
    const bonuses = {
      ac: 0,
      fortitude: 1,
      reflex: 0,
      will: 0,
      meleeAttack: 0,
      rangedAttack: 0,
      meleeDamage: 0,
      rangedDamage: 0,
    };
    const parts = saveBreakdown(ranger(), "fortitude", bonuses);
    expect(parts.rune).toBe(1);
    expect(parts.total).toBe(11);
  });

  it("слагаемые сходятся с итогом", () => {
    const p = saveBreakdown(ranger({ reflexItem: 1, reflexTemp: -1 }), "reflex");
    expect(p.ability + p.proficiency + p.item + p.temp + p.rune + p.feat).toBe(
      p.total
    );
  });

  it("ранг берётся из таблицы класса, а не из листа", () => {
    expect(saveBreakdown(ranger(), "fortitude").rank).toBe("expert");
  });
});

describe("Внимание считается по правилам", () => {
  it("пустое поле не опускает Внимание ниже книжного", () => {
    // Мдр +3, эксперт на 5 уровне: 4 + 5 = 9.
    expect(perceptionTotal(ranger())).toBe(12);
    expect(perceptionItemBonus(ranger())).toBe(0);
  });

  it("превышение над книжной основой считается бонусом предмета", () => {
    expect(perceptionItemBonus(ranger({ perception: 14 }))).toBe(2);
    expect(perceptionTotal(ranger({ perception: 14 }))).toBe(14);
  });
});
