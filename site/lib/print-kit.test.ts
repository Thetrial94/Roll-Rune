import { describe, it, expect } from "vitest";

import { buildPrintKit, MAX_HP_BOXES } from "./print-kit";
import type { InventoryItem, Pf2eCharacter } from "./models";

/** Набор читает немногое, поэтому заготовка короткая. */
function character(over: Partial<Pf2eCharacter> = {}): Pf2eCharacter {
  return {
    name: "Подопытный",
    heritage: "Человек",
    characterClass: "Воин",
    level: 1,
    hpMax: 10,
    feats: [],
    focuses: [],
    spellSlots: {},
    meleeAttacks: [],
    rangedAttacks: [],
    ...over,
  } as unknown as Pf2eCharacter;
}

function item(over: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "i1",
    name: "Зелье",
    quantity: 1,
    weight: 0,
    price: 0,
    description: "",
    category: "potion",
    icon: "FlaskConical",
    equipSlot: null,
    updatedAt: new Date().toISOString(),
    ...over,
  } as InventoryItem;
}

describe("печатный набор", () => {
  it("хиты рисуются клетками по одной на хит", () => {
    const kit = buildPrintKit(character({ hpMax: 42 }));
    const hp = kit.resources.find((r) => r.label === "Хиты");
    expect(hp?.boxes).toBe(42);
    expect(hp?.shape).toBe("square");
  });

  it("у очень живучего персонажа клеток не бесконечно", () => {
    const kit = buildPrintKit(character({ hpMax: 500 }));
    const hp = kit.resources.find((r) => r.label === "Хиты");
    expect(hp?.boxes).toBe(MAX_HP_BOXES);
    // Настоящее число всё равно должно быть видно.
    expect(hp?.hint).toContain("500");
  });

  it("предел умирания учитывает черту «Живучий»", () => {
    const plain = buildPrintKit(character());
    const tough = buildPrintKit(character({ feats: ["diehard"] }));
    expect(plain.resources.find((r) => r.label === "Умирает")?.boxes).toBe(4);
    expect(tough.resources.find((r) => r.label === "Умирает")?.boxes).toBe(5);
  });

  it("ячейки заклинаний идут кружками по кругам, по возрастанию", () => {
    const kit = buildPrintKit(
      character({ spellSlots: { "3": 2, "1": 4, "2": 3 } }),
    );
    const slots = kit.resources.filter((r) => r.label.startsWith("Ячейки"));
    expect(slots.map((s) => s.label)).toEqual([
      "Ячейки 1 круга",
      "Ячейки 2 круга",
      "Ячейки 3 круга",
    ]);
    expect(slots.map((s) => s.boxes)).toEqual([4, 3, 2]);
    expect(slots.every((s) => s.shape === "circle")).toBe(true);
  });

  it("пустые круги в набор не попадают", () => {
    const kit = buildPrintKit(character({ spellSlots: { "1": 0, "2": 2 } }));
    const slots = kit.resources.filter((r) => r.label.startsWith("Ячейки"));
    expect(slots).toHaveLength(1);
    expect(slots[0].label).toBe("Ячейки 2 круга");
  });

  it("в расходники идут зелья, а не оружие и броня", () => {
    const kit = buildPrintKit(character(), [
      item({ id: "a", name: "Зелье лечения", quantity: 3 }),
      item({ id: "b", name: "Длинный меч", category: "weapon", quantity: 1 }),
      item({ id: "c", name: "Кожаный доспех", category: "armor", quantity: 1 }),
      item({ id: "d", name: "Стрелы", category: "other", quantity: 20 }),
      item({ id: "e", name: "Верёвка", category: "other", quantity: 1 }),
      item({ id: "f", name: "Монеты", category: "other", quantity: 500, isCoins: true }),
    ]);
    const names = kit.consumables.map((c) => c.name);
    expect(names).toContain("Зелье лечения");
    expect(names).toContain("Стрелы");
    expect(names).not.toContain("Длинный меч");
    expect(names).not.toContain("Кожаный доспех");
    // Верёвка одна: вычёркивать по штуке нечего.
    expect(names).not.toContain("Верёвка");
    // Монеты считают числом, а не клетками.
    expect(names).not.toContain("Монеты");
  });

  it("удары собираются из ближнего и дальнего боя со знаком", () => {
    const kit = buildPrintKit(
      character({
        meleeAttacks: [
          { name: "Меч", bonus: 7, damage: "1к8+3", traits: "" },
        ],
        rangedAttacks: [{ name: "Лук", bonus: -1, damage: "1к6", traits: "" }],
      }),
    );
    expect(kit.strikes).toEqual([
      { name: "Меч", bonus: "+7", damage: "1к8+3" },
      { name: "Лук", bonus: "-1", damage: "1к6" },
    ]);
  });

  it("состояния со значением помечены местом под число", () => {
    const kit = buildPrintKit(character());
    expect(kit.conditions).toContain("Напуган __");
    expect(kit.conditions).toContain("Слеп");
    expect(kit.conditions.length).toBeGreaterThan(15);
  });

  it("подпись собирает народ, наследие, класс и уровень", () => {
    const kit = buildPrintKit(
      character({
        name: "Ксандр",
        heritage: "Человек",
        versatileHeritage: "Полуэльф",
        characterClass: "Следопыт",
        level: 5,
      }),
    );
    expect(kit.title).toBe("Ксандр");
    // Подпись собирается тем же formatAncestry, что и на листе, — наследие
    // там со строчной буквы, чтобы «Человек · полуэльф» читалось как одно
    // целое, а не как два имени.
    expect(kit.subtitle).toBe("Человек · полуэльф · Следопыт · 5 ур.");
  });

  it("набор строится и для пустого персонажа", () => {
    expect(() => buildPrintKit(character())).not.toThrow();
  });
});

describe("удары на бумаге", () => {
  it("пустые строки редактора не печатаются", () => {
    // API дополняет список пустыми слотами, чтобы на экране было куда вписать
    // новое оружие. На листе они выглядели бы как «  +0  ».
    const kit = buildPrintKit(
      character({
        meleeAttacks: [
          { name: "Булава", bonus: 9, damage: "1к6+1", traits: "" },
          { name: "", bonus: 0, damage: "", traits: "" },
          { name: "", bonus: 0, damage: "", traits: "" },
        ],
        rangedAttacks: [{ name: "", bonus: 0, damage: "", traits: "" }],
      }),
    );
    expect(kit.strikes).toHaveLength(1);
    expect(kit.strikes[0].name).toBe("Булава");
  });

  it("безоружный удар не печатается дважды", () => {
    // Кулак в оба списка больше не попадает — метать его нельзя, и дальняя
    // атака без оружия теперь пустая (см. lib/combat-strikes.test.ts). Но лист
    // можно завести руками, и повтор одного удара в двух списках остаётся
    // возможным: сведение по имени здесь на этот случай.
    const fist = { name: "Кулак", bonus: 8, damage: "1к4+1", traits: "" };
    const kit = buildPrintKit(
      character({ meleeAttacks: [fist], rangedAttacks: [{ ...fist }] }),
    );
    expect(kit.strikes).toHaveLength(1);
  });
});

describe("подпись печатного набора", () => {
  it("персонаж, заведённый до разделения народов, читается верно", () => {
    // В поле народа лежит наследие: разобрать его должен тот же splitAncestry,
    // что и на листе, иначе в наборе народом значилось бы «Полуэльф».
    const kit = buildPrintKit(
      character({ heritage: "Полуэльф", characterClass: "Бард", level: 2 }),
    );
    expect(kit.subtitle).toContain("Человек · полуэльф");
  });

  it("пол попадает в подпись, когда указан", () => {
    const kit = buildPrintKit(character({ gender: "female" }));
    expect(kit.subtitle).toContain("жен.");
    expect(buildPrintKit(character()).subtitle).not.toContain("жен.");
  });
});
