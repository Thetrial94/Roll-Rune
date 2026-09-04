import { describe, expect, it } from "vitest";
import { shopData } from "@/lib/data";
import { findArmor } from "@/lib/pf2e-armor";
import { findShield } from "@/lib/pf2e-shields";
import { findWeapon } from "@/lib/pf2e-weapons";

/**
 * Числа брони и щитов живут в двух местах: в таблице, по которой считаются КД
 * и штрафы, и в описании карточки магазина, которое игрок читает глазами.
 * Расхождение означает, что одно из двух врёт — и заметить это можно только
 * сравнив их между собой.
 *
 * Так уже находилось: у кожаного доспеха в карточке стоял нулевой штраф
 * проверки вместо −1, а штрафы скорости были записаны в метрах, хотя всё
 * остальное приложение считает в футах.
 */
const num = (text: string, pattern: RegExp): number | null => {
  const m = text.match(pattern);
  return m ? Number(m[1]) : null;
};

const armorCards = shopData.filter(
  (i) => i.category === "armor" && i.description.includes("Бонус к КД"),
);

describe("карточки брони против таблицы расчёта", () => {
  it("карточки брони вообще есть", () => {
    expect(armorCards.length).toBeGreaterThanOrEqual(10);
  });

  it("числа в карточке совпадают с таблицей", () => {
    const mismatches: string[] = [];
    for (const item of armorCards) {
      const armor = findArmor(item.name);
      if (!armor) continue; // щиты проверяются отдельно
      const d = item.description;
      const pairs: [string, number | null, number][] = [
        ["КД", num(d, /Бонус к КД:\s*\+?(\d+)/), armor.acBonus],
        [
          "предел Ловкости",
          num(d, /Макс\. модификатор Ловкости:\s*\+?(\d+)/),
          armor.dexCap ?? -1,
        ],
        [
          "штраф проверки",
          num(d, /Штраф проверки:\s*[−-]?(\d+)/),
          armor.checkPenalty,
        ],
        [
          "штраф скорости",
          num(d, /Штраф скорости:\s*[−-]?(\d+)/),
          armor.speedPenalty,
        ],
        ["Сила", num(d, /Требуемая Сила:\s*(\d+)/), armor.strength],
      ];
      for (const [label, card, table] of pairs) {
        if (card !== null && card !== table) {
          mismatches.push(`${item.name} · ${label}: карточка ${card}, таблица ${table}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("штрафы скорости записаны в футах, а не в метрах", () => {
    // Лист персонажа считает скорость в футах; карточка в метрах заставляла
    // игрока переводить в уме.
    const metric = armorCards.filter((i) => /Штраф скорости:[^.]*м\./.test(i.description));
    expect(metric.map((i) => i.name)).toEqual([]);
  });

  it("щиты в карточках совпадают с таблицей щитов", () => {
    const mismatches: string[] = [];
    for (const item of shopData) {
      if (!item.description.includes("Твёрдость")) continue;
      const shield = findShield(item.name);
      if (!shield) {
        mismatches.push(`${item.name}: щита нет в таблице`);
        continue;
      }
      const d = item.description;
      const pairs: [string, number | null, number][] = [
        ["твёрдость", num(d, /Твёрдость:\s*(\d+)/), shield.hardness],
        ["ОЗ", num(d, /ОЗ:\s*(\d+)/), shield.hp],
        ["порог поломки", num(d, /Порог поломки:\s*(\d+)/), shield.brokenThreshold],
      ];
      for (const [label, card, table] of pairs) {
        if (card !== null && card !== table) {
          mismatches.push(`${item.name} · ${label}: карточка ${card}, таблица ${table}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});

describe("карточки оружия против таблицы оружия", () => {
  it("кости урона в карточке совпадают с таблицей", () => {
    // Таблица оружия уходит в расчёт атак, карточка — в глаза игроку. Так
    // нашлось, что секира считалась как боевой топор (1к8 вместо 1к12), а
    // кавалерийское копьё и тяжёлый цеп подбирались по обрывкам названия
    // («копьё», «цеп») и получали чужие числа.
    const mismatches: string[] = [];
    for (const item of shopData) {
      if (item.category !== "weapon") continue;
      const dice = item.description.match(/Урон:\s*(\d+к\d+)/);
      if (!dice) continue;
      const weapon = findWeapon(item.name);
      if (!weapon) continue;
      if (weapon.damageDice !== dice[1]) {
        mismatches.push(
          `${item.name}: карточка ${dice[1]}, таблица ${weapon.damageDice} (${weapon.name})`,
        );
      }
    }
    expect(mismatches).toEqual([]);
  });
});
