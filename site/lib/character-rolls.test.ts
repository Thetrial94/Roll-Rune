import { describe, it, expect } from "vitest";
import {
  rollCheck,
  pushRoll,
  describeRoll,
  signed,
  isNatural1,
  isNatural20,
  MAX_ROLL_LOG,
  CHECK_KIND_LABEL,
  ROLL_MODE_LABEL,
  type RollResult,
} from "@/lib/character-rolls";

/** Кости выдаём по списку, чтобы бросок был предсказуем. */
function dice(...values: number[]) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe("бросок проверки", () => {
  it("складывает кость и модификатор", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 9 },
      dice(14),
    );
    expect(r.die).toBe(14);
    expect(r.total).toBe(23);
    expect(r.modifier).toBe(9);
  });

  it("без сложности степень успеха не считается", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 9 },
      dice(14),
    );
    expect(r.dc).toBe(null);
    expect(r.degree).toBe(null);
  });

  it("со сложностью считает степень успеха", () => {
    const r = rollCheck(
      { label: "Стойкость", kind: "save", modifier: 8, dc: 20 },
      dice(12),
    );
    expect(r.total).toBe(20);
    expect(r.degree).toBe("success");
  });

  it("превышение на десять даёт критический успех", () => {
    const r = rollCheck(
      { label: "Скрытность", kind: "skill", modifier: 10, dc: 15 },
      dice(15),
    );
    expect(r.degree).toBe("criticalSuccess");
  });

  it("недобор на десять даёт критический провал", () => {
    const r = rollCheck(
      { label: "Воля", kind: "save", modifier: 0, dc: 20 },
      dice(5),
    );
    expect(r.degree).toBe("criticalFailure");
  });

  it("натуральная двадцатка поднимает степень на ступень", () => {
    // 20 + 0 = 20 против 25 — это провал, но двадцатка делает его успехом.
    const r = rollCheck(
      { label: "Воля", kind: "save", modifier: 0, dc: 25 },
      dice(20),
    );
    expect(r.degree).toBe("success");
    expect(isNatural20(r)).toBe(true);
  });

  it("натуральная единица опускает степень на ступень", () => {
    const r = rollCheck(
      { label: "Воля", kind: "save", modifier: 30, dc: 20 },
      dice(1),
    );
    expect(r.degree).toBe("success");
    expect(isNatural1(r)).toBe(true);
  });

  it("нулевая и отрицательная сложность считается незаданной", () => {
    const r = rollCheck(
      { label: "Проверка", kind: "flat", modifier: 0, dc: 0 },
      dice(10),
    );
    expect(r.dc).toBe(null);
  });
});

describe("удача и неудача", () => {
  it("удача берёт лучший из двух бросков", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 0, mode: "fortune" },
      dice(7, 18),
    );
    expect(r.dice).toEqual([7, 18]);
    expect(r.die).toBe(18);
  });

  it("неудача берёт худший", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 0, mode: "misfortune" },
      dice(7, 18),
    );
    expect(r.die).toBe(7);
  });

  it("обычный бросок кидает кость один раз", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 0 },
      dice(7, 18),
    );
    expect(r.dice).toHaveLength(1);
    expect(r.die).toBe(7);
  });

  it("крит считается по оставшейся кости, а не по отброшенной", () => {
    // Отброшенная единица не должна портить результат.
    const r = rollCheck(
      { label: "Воля", kind: "save", modifier: 5, dc: 20, mode: "fortune" },
      dice(1, 20),
    );
    expect(r.die).toBe(20);
    expect(r.degree).toBe("criticalSuccess");
  });
});

describe("журнал бросков", () => {
  function make(label: string): RollResult {
    return rollCheck({ label, kind: "skill", modifier: 0 }, dice(10));
  }

  it("новый бросок встаёт первым", () => {
    let log: RollResult[] = [];
    log = pushRoll(log, make("Первый"));
    log = pushRoll(log, make("Второй"));
    expect(log.map((r) => r.label)).toEqual(["Второй", "Первый"]);
  });

  it("журнал не растёт бесконечно", () => {
    let log: RollResult[] = [];
    for (let i = 0; i < MAX_ROLL_LOG + 5; i++)
      log = pushRoll(log, make(`Бросок ${i}`));
    expect(log).toHaveLength(MAX_ROLL_LOG);
    expect(log[0].label).toBe(`Бросок ${MAX_ROLL_LOG + 4}`);
  });

  it("идентификаторы бросков не повторяются", () => {
    const ids = new Set<string>();
    for (let i = 0; i < 50; i++) ids.add(make("Бросок").id);
    expect(ids.size).toBe(50);
  });
});

describe("отображение", () => {
  it("модификатор пишется со знаком", () => {
    expect(signed(3)).toBe("+3");
    expect(signed(0)).toBe("+0");
    expect(signed(-2)).toBe("−2");
  });

  it("строка без сложности короткая", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 9 },
      dice(14),
    );
    expect(describeRoll(r)).toBe("Атлетика: 14 +9 = 23");
  });

  it("строка со сложностью показывает цель", () => {
    const r = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 9, dc: 20 },
      dice(14),
    );
    expect(describeRoll(r)).toBe("Атлетика: 14 +9 = 23 против 20");
  });

  it("у видов проверок и режимов есть подписи", () => {
    expect(Object.keys(CHECK_KIND_LABEL)).toHaveLength(5);
    expect(Object.keys(ROLL_MODE_LABEL)).toHaveLength(3);
  });
});

describe("штрафы состояний и серии атак", () => {
  it("штраф состояния входит в модификатор и итог", () => {
    const result = rollCheck(
      { label: "Атлетика", kind: "skill", modifier: 9, conditionPenalty: -2 },
      () => 10,
    );
    expect(result.conditionPenalty).toBe(-2);
    expect(result.modifier).toBe(7);
    expect(result.total).toBe(17);
  });

  it("штраф за серию атак складывается со штрафом состояния", () => {
    const result = rollCheck(
      {
        label: "Длинный меч",
        kind: "attack",
        modifier: 12,
        conditionPenalty: -1,
        mapPenalty: -5,
      },
      () => 10,
    );
    expect(result.modifier).toBe(6);
    expect(result.total).toBe(16);
    expect(result.mapPenalty).toBe(-5);
  });

  it("положительные значения штрафов не дают бонуса", () => {
    const result = rollCheck(
      { label: "Обман", kind: "skill", modifier: 5, conditionPenalty: 3, mapPenalty: 4 },
      () => 10,
    );
    expect(result.conditionPenalty).toBe(0);
    expect(result.mapPenalty).toBe(0);
    expect(result.modifier).toBe(5);
  });

  it("пометки сохраняются в результате", () => {
    const result = rollCheck(
      { label: "Восприятие", kind: "perception", modifier: 8, notes: ["Испуган 2"] },
      () => 10,
    );
    expect(result.notes).toEqual(["Испуган 2"]);
  });
});
