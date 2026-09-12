import { describe, it, expect } from "vitest";
import { shopData } from "@/lib/data";
import {
  getShopEquipSlot,
  parsePriceToCopper,
  purchasePayload,
} from "@/lib/shop-purchase";
import type { EquipSlotType } from "@/lib/models";

/**
 * Гнёзда экипировки предлагают купить подходящее прямо из гнезда. Предложение
 * и покупка спрашивают об одном и том же — `getShopEquipSlot`, — и проверки
 * идут от гнезда назад: под каждое ли гнездо магазину есть что предложить.
 */

/** Гнёзда из `components/equipment-section.tsx`. */
const SLOT_TYPES: EquipSlotType[] = [
  "armor", "melee", "ranged", "amulet", "boots", "gloves", "belt", "hat", "ring",
];

describe("витрина под гнёзда экипировки", () => {
  it("под каждое гнездо магазину есть что предложить", () => {
    const empty = SLOT_TYPES.filter(
      (type) => !shopData.some((item) => getShopEquipSlot(item) === type),
    );
    expect(empty, "гнездо, под которое магазин ничего не предлагает").toEqual([]);
  });

  it("предложенное покупкой ложится в то же гнездо", () => {
    // Иначе гнездо «Сапоги» показывает сапоги, покупка кладёт их без гнезда,
    // и надеть купленное нельзя.
    const wrong = shopData
      .map((item) => ({ item, slot: getShopEquipSlot(item) }))
      .filter(({ slot }) => slot !== null)
      .filter(({ item, slot }) => purchasePayload(item).equipSlot !== slot)
      .map(({ item }) => item.slug);
    expect(wrong).toEqual([]);
  });

  it("цена всего надеваемого читается", () => {
    // Нулевая цена бывает и по книге: дубина и праща стоят ноль. Проверяем не
    // «дороже нуля», а «разбирается»: у нечитаемой цены разбор тоже даёт ноль,
    // и вещь за сто золотых ушла бы даром.
    const unreadable = shopData
      .filter((item) => getShopEquipSlot(item) !== null)
      .filter((item) => !/^[\d.]+\s*(зм|см|мм)$/.test(item.price))
      .map((item) => `${item.slug} (${item.price})`);
    expect(unreadable).toEqual([]);
  });

  it("дешёвое снаряжение по карману новичку", () => {
    // Пятнадцать золотых — стартовые деньги персонажа первого уровня.
    const affordable = shopData.filter(
      (item) =>
        getShopEquipSlot(item) !== null &&
        parsePriceToCopper(item.price) <= 15 * 100,
    );
    expect(affordable.length).toBeGreaterThan(20);
  });
});
