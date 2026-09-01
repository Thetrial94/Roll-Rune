import { describe, it, expect } from "vitest";

import {
  featNumericEffects,
  featHasNumbers,
  featWithoutNumbersReason,
} from "./feat-summary";
import { allFeats, type Feat } from "./feats-data";
import { FEAT_EFFECTS } from "./feat-mechanics";

const byId = (id: string): Feat => {
  const feat = allFeats.find((f) => f.id === id);
  if (!feat) throw new Error(`нет черты ${id}`);
  return feat;
};

const hero = { level: 5, speed: 25, hpMax: 50 };

describe("числовые эффекты черты", () => {
  it("Крепость даёт хиты за уровень и считает их для персонажа", () => {
    const lines = featNumericEffects(byId("toughness"), hero);
    const hp = lines.find((l) => l.label === "Хиты");
    expect(hp).toBeDefined();
    expect(hp?.value).toBe("+1 за уровень");
    // На 5 уровне это +5, максимум станет 55.
    expect(hp?.forCharacter).toContain("+5");
    expect(hp?.forCharacter).toContain("55");
  });

  it("Быстроногий поднимает скорость и показывает итог", () => {
    const lines = featNumericEffects(byId("fleet"), hero);
    const speed = lines.find((l) => l.label === "Скорость");
    expect(speed?.value).toBe("+5 футов");
    expect(speed?.forCharacter).toContain("30");
  });

  it("без персонажа числа общие, без пересчёта", () => {
    const lines = featNumericEffects(byId("toughness"));
    expect(lines[0].value).toBe("+1 за уровень");
    expect(lines[0].forCharacter).toBeUndefined();
  });

  it("каждая черта из реестра даёт хотя бы одну строку", () => {
    for (const id of Object.keys(FEAT_EFFECTS)) {
      const feat = allFeats.find((f) => f.id === id);
      // Реестр может ссылаться на черту, которой уже нет в наборе — такую
      // пропускаем, но само расхождение стоит видеть.
      if (!feat) continue;
      expect(featNumericEffects(feat).length, id).toBeGreaterThan(0);
    }
  });

  it("реестр не ссылается на несуществующие черты", () => {
    const ids = new Set(allFeats.map((f) => f.id));
    const missing = Object.keys(FEAT_EFFECTS).filter((id) => !ids.has(id));
    expect(missing).toEqual([]);
  });

  it("ситуативная черта честно говорит, что чисел не даёт", () => {
    // Боевая оценка — действие, постоянной прибавки не даёт.
    const feat = allFeats.find((f) => f.englishName === "Combat Assessment");
    expect(feat).toBeDefined();
    if (!feat) return;
    expect(featHasNumbers(feat)).toBe(false);
    expect(featWithoutNumbersReason(feat).length).toBeGreaterThan(10);
  });

  it("ни одна черта не роняет разбор", () => {
    for (const feat of allFeats) {
      expect(() => featNumericEffects(feat, hero), feat.id).not.toThrow();
    }
  });

  it("строки всегда заполнены: и подпись, и значение", () => {
    for (const feat of allFeats) {
      for (const line of featNumericEffects(feat, hero)) {
        expect(line.label.trim().length, feat.id).toBeGreaterThan(0);
        expect(line.value.trim().length, feat.id).toBeGreaterThan(0);
      }
    }
  });
});
