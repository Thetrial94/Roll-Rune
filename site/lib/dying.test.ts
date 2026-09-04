import { describe, it, expect } from "vitest";

import { applyHpChange, dyingOnKnockOut } from "@/lib/dying";
import { dyingThreshold } from "@/lib/character-conditions";

describe("падение до нуля хитов", () => {
  it("даёт «Умирает 1» здоровому персонажу", () => {
    const r = applyHpChange({ hpCurrent: 7, dying: 0, wounded: 0 }, 0);
    expect(r.dying).toBe(1);
    expect(r.wounded).toBe(0);
    expect(r.dead).toBe(false);
  });

  it("начинает с более высокого значения, если персонаж уже ранен", () => {
    const r = applyHpChange({ hpCurrent: 3, dying: 0, wounded: 2 }, 0);
    expect(r.dying).toBe(3);
  });

  it("критический удар добавляет ещё единицу", () => {
    const r = applyHpChange({ hpCurrent: 5, dying: 0, wounded: 0 }, 0, {
      critical: true,
    });
    expect(r.dying).toBe(2);
  });

  it("не пересчитывает умирание, если хиты уже были на нуле", () => {
    const r = applyHpChange({ hpCurrent: 0, dying: 2, wounded: 1 }, 0);
    expect(r.dying).toBe(2);
    expect(r.wounded).toBe(1);
  });
});

describe("возвращение к сознанию", () => {
  it("снимает умирание и поднимает «Ранен» на единицу", () => {
    const r = applyHpChange({ hpCurrent: 0, dying: 2, wounded: 0 }, 4);
    expect(r.dying).toBe(0);
    expect(r.wounded).toBe(1);
  });

  it("второе падение начинается с двойки", () => {
    const down = applyHpChange({ hpCurrent: 9, dying: 0, wounded: 0 }, 0);
    const up = applyHpChange({ ...down, hpCurrent: down.hpCurrent }, 6);
    const again = applyHpChange({ ...up, hpCurrent: 6 }, 0);
    expect(down.dying).toBe(1);
    expect(up.wounded).toBe(1);
    expect(again.dying).toBe(2);
  });

  it("не трогает «Ранен», если персонаж и не умирал", () => {
    const r = applyHpChange({ hpCurrent: 4, dying: 0, wounded: 1 }, 9);
    expect(r.wounded).toBe(1);
    expect(r.dying).toBe(0);
  });
});

describe("предел умирания", () => {
  it("смерть при значении предела", () => {
    const r = applyHpChange({ hpCurrent: 2, dying: 0, wounded: 3 }, 0, {
      deathAt: dyingThreshold(undefined, 0),
    });
    expect(r.dying).toBe(4);
    expect(r.dead).toBe(true);
  });

  it("«Живучий» поднимает предел до пяти", () => {
    const deathAt = dyingThreshold(["diehard"], 0);
    expect(deathAt).toBe(5);
    const r = applyHpChange({ hpCurrent: 2, dying: 0, wounded: 3 }, 0, {
      deathAt,
    });
    expect(r.dying).toBe(4);
    expect(r.dead).toBe(false);
  });

  it("«Обречён» приближает смерть", () => {
    const deathAt = dyingThreshold(undefined, 2);
    expect(deathAt).toBe(2);
    const r = applyHpChange({ hpCurrent: 2, dying: 0, wounded: 1 }, 0, {
      deathAt,
    });
    expect(r.dead).toBe(true);
  });
});

describe("значение умирания при падении", () => {
  it("считается как единица плюс «Ранен»", () => {
    expect(dyingOnKnockOut(0)).toBe(1);
    expect(dyingOnKnockOut(1)).toBe(2);
    expect(dyingOnKnockOut(2, true)).toBe(4);
  });
});
