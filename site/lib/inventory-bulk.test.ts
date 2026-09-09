import { describe, it, expect } from "vitest";
import type { InventoryItem } from "@/lib/models";
import {
  kgToBulkTenths,
  bulkTenthsOf,
  isCoinItem,
  itemStateOf,
  toBulkItem,
  inventoryEncumbrance,
  formatItemBulk,
  encumbranceHint,
} from "@/lib/inventory-bulk";

function item(patch: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: patch.id ?? "i1",
    name: "Предмет",
    quantity: 1,
    weight: 0,
    price: 0,
    description: "",
    category: "other",
    icon: "Package",
    equipSlot: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

describe("перевод легаси-веса", () => {
  it("4,5 кг дают 1 Bulk", () => {
    expect(kgToBulkTenths(4.5)).toBe(10);
  });

  it("9 кг дают 2 Bulk", () => {
    expect(kgToBulkTenths(9)).toBe(20);
  });

  it("невесомый предмет даёт 0", () => {
    expect(kgToBulkTenths(0)).toBe(0);
  });

  it("очень лёгкий, но не нулевой предмет даёт минимум 1 L", () => {
    expect(kgToBulkTenths(0.05)).toBe(1);
  });

  it("отрицательный вес не ломает расчёт", () => {
    expect(kgToBulkTenths(-3)).toBe(0);
  });
});

describe("Bulk предмета", () => {
  it("явное поле важнее легаси-веса", () => {
    expect(bulkTenthsOf(item({ weight: 45, bulkTenths: 5 }))).toBe(5);
  });

  it("без явного поля берётся вес", () => {
    expect(bulkTenthsOf(item({ weight: 4.5 }))).toBe(10);
  });
});

describe("определение монет", () => {
  it("по названию", () => {
    expect(isCoinItem(item({ name: "Золотые монеты" }))).toBe(true);
  });

  it("по иконке", () => {
    expect(isCoinItem(item({ category: "other", icon: "Coins" }))).toBe(true);
  });

  it("явный флаг перекрывает эвристику", () => {
    expect(isCoinItem(item({ name: "Мешочек монет", isCoins: false }))).toBe(
      false,
    );
  });
});

describe("состояние предмета", () => {
  it("оружие в слоте ближнего боя — в руках", () => {
    expect(itemStateOf(item({ equipSlot: "melee" }))).toBe("HELD");
  });

  it("броня в слоте — надета", () => {
    expect(itemStateOf(item({ equipSlot: "armor" }))).toBe("WORN");
  });

  it("без слота — в сумке", () => {
    expect(itemStateOf(item())).toBe("STOWED");
  });

  it("явное поле важнее слота", () => {
    expect(itemStateOf(item({ equipSlot: "armor", state: "STOWED" }))).toBe(
      "STOWED",
    );
  });
});

describe("преобразование в BulkItem", () => {
  it("броня помечается как броня", () => {
    const b = toBulkItem(
      item({ category: "armor", equipSlot: "armor", weight: 9 }),
    );
    expect(b.isArmor).toBe(true);
    expect(b.state).toBe("WORN");
  });

  it("у монет собственный Bulk обнуляется — считается по количеству", () => {
    const b = toBulkItem(item({ name: "Монеты", quantity: 2000, weight: 1 }));
    expect(b.isCoins).toBe(true);
    expect(b.bulkTenths).toBe(0);
  });
});

describe("нагрузка персонажа", () => {
  it("надетая броня весит на 1 Bulk меньше", () => {
    const worn = inventoryEncumbrance(
      [item({ category: "armor", equipSlot: "armor", weight: 9 })],
      0,
    );
    const stowed = inventoryEncumbrance(
      [item({ category: "armor", state: "STOWED", weight: 9 })],
      0,
    );
    expect(worn.totalTenths).toBe(10);
    expect(stowed.totalTenths).toBe(20);
  });

  it("2000 монет дают 2 Bulk", () => {
    const r = inventoryEncumbrance(
      [item({ name: "Монеты", quantity: 2000 })],
      0,
    );
    expect(r.totalTenths).toBe(20);
  });

  it("при Силе 0 перегрузка наступает выше 5 Bulk", () => {
    const light = inventoryEncumbrance(
      [item({ bulkTenths: 10, quantity: 5 })],
      0,
    );
    expect(light.status).toBe("NORMAL");
    const heavy = inventoryEncumbrance(
      [item({ bulkTenths: 10, quantity: 6 })],
      0,
    );
    expect(heavy.status).toBe("ENCUMBERED");
    expect(heavy.speedPenalty).toBe(-10);
    expect(heavy.clumsy).toBe(1);
  });

  it("модификатор Силы поднимает пороги", () => {
    const r = inventoryEncumbrance([item({ bulkTenths: 10, quantity: 6 })], 3);
    expect(r.status).toBe("NORMAL");
    expect(r.limits.encumberedThreshold).toBe(8);
    expect(r.limits.maxThreshold).toBe(13);
  });

  it("выше максимума — не поднять", () => {
    const r = inventoryEncumbrance([item({ bulkTenths: 10, quantity: 11 })], 0);
    expect(r.status).toBe("OVERLOADED");
    expect(encumbranceHint(r)).toContain("максимум");
  });

  it("надетый рюкзак не считает первые 2 Bulk содержимого", () => {
    const items = [
      item({
        id: "bp",
        name: "Рюкзак",
        bulkTenths: 1,
        isContainer: true,
        containerKind: "backpack",
        state: "WORN",
      }),
      item({ id: "load", bulkTenths: 10, quantity: 5, containerId: "bp" }),
    ];
    const r = inventoryEncumbrance(items, 0);
    // 5 Bulk содержимого − 2 Bulk скидки + 1 L сам рюкзак
    expect(r.totalTenths).toBe(31);
  });
});

describe("отображение", () => {
  it("Груз предмета учитывает количество", () => {
    expect(formatItemBulk(item({ bulkTenths: 5, quantity: 3 }))).toBe("1; 5 л");
  });

  it("невесомый предмет показывается нулём", () => {
    expect(formatItemBulk(item({ bulkTenths: 0, quantity: 4 }))).toBe("0");
  });
});
