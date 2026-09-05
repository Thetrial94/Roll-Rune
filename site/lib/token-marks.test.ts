/**
 * Значки на фишках: чей ход и что на ком висит.
 */

import { describe, expect, it } from "vitest";
import {
  MAX_MARKS,
  activeName,
  conditionLabel,
  conditionMark,
  conditionMarks,
  conditionsByName,
  sameName,
} from "@/lib/token-marks";

describe("метка состояния", () => {
  it("у известных состояний метка короткая и своя", () => {
    expect(conditionMark("Напуган").short).toBe("Нп");
    expect(conditionMark("Схвачен").short).toBe("Сх");
    expect(conditionMark("Умирает").short).toBe("Ум");
  });

  it("значение остаётся в подсказке, а не на фишке", () => {
    const mark = conditionMark("Напуган 2");
    expect(mark.short).toBe("Нп");
    expect(mark.full).toBe("Напуган 2");
  });

  it("незнакомое состояние получает метку из согласных", () => {
    const mark = conditionMark("Заколдован");
    expect(mark.short.length).toBeGreaterThan(0);
    expect(mark.short.length).toBeLessThanOrEqual(3);
  });

  it("полезное и вредное различаются цветом", () => {
    expect(conditionMark("Ускорен").tone).toBe("good");
    expect(conditionMark("Замедлен").tone).toBe("bad");
  });
});

describe("набор меток на фишке", () => {
  it("лишние сворачиваются, но в подсказке остаются все", () => {
    const many = ["Напуган 1", "Замедлен", "Схвачен", "Ослеплён", "Отравлен"];
    const { marks, extra, title } = conditionMarks(many);
    expect(marks).toHaveLength(MAX_MARKS);
    expect(extra).toBe(many.length - MAX_MARKS);
    for (const label of many) expect(title).toContain(label);
  });

  it("без состояний меток нет", () => {
    expect(conditionMarks([]).marks).toEqual([]);
  });
});

describe("очередь и фишки", () => {
  const order = [
    { name: "Гром", conditions: [{ name: "Напуган", value: 2 }] },
    { name: "Тролль", conditions: [] },
    { name: "Мираэль", conditions: [{ name: "Схвачен" }] },
  ];

  it("состояния раскладываются по именам, значение попадает в подпись", () => {
    const map = conditionsByName(order);
    expect(map["гром"]).toEqual(["Напуган 2"]);
    expect(map["мираэль"]).toEqual(["Схвачен"]);
    // Пустые не занимают места: искать их на фишке нечего.
    expect(map["тролль"]).toBeUndefined();
  });

  it("подпись состояния со значением и без", () => {
    expect(conditionLabel({ name: "Напуган", value: 3 })).toBe("Напуган 3");
    expect(conditionLabel({ name: "Схвачен" })).toBe("Схвачен");
  });

  it("чей ход — берётся по номеру хода", () => {
    expect(activeName({ order, turnIndex: 1 })).toBe("Тролль");
    expect(activeName({ order, turnIndex: 99 })).toBeNull();
    expect(activeName(null)).toBeNull();
  });

  it("имена сверяются без регистра и пробелов — как везде в приложении", () => {
    expect(sameName(" Гром ", "гром")).toBe(true);
    expect(sameName("Гром", "Тролль")).toBe(false);
  });
});
