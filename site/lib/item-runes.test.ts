import { describe, it, expect } from "vitest";
import type { InventoryItem } from "@/lib/models";
import {
  runeCategoryOf,
  canHaveRunes,
  runesOf,
  hasRunes,
  baseNameOf,
  nameWithRunes,
  applyRunes,
  transferRunes,
  transferTargets,
} from "@/lib/item-runes";

function item(patch: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: patch.id ?? "i1",
    name: "Длинный меч",
    quantity: 1,
    weight: 0,
    price: 100,
    description: "",
    category: "weapon",
    icon: "Sword",
    equipSlot: "melee",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

describe("на что можно наносить руны", () => {
  it("оружие и броня — можно", () => {
    expect(canHaveRunes(item())).toBe(true);
    expect(canHaveRunes(item({ category: "armor" }))).toBe(true);
  });

  it("зелья и прочее — нельзя", () => {
    expect(canHaveRunes(item({ category: "potion" }))).toBe(false);
    expect(canHaveRunes(item({ category: "other" }))).toBe(false);
  });

  it("категории переводятся в справочник рун", () => {
    expect(runeCategoryOf("weapon")).toBe("weapon");
    expect(runeCategoryOf("armor")).toBe("armor");
    expect(runeCategoryOf("magic_item")).toBe(null);
  });
});

describe("набор рун предмета", () => {
  it("пустой объект считается отсутствием рун", () => {
    expect(hasRunes(item({ runes: {} }))).toBe(false);
    expect(runesOf(item({ runes: {} }))).toEqual({});
  });

  it("непустой набор виден", () => {
    const sword = item({ runes: { elemental: "fire" } });
    expect(hasRunes(sword)).toBe(true);
    expect(runesOf(sword)).toEqual({ elemental: "fire" });
  });
});

describe("название под руны", () => {
  it("без базового имени им становится текущее", () => {
    expect(baseNameOf(item())).toBe("Длинный меч");
  });

  it("базовое имя важнее текущего", () => {
    expect(
      baseNameOf(item({ name: "Огненный меч", baseName: "Длинный меч" })),
    ).toBe("Длинный меч");
  });

  it("руны добавляются к базовому имени", () => {
    const named = nameWithRunes(item(), { elemental: "fire" });
    expect(named).toContain("Длинный меч");
    expect(named).not.toBe("Длинный меч");
  });

  it("смена набора не наслаивает приписки", () => {
    const first = applyRunes(item(), { elemental: "fire" });
    const second = applyRunes(
      item({ name: first.name, baseName: first.baseName, runes: first.runes }),
      { elemental: "cold" },
    );
    expect(second.baseName).toBe("Длинный меч");
    expect(second.name).toContain("Длинный меч");
    expect(second.name).not.toContain("Огня");
  });

  it("снятие рун возвращает исходное имя", () => {
    const runed = applyRunes(item(), { elemental: "fire", accuracy: "plus1" });
    const bare = applyRunes(
      item({ name: runed.name, baseName: runed.baseName, runes: runed.runes }),
      null,
    );
    expect(bare.name).toBe("Длинный меч");
    expect(bare.runes).toEqual({});
  });

  it("на предмете без рунных слотов имя не меняется", () => {
    const potion = item({ category: "potion", name: "Зелье лечения" });
    expect(nameWithRunes(potion, { elemental: "fire" })).toBe("Зелье лечения");
  });
});

describe("перенос рун", () => {
  const sword = item({ id: "sw", runes: { elemental: "fire" } });
  const axe = item({ id: "ax", name: "Топор" });

  it("руны уходят с исходного предмета на целевой", () => {
    const moved = transferRunes(sword, axe)!;
    expect(moved.from.runes).toEqual({});
    expect(moved.from.name).toBe("Длинный меч");
    expect(moved.to.runes).toEqual({ elemental: "fire" });
    expect(moved.to.name).toContain("Топор");
    expect(moved.to.name).not.toBe("Топор");
  });

  it("на себя перенести нельзя", () => {
    expect(transferRunes(sword, sword)).toBe(null);
  });

  it("без рун переносить нечего", () => {
    expect(transferRunes(axe, sword)).toBe(null);
  });

  it("оружейные руны на броню не переносятся", () => {
    const armor = item({ id: "ar", name: "Кольчуга", category: "armor" });
    expect(transferRunes(sword, armor)).toBe(null);
  });

  it("броня в брони переносится", () => {
    const from = item({
      id: "a1",
      name: "Кольчуга",
      category: "armor",
      runes: { resilient: "res1" },
    });
    const to = item({ id: "a2", name: "Латы", category: "armor" });
    expect(transferRunes(from, to)?.to.runes).toEqual({ resilient: "res1" });
  });
});

describe("выбор цели переноса", () => {
  const sword = item({ id: "sw", runes: { elemental: "fire" } });
  const all = [
    sword,
    item({ id: "ax", name: "Топор" }),
    item({ id: "ar", name: "Кольчуга", category: "armor" }),
    item({ id: "po", name: "Зелье", category: "potion" }),
  ];

  it("предлагаются только предметы той же категории, кроме исходного", () => {
    expect(transferTargets(sword, all).map((i) => i.id)).toEqual(["ax"]);
  });

  it("у предмета без рунных слотов целей нет", () => {
    const potion = all[3];
    expect(transferTargets(potion, all)).toEqual([]);
  });
});
