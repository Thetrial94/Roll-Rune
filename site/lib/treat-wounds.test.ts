import { describe, it, expect } from "vitest";

import {
  TREAT_WOUNDS_OPTIONS,
  applyTreatWounds,
  canTreatAgain,
  canTreatWounds,
  degreeOfSuccess,
  minutesUntilTreat,
  treatWoundsFormula,
  treatWoundsOptions,
} from "@/lib/treat-wounds";

describe("выбор сложности по рангу Медицины", () => {
  it("нетренированный лечить не может", () => {
    expect(canTreatWounds("untrained")).toBe(false);
    expect(treatWoundsOptions("untrained")).toEqual([]);
  });

  it("обученному доступна только СЛ 15", () => {
    expect(treatWoundsOptions("trained").map((o) => o.dc)).toEqual([15]);
  });

  it("ранг открывает более высокие СЛ, но не отнимает низкие", () => {
    expect(treatWoundsOptions("expert").map((o) => o.dc)).toEqual([15, 20]);
    expect(treatWoundsOptions("master").map((o) => o.dc)).toEqual([15, 20, 30]);
    expect(treatWoundsOptions("legendary").map((o) => o.dc)).toEqual([
      15, 20, 30, 40,
    ]);
  });

  it("прибавки те же, что в книге", () => {
    expect(TREAT_WOUNDS_OPTIONS.map((o) => [o.dc, o.bonus])).toEqual([
      [15, 0],
      [20, 10],
      [30, 30],
      [40, 50],
    ]);
  });
});

describe("степень успеха", () => {
  it("десять сверх сложности — критический успех", () => {
    expect(degreeOfSuccess(25, 15)).toBe("criticalSuccess");
    expect(degreeOfSuccess(24, 15)).toBe("success");
  });

  it("десять ниже сложности — критический провал", () => {
    expect(degreeOfSuccess(5, 15)).toBe("criticalFailure");
    expect(degreeOfSuccess(6, 15)).toBe("failure");
  });

  it("двадцатка поднимает степень, единица опускает", () => {
    expect(degreeOfSuccess(16, 15, 20)).toBe("criticalSuccess");
    expect(degreeOfSuccess(16, 15, 1)).toBe("failure");
    expect(degreeOfSuccess(6, 15, 1)).toBe("criticalFailure");
  });
});

describe("что даёт степень успеха", () => {
  it("успех — 2к8, критический успех — 4к8", () => {
    expect(treatWoundsFormula("success", 0).dice).toBe(2);
    expect(treatWoundsFormula("criticalSuccess", 0).dice).toBe(4);
  });

  it("прибавка за высокую сложность добавляется к лечению", () => {
    const fx = treatWoundsFormula("success", 30);
    expect(fx.bonus).toBe(30);
    expect(fx.text).toBe("2к8 + 30");
  });

  it("кости не растут вместе со сложностью — растёт только прибавка", () => {
    expect(treatWoundsFormula("success", 50).dice).toBe(2);
    expect(treatWoundsFormula("criticalSuccess", 50).dice).toBe(4);
  });

  it("час лечения удваивает вылеченное", () => {
    const fx = treatWoundsFormula("success", 10, true);
    expect(fx.dice).toBe(4);
    expect(fx.bonus).toBe(20);
  });

  it("критический провал — 1к8 урона, и прибавка на него не влияет", () => {
    const fx = treatWoundsFormula("criticalFailure", 50);
    expect(fx.isDamage).toBe(true);
    expect(fx.dice).toBe(1);
    expect(fx.bonus).toBe(0);
  });

  it("провал не делает ничего", () => {
    const fx = treatWoundsFormula("failure", 30);
    expect(fx.dice).toBe(0);
    expect(fx.isDamage).toBe(false);
    expect(fx.clearsWounded).toBe(false);
  });
});

describe("применение к персонажу", () => {
  const hero = { hpCurrent: 10, hpMax: 40, wounded: 2 };

  it("успех лечит и снимает «Ранен»", () => {
    const r = applyTreatWounds(hero, "success", 9, 0);
    expect(r.hpCurrent).toBe(19);
    expect(r.healed).toBe(9);
    expect(r.wounded).toBe(0);
  });

  it("прибавка за сложность входит в лечение", () => {
    const r = applyTreatWounds(hero, "success", 9, 10);
    expect(r.hpCurrent).toBe(29);
    expect(r.healed).toBe(19);
  });

  it("лечение не поднимает выше максимума", () => {
    const r = applyTreatWounds({ ...hero, hpCurrent: 38 }, "criticalSuccess", 20, 0);
    expect(r.hpCurrent).toBe(40);
    expect(r.healed).toBe(2);
  });

  it("критический провал наносит урон и «Ранен» не снимает", () => {
    const r = applyTreatWounds(hero, "criticalFailure", 6, 0);
    expect(r.hpCurrent).toBe(4);
    expect(r.damage).toBe(6);
    expect(r.wounded).toBe(2);
  });

  it("провал не меняет ничего", () => {
    const r = applyTreatWounds(hero, "failure", 7, 30);
    expect(r.hpCurrent).toBe(10);
    expect(r.healed).toBe(0);
    expect(r.wounded).toBe(2);
  });
});

describe("час между лечениями", () => {
  const at = "2026-09-04T12:00:00.000Z";
  const t = (min: number) => Date.parse(at) + min * 60_000;

  it("без прошлого лечения можно сразу", () => {
    expect(canTreatAgain(undefined)).toBe(true);
    expect(minutesUntilTreat(undefined)).toBe(0);
  });

  it("десять минут занятия входят в час", () => {
    // Через 59 минут после НАЧАЛА занятия — ещё нельзя, через 60 — можно.
    expect(canTreatAgain(at, t(59))).toBe(false);
    expect(canTreatAgain(at, t(60))).toBe(true);
    expect(minutesUntilTreat(at, t(50))).toBe(10);
  });
});
