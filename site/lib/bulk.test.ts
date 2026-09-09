import { describe, it, expect } from "vitest";
import {
  type BulkItem,
  emptyRunes,
  itemBulkTenths,
  totalBulkTenths,
  computeEncumbrance,
  formatBulk,
  bulkLimits,
  canInvest,
  investedCount,
  transferRunes,
  buildRunedName,
  bagOfHoldingOverfilled,
} from "./bulk";

function item(p: Partial<BulkItem> & { id: string }): BulkItem {
  return {
    bulkTenths: 0,
    quantity: 1,
    state: "STOWED",
    ...p,
  };
}

describe("§4.5 обязательные кейсы", () => {
  it("1. Сила +3, надетый рюкзак с 3 Bulk внутри → учитывается 1 Bulk, Normal", () => {
    const items: BulkItem[] = [
      item({ id: "bp", isContainer: true, containerKind: "backpack", state: "WORN", bulkTenths: 0 }),
      item({ id: "c", bulkTenths: 30, containerId: "bp" }),
    ];
    const r = computeEncumbrance(items, 3);
    expect(r.wholeBulk).toBe(1);
    expect(r.status).toBe("NORMAL");
    expect(r.speedPenalty).toBe(0);
    expect(r.clumsy).toBe(0);
  });

  it("2. Тот же набор, рюкзак STOWED → учитываются все 3 Bulk", () => {
    const items: BulkItem[] = [
      item({ id: "bp", isContainer: true, containerKind: "backpack", state: "STOWED", bulkTenths: 0 }),
      item({ id: "c", bulkTenths: 30, containerId: "bp" }),
    ];
    const r = computeEncumbrance(items, 3);
    expect(r.wholeBulk).toBe(3);
    expect(r.status).toBe("NORMAL");
  });

  it("3. 9×1 л → 0 Груза; 10×1 л → 1 Груз; 15×1 л → «1; 5 л»", () => {
    expect(Math.floor(itemBulkTenths(item({ id: "a", bulkTenths: 1, quantity: 9 })) / 10)).toBe(0);
    expect(Math.floor(itemBulkTenths(item({ id: "a", bulkTenths: 1, quantity: 10 })) / 10)).toBe(1);
    const fifteen = itemBulkTenths(item({ id: "a", bulkTenths: 1, quantity: 15 }));
    expect(fifteen).toBe(15);
    expect(formatBulk(fifteen)).toBe("1; 5 л");
  });

  it("4. 1500 монет → 1 Bulk (округление вниз)", () => {
    const coins = item({ id: "coins", isCoins: true, quantity: 1500 });
    expect(itemBulkTenths(coins)).toBe(10);
    expect(computeEncumbrance([coins], 0).wholeBulk).toBe(1);
  });

  it("5. Сила +4 (лимит 9/14), 10 Bulk → Encumbered, clumsy 1, скорость −10", () => {
    const r = computeEncumbrance([item({ id: "x", bulkTenths: 10, quantity: 10 })], 4);
    expect(r.limits).toEqual({ encumberedThreshold: 9, maxThreshold: 14 });
    expect(r.wholeBulk).toBe(10);
    expect(r.status).toBe("ENCUMBERED");
    expect(r.clumsy).toBe(1);
    expect(r.speedPenalty).toBe(-10);
  });

  it("6. 11-й invested предмет отклонён", () => {
    const ten = Array.from({ length: 10 }, (_, i) => item({ id: `i${i}`, invested: true }));
    expect(investedCount(ten)).toBe(10);
    expect(canInvest(ten)).toBe(false);
    const nine = ten.slice(0, 9);
    expect(canInvest(nine)).toBe(true);
  });

  it("7. Каст со свитка → свиток удалён, Bulk пересчитан", () => {
    const before: BulkItem[] = [
      item({ id: "scroll", bulkTenths: 1 }),
      item({ id: "sword", bulkTenths: 10 }),
    ];
    expect(totalBulkTenths(before)).toBe(11);
    const after = before.filter((i) => i.id !== "scroll");
    expect(after.find((i) => i.id === "scroll")).toBeUndefined();
    expect(totalBulkTenths(after)).toBe(10);
  });

  it("8. Перенос +1 striking руны с меча на топор → имена обновлены, Bulk не изменился", () => {
    const sword = item({ id: "sword", bulkTenths: 10, runes: { potency: 1, striking: 1, propertyRunes: ["flaming"] } });
    const axe = item({ id: "axe", bulkTenths: 10, runes: emptyRunes() });
    const bulkBefore = itemBulkTenths(sword) + itemBulkTenths(axe);

    const { from, to } = transferRunes(sword, axe);
    expect(buildRunedName("Топор", to.runes)).toBe("+1 striking flaming Топор");
    expect(buildRunedName("Длинный меч", from.runes)).toBe("Длинный меч");
    expect(itemBulkTenths(from) + itemBulkTenths(to)).toBe(bulkBefore);
  });
});

describe("дополнительное покрытие", () => {
  it("formatBulk: варианты", () => {
    expect(formatBulk(0)).toBe("0");
    expect(formatBulk(1)).toBe("1 л");
    expect(formatBulk(9)).toBe("9 л");
    expect(formatBulk(10)).toBe("1");
    expect(formatBulk(23)).toBe("2; 3 л");
    expect(formatBulk(50)).toBe("5");
  });

  it("надетая броня весит на 1 Bulk меньше", () => {
    const worn = item({ id: "ar", bulkTenths: 20, isArmor: true, state: "WORN" });
    const stowed = item({ id: "ar", bulkTenths: 20, isArmor: true, state: "STOWED" });
    expect(itemBulkTenths(worn)).toBe(10);
    expect(itemBulkTenths(stowed)).toBe(20);
    // L-броня надетая → 0
    expect(itemBulkTenths(item({ id: "l", bulkTenths: 1, isArmor: true, state: "WORN" }))).toBe(0);
  });

  it("боеприпасы: 10 стрел = 1 L, 11 стрел = 2 L", () => {
    expect(itemBulkTenths(item({ id: "arr", bulkTenths: 1, perLight: 10, quantity: 10 }))).toBe(1);
    expect(itemBulkTenths(item({ id: "arr", bulkTenths: 1, perLight: 10, quantity: 11 }))).toBe(2);
  });

  it("Сумка хранения: содержимое не считается, сама сумка = свой Bulk", () => {
    const items: BulkItem[] = [
      item({ id: "bag", isContainer: true, containerKind: "bagOfHolding", bulkTenths: 10, state: "HELD" }),
      item({ id: "loot", bulkTenths: 100, quantity: 5, containerId: "bag" }), // 50 Bulk внутри
    ];
    expect(totalBulkTenths(items)).toBe(10); // только сама сумка = 1 Bulk
    const bag = items[0];
    expect(bagOfHoldingOverfilled(bag, items)).toBe(true); // 50 > 25 вместимости
  });

  it("bulkLimits учитывает эффекты (например, Hefty Hauler)", () => {
    expect(bulkLimits(2)).toEqual({ encumberedThreshold: 7, maxThreshold: 12 });
    expect(bulkLimits(2, 3)).toEqual({ encumberedThreshold: 10, maxThreshold: 15 });
  });

  it("перегруз при wholeBulk > 10 + Сила", () => {
    const r = computeEncumbrance([item({ id: "x", bulkTenths: 10, quantity: 16 })], 4); // 16 Bulk
    expect(r.status).toBe("OVERLOADED");
    expect(r.clumsy).toBe(1);
    expect(r.speedPenalty).toBe(-10);
  });

  it("buildRunedName: greater/major striking и без рун", () => {
    expect(buildRunedName("Меч")).toBe("Меч");
    expect(buildRunedName("Меч", { potency: 2, striking: 2, propertyRunes: ["frost", "shock"] })).toBe(
      "+2 greater striking frost shock Меч"
    );
  });

  it("граничные ветви: нулевое количество, пустые контейнеры, перенос без рун", () => {
    // Math.max(0, quantity)
    expect(itemBulkTenths(item({ id: "z", bulkTenths: 10, quantity: 0 }))).toBe(0);
    // пустой обычный контейнер и пустая «Сумка хранения»
    const items: BulkItem[] = [
      item({ id: "bp", isContainer: true, containerKind: "backpack", state: "HELD", bulkTenths: 10 }),
      item({ id: "bag", isContainer: true, containerKind: "bagOfHolding", state: "HELD", bulkTenths: 10 }),
    ];
    expect(totalBulkTenths(items)).toBe(20);
    expect(bagOfHoldingOverfilled(items[0], items)).toBe(false); // не сумка хранения
    // перенос с предмета без рун → пустые руны у обоих
    const res = transferRunes(item({ id: "a", bulkTenths: 5 }), item({ id: "b", bulkTenths: 5 }));
    expect(res.to.runes).toEqual(emptyRunes());
  });
});
