import { describe, it, expect } from "vitest";
import type { InventoryItem } from "@/lib/models";
import type { StaffState, WandState } from "@/lib/spellcasting";
import {
  detectSourceKind,
  matchSpell,
  parseRank,
  magicSourcesFromInventory,
  reconcileStaves,
  reconcileWands,
  consumables,
  sourceSpellLabel,
} from "@/lib/magic-items";

function item(name: string, patch: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: patch.id ?? name,
    name,
    quantity: patch.quantity ?? 1,
    weight: 0,
    price: 0,
    description: "",
    category: "magic_item",
    icon: "Sparkles",
    equipSlot: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  };
}

describe("вид источника", () => {
  it("посох распознаётся", () => {
    expect(detectSourceKind("Посох огня")).toBe("staff");
  });

  it("жезл распознаётся", () => {
    expect(detectSourceKind("Жезл излечения")).toBe("wand");
  });

  it("свиток распознаётся", () => {
    expect(detectSourceKind("Свиток огненного шара")).toBe("scroll");
  });

  it("талисман распознаётся", () => {
    expect(detectSourceKind("Талисман совиного глаза")).toBe("talisman");
  });

  it("английские названия тоже подходят", () => {
    expect(detectSourceKind("Staff of Fire")).toBe("staff");
  });

  it("обычный предмет источником не считается", () => {
    expect(detectSourceKind("Длинный меч")).toBe(null);
  });

  it("слово внутри названия не срабатывает", () => {
    // «Дорожный посох» — это не источник по нашему правилу первого слова.
    expect(detectSourceKind("Дорожный посох")).toBe(null);
  });
});

describe("сопоставление с заклинанием", () => {
  it("находит заклинание в названии", () => {
    expect(matchSpell("Свиток огненного шара · Огненный шар")?.id).toBe(
      "fireball",
    );
  });

  it("возвращает null, если заклинание неизвестно", () => {
    expect(matchSpell("Посох неведомой ерунды")).toBe(null);
  });
});

describe("круг источника", () => {
  it("явное указание в названии важнее круга заклинания", () => {
    const spell = matchSpell("Свиток «Излечение» (4 круг)");
    expect(parseRank("Свиток «Излечение» (4 круг)", spell)).toBe(4);
  });

  it("склонение «3-го круга» тоже разбирается", () => {
    expect(parseRank("Жезл 3-го круга", null)).toBe(3);
  });

  it("без указания берётся круг заклинания", () => {
    const spell = matchSpell("Свиток Огненный шар");
    expect(parseRank("Свиток Огненный шар", spell)).toBe(3);
  });

  it("кантрип считается первым кругом", () => {
    const spell = matchSpell("Свиток Свет");
    expect(spell?.rank).toBe(0);
    expect(parseRank("Свиток Свет", spell)).toBe(1);
  });

  it("нераспознанное заклинание даёт первый круг", () => {
    expect(parseRank("Посох чего-то", null)).toBe(1);
  });
});

describe("источники из инвентаря", () => {
  const items = [
    item("Посох огня", { id: "s1" }),
    item("Жезл Излечение", { id: "w1" }),
    item("Свиток Огненный шар", { id: "sc1", quantity: 3 }),
    item("Длинный меч", { id: "sw", category: "weapon" }),
    item("Свиток Молния", { id: "sc0", quantity: 0 }),
  ];

  it("берутся только магические источники", () => {
    const found = magicSourcesFromInventory(items);
    expect(found.map((s) => s.id)).toEqual(["s1", "w1", "sc1"]);
  });

  it("количество переносится", () => {
    const scroll = magicSourcesFromInventory(items).find((s) => s.id === "sc1");
    expect(scroll?.quantity).toBe(3);
  });

  it("кончившиеся свитки не показываются", () => {
    expect(magicSourcesFromInventory(items).some((s) => s.id === "sc0")).toBe(
      false,
    );
  });

  it("одноразовые отделяются от многоразовых", () => {
    const only = consumables(magicSourcesFromInventory(items));
    expect(only.map((s) => s.kind)).toEqual(["scroll"]);
  });

  it("подпись источника — название заклинания", () => {
    const wand = magicSourcesFromInventory(items).find((s) => s.id === "w1")!;
    expect(sourceSpellLabel(wand)).toBe("Излечение");
  });
});

describe("состояние посохов и жезлов", () => {
  const sources = magicSourcesFromInventory([
    item("Посох огня", { id: "s1" }),
    item("Жезл Огненный шар", { id: "w1" }),
  ]);

  it("новый посох заводится пустым", () => {
    const staves = reconcileStaves([], sources);
    expect(staves).toEqual([
      { id: "s1", name: "Посох огня", charges: 0, maxCharges: 0 },
    ]);
  });

  it("заряды сохранившегося посоха не теряются", () => {
    const saved: StaffState[] = [
      { id: "s1", name: "Посох огня", charges: 4, maxCharges: 6 },
    ];
    expect(reconcileStaves(saved, sources)[0].charges).toBe(4);
  });

  it("исчезнувший из инвентаря посох забывается", () => {
    const saved: StaffState[] = [
      { id: "gone", name: "Проданный посох", charges: 3, maxCharges: 3 },
    ];
    expect(reconcileStaves(saved, sources).map((s) => s.id)).toEqual(["s1"]);
  });

  it("круг жезла берётся из названия, расход за день сохраняется", () => {
    const saved: WandState[] = [
      { id: "w1", name: "Жезл Огненный шар", spellRank: 1, usedToday: true },
    ];
    const wands = reconcileWands(saved, sources);
    expect(wands[0].spellRank).toBe(3);
    expect(wands[0].usedToday).toBe(true);
  });
});
