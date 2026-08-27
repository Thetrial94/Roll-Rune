import { describe, it, expect } from "vitest";
import {
  captureSet,
  planChanges,
  missingCount,
  describeSet,
  saveSet,
  normalizeGearSets,
  emptyGearSets,
  GEAR_SET_KEYS,
  GEAR_SET_LABEL,
} from "@/lib/gear-sets";
import type { InventoryItem } from "@/lib/models";

function item(patch: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "i1",
    name: "Длинный меч",
    quantity: 1,
    weight: 1,
    price: 100,
    description: "",
    category: "weapon",
    icon: "Sword",
    equipSlot: "melee",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  } as InventoryItem;
}

const NOW = "2026-02-02T00:00:00.000Z";

describe("снимок раскладки", () => {
  it("состояния предметов запоминаются", () => {
    const set = captureSet(
      [item({ id: "a", state: "HELD" }), item({ id: "b", state: "STOWED" })],
      NOW,
    );
    expect(set.states).toEqual({ a: "HELD", b: "STOWED" });
    expect(set.savedAt).toBe(NOW);
  });

  it("состояние выводится из слота, если не задано явно", () => {
    const set = captureSet(
      [item({ id: "a" }), item({ id: "b", equipSlot: "armor" })],
      NOW,
    );
    expect(set.states).toEqual({ a: "HELD", b: "WORN" });
  });

  it("сводка считает надетое и то, что в руках", () => {
    const set = captureSet(
      [
        item({ id: "a", state: "HELD" }),
        item({ id: "b", state: "WORN" }),
        item({ id: "c", state: "STOWED" }),
      ],
      NOW,
    );
    expect(describeSet(set)).toBe("в руках 1, надето 1");
    expect(describeSet(undefined)).toBe("не сохранён");
  });
});

describe("возвращение набора", () => {
  const set = captureSet(
    [
      item({ id: "a", state: "HELD" }),
      item({ id: "b", state: "STOWED" }),
      item({ id: "c", state: "WORN" }),
    ],
    NOW,
  );

  it("меняется только то, что разошлось", () => {
    const changes = planChanges(
      [
        item({ id: "a", state: "STOWED" }),
        item({ id: "b", state: "STOWED" }),
        item({ id: "c", state: "WORN" }),
      ],
      set,
    );
    expect(changes).toHaveLength(1);
    expect(changes[0].item.id).toBe("a");
    expect(changes[0].state).toBe("HELD");
  });

  it("предметы, купленные позже, набор не трогает", () => {
    const changes = planChanges(
      [item({ id: "new", state: "STOWED" })],
      set,
    );
    expect(changes).toEqual([]);
  });

  it("пропавшие предметы считаются отдельно", () => {
    expect(missingCount([item({ id: "a", state: "HELD" })], set)).toBe(2);
    expect(missingCount([], undefined)).toBe(0);
  });

  it("без набора менять нечего", () => {
    expect(planChanges([item()], undefined)).toEqual([]);
  });

  it("уже надетый набор изменений не даёт", () => {
    const same = planChanges(
      [
        item({ id: "a", state: "HELD" }),
        item({ id: "b", state: "STOWED" }),
        item({ id: "c", state: "WORN" }),
      ],
      set,
    );
    expect(same).toEqual([]);
  });
});

describe("хранение наборов", () => {
  it("набор кладётся под свой ключ", () => {
    const state = saveSet(emptyGearSets(), "battle", captureSet([item()], NOW));
    expect(state.battle?.states.i1).toBe("HELD");
    expect(state.travel).toBeUndefined();
  });

  it("мусор из хранилища не ломает разбор", () => {
    expect(normalizeGearSets(null)).toEqual({});
    expect(normalizeGearSets({ battle: { states: "нет" } })).toEqual({});
    expect(normalizeGearSets({ battle: { states: {} } })).toEqual({});
  });

  it("чужие состояния отбрасываются", () => {
    const parsed = normalizeGearSets({
      travel: { states: { a: "WORN", b: "ЧУШЬ" }, savedAt: NOW },
    });
    expect(parsed.travel?.states).toEqual({ a: "WORN" });
  });

  it("у обоих наборов есть подписи", () => {
    expect(GEAR_SET_KEYS).toHaveLength(2);
    expect(GEAR_SET_LABEL.travel).toBe("Походный");
    expect(GEAR_SET_LABEL.battle).toBe("Боевой");
  });
});
