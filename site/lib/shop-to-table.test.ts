import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { shopData, shopCategoryLabels, type ShopCategory } from "@/lib/data";
import type { ItemCategory } from "@/lib/models";
import { itemCategoryEnum } from "@/lib/validation";

/**
 * Путь от витрины до боевого экрана.
 *
 * Магазин вырос со ста десяти позиций до двухсот шестидесяти пяти, и почти
 * ничего из нового до игры не доезжало. Сто тридцать одна позиция лежала в
 * одном разряде «Расходники» — яд, талисман, свиток, верёвка и мел одной
 * кучей. При покупке всё это сваливалось в инвентарное «прочее», а боевой
 * экран отбирал только зелья: тридцать девять талисманов, десять свитков и
 * пятьдесят два алхимических предмета в бою не показывались вовсе.
 *
 * Отсюда три проверки, и все три идут от конца к началу: от того, что игрок
 * должен увидеть, к тому, дают ли это данные.
 */

/** Разряды магазина, из которых вещь расходуют прямо в бою. */
const COMBAT_SHOP_CATEGORIES: ShopCategory[] = [
  "potion",
  "alchemical",
  "poison",
  "talisman",
  "scroll",
];

/** Разряды сумки, которые показывает боевой экран. */
const COMBAT_BAG_CATEGORIES: ItemCategory[] = [
  "potion",
  "alchemical",
  "talisman",
  "scroll",
];

function readSource(relative: string): string {
  return readFileSync(new URL(relative, import.meta.url), "utf-8");
}

/** Разбирает карту вида `ключ: "значение"` из исходника компонента. */
function parseMap(source: string, marker: string): Record<string, string> {
  const start = source.indexOf(marker);
  if (start < 0) return {};
  const body = source.slice(start, source.indexOf("};", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/^\s*"?([a-z-]+)"?:\s*"([a-z_-]+)",/gim)) {
    out[m[1]] = m[2];
  }
  return out;
}

describe("разряды магазина", () => {
  it("в каждом разряде есть предметы", () => {
    const empty = (Object.keys(shopCategoryLabels) as ShopCategory[]).filter(
      (cat) => !shopData.some((i) => i.category === cat),
    );
    expect(empty, "разряд есть, а товаров в нём нет").toEqual([]);
  });

  it("ни один разряд не съедает половину магазина", () => {
    // Именно это и случилось с «Расходниками»: 131 позиция из 265 в одной
    // куче, и фильтр по разряду перестал отвечать на вопрос покупателя.
    const half = shopData.length / 2;
    const bloated = (Object.keys(shopCategoryLabels) as ShopCategory[])
      .map((cat) => ({
        cat,
        n: shopData.filter((i) => i.category === cat).length,
      }))
      .filter((x) => x.n > half)
      .map((x) => `${x.cat}: ${x.n} из ${shopData.length}`);
    expect(bloated, "разряд разросся — пора делить").toEqual([]);
  });

  it("у каждого разряда есть подпись, значок, цвет и место в порядке", () => {
    const style = readSource("../components/shop-category-style.tsx");
    const cats = Object.keys(shopCategoryLabels) as ShopCategory[];
    for (const cat of cats) {
      const key = cat.includes("-") ? `"${cat}"` : cat;
      expect(style, `нет значка у «${cat}»`).toContain(`${key}:`);
    }
    const orderBlock = style.slice(style.indexOf("SHOP_CATEGORY_ORDER"));
    for (const cat of cats) {
      expect(orderBlock, `«${cat}» не попал в порядок витрины`).toContain(
        `"${cat}"`,
      );
    }
  });
});

describe("покупка доходит до сумки", () => {
  it("проверка входящих знает те же разряды, что и модель", () => {
    // На этом и споткнулась первая сборка: тип расширили, а zod-перечисление
    // рядом осталось прежним. Сервер молча отвергал предмет, кнопка
    // отрабатывала, тост ругался — и сумка оставалась пустой.
    const models = readSource("./models.ts");
    const declared = models
      .slice(
        models.indexOf("export type ItemCategory"),
        models.indexOf(";", models.indexOf("export type ItemCategory")),
      )
      .match(/"([a-z_]+)"/g)!
      .map((x) => x.replaceAll('"', ""));
    expect([...itemCategoryEnum.options].sort()).toEqual(declared.sort());
  });

  const button = readSource("../components/add-to-inventory-button.tsx");
  const mapping = parseMap(button, "const shopToInventoryCategory");

  it("каждый разряд магазина знает свой разряд сумки", () => {
    const missing = (Object.keys(shopCategoryLabels) as ShopCategory[]).filter(
      (cat) => !mapping[cat],
    );
    expect(missing, "разряд магазина некуда положить в сумку").toEqual([]);
  });

  it("расходуемое не сваливается в «прочее»", () => {
    // Ровно эта строка и прятала талисманы: `consumable: "other"`.
    const wrong = COMBAT_SHOP_CATEGORIES.filter(
      (cat) => mapping[cat] === "other",
    );
    expect(wrong, "покупка попадает в «прочее» и теряется").toEqual([]);
  });

  it("каждый значок покупки умеет нарисоваться в сумке", () => {
    // Имена значков едут из магазина строкой; чего нет в карте сумки,
    // рисуется коробкой — так яд выглядел как мешок.
    const icons = parseMap(button, "const shopToInventoryIcon");
    const renderer = readSource("../components/inventory-list.tsx");
    const known = renderer.slice(
      renderer.indexOf("function renderItemIcon"),
      renderer.indexOf("function renderItemIcon") + 900,
    );
    // `Package` — запасной значок самого отрисовщика (`?? <Package …>`),
    // поэтому он разрешается, хотя в карте его нет.
    const unknown = [...new Set(Object.values(icons))].filter(
      (name) => name !== "Package" && !known.includes(`${name}:`),
    );
    expect(unknown, "значок покупки не нарисуется в сумке").toEqual([]);
  });
});

describe("сумка доходит до боя", () => {
  const combat = readSource("../components/combat-consumables.tsx");

  it("боевой экран показывает всё расходуемое, а не одни зелья", () => {
    for (const cat of COMBAT_BAG_CATEGORIES) {
      expect(combat, `боевой экран не знает разряд «${cat}»`).toContain(
        `id: "${cat}"`,
      );
    }
  });

  it("каждый расходный разряд магазина доезжает до боевого экрана", () => {
    const button = readSource("../components/add-to-inventory-button.tsx");
    const mapping = parseMap(button, "const shopToInventoryCategory");
    const lost = COMBAT_SHOP_CATEGORIES.filter((cat) => {
      const bag = mapping[cat];
      return !bag || !COMBAT_BAG_CATEGORIES.includes(bag as ItemCategory);
    }).map((cat) => `${cat} → ${mapping[cat] ?? "никуда"}`);
    expect(lost, "купил, а в бою не видно").toEqual([]);
  });
});
