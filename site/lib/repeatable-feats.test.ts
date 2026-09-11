import { describe, it, expect } from "vitest";
import {
  baseFeatId,
  isRepeatable,
  nextFeatId,
  repeatableFeatIds,
  timesTaken,
} from "@/lib/repeatable-feats";

/**
 * Повторяемые черты.
 *
 * Мастер повышения выбрасывал из списка всё, что уже взято. Для обычной черты
 * это верно, а «Владение оружием» книга прямо разрешает брать не раз — и второе
 * взятие было невозможно: черта исчезала навсегда. Из-за этого и третья ступень
 * («одно продвинутое оружие по выбору») была недостижима в принципе.
 */
describe("какие черты повторяются", () => {
  it("владение бронёй и оружием — да", () => {
    expect(isRepeatable("armor-proficiency")).toBe(true);
    expect(isRepeatable("weapon-proficiency")).toBe(true);
  });

  it("многоязычность и уверенность — да", () => {
    expect(isRepeatable("multilingual")).toBe(true);
    expect(isRepeatable("assurance-skill")).toBe(true);
  });

  it("обычная черта — нет", () => {
    expect(isRepeatable("toughness")).toBe(false);
    expect(isRepeatable("fleet")).toBe(false);
  });

  it("список не пуст и собран из текстов", () => {
    const ids = repeatableFeatIds();
    expect(ids.length).toBeGreaterThanOrEqual(8);
    expect(ids).toContain("weapon-proficiency");
  });
});

describe("номера повторов", () => {
  it("суффикс снимается только цифровой", () => {
    expect(baseFeatId("weapon-proficiency-2")).toBe("weapon-proficiency");
    expect(baseFeatId("weapon-proficiency")).toBe("weapon-proficiency");
    // Дефис в самом имени трогать нельзя.
    expect(baseFeatId("nimble-elf-elf")).toBe("nimble-elf-elf");
  });

  it("считает взятия вместе с повторами", () => {
    const feats = ["toughness", "weapon-proficiency", "weapon-proficiency-2"];
    expect(timesTaken(feats, "weapon-proficiency")).toBe(2);
    expect(timesTaken(feats, "toughness")).toBe(1);
    expect(timesTaken(feats, "fleet")).toBe(0);
  });

  it("следующее взятие получает свой номер", () => {
    expect(nextFeatId([], "weapon-proficiency")).toBe("weapon-proficiency");
    expect(nextFeatId(["weapon-proficiency"], "weapon-proficiency")).toBe(
      "weapon-proficiency-2",
    );
    expect(
      nextFeatId(
        ["weapon-proficiency", "weapon-proficiency-2"],
        "weapon-proficiency",
      ),
    ).toBe("weapon-proficiency-3");
  });

  it("повтор не даёт одинаковых строк в списке", () => {
    let feats: string[] = [];
    for (let i = 0; i < 3; i++) {
      feats = [...feats, nextFeatId(feats, "weapon-proficiency")];
    }
    expect(new Set(feats).size).toBe(3);
  });
});
