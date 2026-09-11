import { describe, it, expect } from "vitest";
import {
  canReconfigure,
  reconfigurableSlots,
  reconfigure,
} from "@/lib/inventor-reconfigure";

/**
 * «Перенастройка» изобретателя.
 *
 * Особенность была описана словами и только: выбранная на повышении
 * модификация оставалась с персонажем навсегда, потому что менять её было
 * негде. Правило простое — «заменяете одну модификацию инновации на другую
 * того же ранга», — и всё, что здесь проверяется, это что ранг не смешивается,
 * а чужая модификация не проходит.
 */

/** Изобретатель, построивший силовую броню и взявший «Ускорители». */
const ARMOR_INVENTOR = {
  "inventor-innovation": "innovation-armor",
  "inventor-armor-form": "armor-power",
  "inventor-modification": "mod-speed-boosters",
  "inventor-modification-breakthrough": "mod-dense-plating",
};

describe("кому доступна перенастройка", () => {
  it("изобретателю с третьего уровня", () => {
    expect(canReconfigure("Изобретатель", 3)).toBe(true);
    expect(canReconfigure("изобретатель", 10)).toBe(true);
  });

  it("на втором уровне ещё нет", () => {
    expect(canReconfigure("Изобретатель", 2)).toBe(false);
  });

  it("другому классу — никогда", () => {
    expect(canReconfigure("Воин", 20)).toBe(false);
  });
});

describe("что можно перенастроить", () => {
  it("без сделанного выбора менять нечего", () => {
    expect(reconfigurableSlots({}).length).toBe(0);
    expect(reconfigurableSlots(null).length).toBe(0);
  });

  it("показываются оба взятых ранга", () => {
    const slots = reconfigurableSlots(ARMOR_INVENTOR);
    expect(slots.map((s) => s.key).sort()).toEqual([
      "inventor-modification",
      "inventor-modification-breakthrough",
    ]);
  });

  it("нынешняя модификация названа, и её нет среди замен", () => {
    const slot = reconfigurableSlots(ARMOR_INVENTOR).find(
      (s) => s.key === "inventor-modification",
    )!;
    expect(slot.current.id).toBe("mod-speed-boosters");
    expect(slot.alternatives.some((o) => o.id === "mod-speed-boosters")).toBe(
      false,
    );
    expect(slot.alternatives.length).toBeGreaterThan(0);
  });

  it("ранги не смешиваются: прорывное не предлагают вместо начального", () => {
    const slot = reconfigurableSlots(ARMOR_INVENTOR).find(
      (s) => s.key === "inventor-modification",
    )!;
    expect(slot.alternatives.some((o) => o.id === "mod-dense-plating")).toBe(
      false,
    );
  });

  it("построившему броню не предлагают модификации оружия", () => {
    const slot = reconfigurableSlots(ARMOR_INVENTOR).find(
      (s) => s.key === "inventor-modification",
    )!;
    // Все предложенные варианты обязаны быть доступны этой инновации.
    const weaponish = slot.alternatives.filter((o) => {
      const req = o.requires;
      if (!req) return false;
      const list = Array.isArray(req) ? req : [req];
      return list.every(
        (r) =>
          r.key === "inventor-innovation" &&
          !r.options.includes("innovation-armor"),
      );
    });
    expect(weaponish, "предложена чужая модификация").toEqual([]);
  });
});

describe("замена модификации", () => {
  it("меняет выбор на другой того же ранга", () => {
    const slot = reconfigurableSlots(ARMOR_INVENTOR).find(
      (s) => s.key === "inventor-modification",
    )!;
    const target = slot.alternatives[0].id;
    const after = reconfigure(ARMOR_INVENTOR, "inventor-modification", target);
    expect(after["inventor-modification"]).toBe(target);
    // Остальные выборы не тронуты.
    expect(after["inventor-modification-breakthrough"]).toBe(
      "mod-dense-plating",
    );
    expect(after["inventor-innovation"]).toBe("innovation-armor");
  });

  it("на модификацию другого ранга не меняет", () => {
    const after = reconfigure(
      ARMOR_INVENTOR,
      "inventor-modification",
      "mod-dense-plating",
    );
    expect(after["inventor-modification"]).toBe("mod-speed-boosters");
  });

  it("несуществующий вариант не проходит", () => {
    const after = reconfigure(
      ARMOR_INVENTOR,
      "inventor-modification",
      "нет-такой",
    );
    expect(after["inventor-modification"]).toBe("mod-speed-boosters");
  });

  it("чужой ключ не трогается", () => {
    const after = reconfigure(
      ARMOR_INVENTOR,
      "cleric-doctrine",
      "doctrine-warpriest",
    );
    expect(after["cleric-doctrine"]).toBeUndefined();
  });
});
