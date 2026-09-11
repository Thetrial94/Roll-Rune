/**
 * Печатный набор: лист, который кладут на стол и черкают карандашом.
 *
 * Это не второй экспорт листа персонажа — тот уже есть и печатает всё
 * подряд. Здесь только расходуемое: то, что за игру меняется по несколько раз
 * и что за столом удобнее вычёркивать, а не листать в телефоне. Поэтому
 * характеристик, навыков и описаний тут нет вовсе, зато хиты нарисованы
 * клетками, а ячейки заклинаний — кружками.
 *
 * Рисование отделено от jsPDF: `buildPrintKit` считает, что и где должно
 * оказаться, и покрыто тестами, а `exportPrintKit` только переносит это на
 * страницу.
 */

import type { InventoryItem, Pf2eCharacter } from "@/lib/models";
import { CONDITION_DEFS, dyingThreshold } from "@/lib/character-conditions";
import { formatAncestry } from "@/lib/ancestries";

export interface BoxRow {
  /** Подпись слева от ряда клеток. */
  label: string;
  /** Сколько клеток нарисовать. */
  boxes: number;
  /** Клетки крупнее и с кружком вместо квадрата — для очков, а не хитов. */
  shape: "square" | "circle";
  /** Пояснение мелким шрифтом под рядом. */
  hint?: string;
}

export interface PrintKit {
  title: string;
  subtitle: string;
  /** Хиты, очки героя, фокус, ячейки заклинаний — всё, что тратится. */
  resources: BoxRow[];
  /** Состояния с местом под значение. */
  conditions: string[];
  /** Расходники из инвентаря: название и количество. */
  consumables: { name: string; quantity: number }[];
  /** Удары: название и бонус. */
  strikes: { name: string; bonus: string; damage: string }[];
}

/** Сколько клеток рисовать под хиты: по одной на хит, но не бесконечно. */
export const MAX_HP_BOXES = 200;

const GENDER_LABEL: Record<string, string> = {
  male: "муж.",
  female: "жен.",
};

export function buildPrintKit(
  character: Pf2eCharacter,
  items: InventoryItem[] = []
): PrintKit {
  const resources: BoxRow[] = [];

  const hpMax = Math.max(0, character.hpMax ?? 0);
  resources.push({
    label: "Хиты",
    boxes: Math.min(hpMax, MAX_HP_BOXES),
    shape: "square",
    hint:
      hpMax > MAX_HP_BOXES
        ? `Всего ${hpMax}; нарисованы первые ${MAX_HP_BOXES}`
        : `Всего ${hpMax}`,
  });

  const deathAt = dyingThreshold(character.feats, 0);
  resources.push({
    label: "Умирает",
    boxes: deathAt,
    shape: "circle",
    hint: `Смерть при ${deathAt}`,
  });
  resources.push({ label: "Ранен", boxes: 4, shape: "circle" });
  resources.push({
    label: "Очки героя",
    boxes: 3,
    shape: "circle",
    hint: "На день выдаётся 1",
  });

  const focusCount = (character.focuses ?? []).length;
  if (focusCount > 0) {
    resources.push({
      label: "Фокус",
      boxes: Math.min(3, Math.max(1, focusCount)),
      shape: "circle",
      hint: "Восстанавливается за 10 минут сосредоточения",
    });
  }

  for (const [rank, count] of Object.entries(character.spellSlots ?? {})
    .map(([r, c]) => [Number(r), Number(c)] as const)
    .filter(([, c]) => c > 0)
    .sort((a, b) => a[0] - b[0])) {
    resources.push({
      label: `Ячейки ${rank} круга`,
      boxes: count,
      shape: "circle",
    });
  }

  // Расходники: то, что кончается за игру. Броня, оружие и монеты сюда не
  // идут — их не вычёркивают по одной штуке.
  //
  // Раньше здесь стояла оговорка «магазинные расходники приходят категорией
  // „прочее“»: у сумки не было разрядов под талисман, свиток и алхимию. Теперь
  // они есть, и отбор идёт по разряду, а не по обходному признаку.
  const SPENT_ON_USE: InventoryItem["category"][] = [
    "potion",
    "alchemical",
    "talisman",
    "scroll",
  ];
  const consumables = items
    .filter(
      (i) =>
        i.quantity > 0 &&
        (SPENT_ON_USE.includes(i.category) ||
          // Снаряжение попадает на лист, только если его больше одного:
          // верёвку и палатку по штуке вычёркивать незачем, а факелы и
          // стрелы кончаются за игру.
          ((i.category === "gear" || i.category === "other") &&
            i.quantity > 1)) &&
        !i.isCoins
    )
    .map((i) => ({ name: i.name, quantity: i.quantity }));

  // Список атак приходит с экрана дополненным пустыми строками — их рисует
  // редактор листа, чтобы было куда вписать новое оружие. На бумаге пустые
  // строки не нужны. Безоружный удар при этом попадает и в ближний список, и
  // в дальний (его можно метать), поэтому одинаковые строки схлопываем.
  const seen = new Set<string>();
  const strikes: { name: string; bonus: string; damage: string }[] = [];
  for (const a of [
    ...(character.meleeAttacks ?? []),
    ...(character.rangedAttacks ?? []),
  ]) {
    if (!a.name || !a.name.trim()) continue;
    const row = {
      name: a.name,
      bonus: a.bonus >= 0 ? `+${a.bonus}` : String(a.bonus),
      damage: a.damage,
    };
    const key = `${row.name}|${row.bonus}|${row.damage}`;
    if (seen.has(key)) continue;
    seen.add(key);
    strikes.push(row);
  }

  return {
    title: character.name || "Персонаж",
    // Народ и наследие разбираем тем же правилом, что и лист: у персонажа,
    // заведённого до их разделения, в поле народа лежит наследие.
    subtitle: [
      formatAncestry(character),
      character.gender ? GENDER_LABEL[character.gender] : "",
      character.characterClass,
      `${character.level} ур.`,
    ]
      .filter(Boolean)
      .join(" · "),
    resources,
    conditions: CONDITION_DEFS.map((c) =>
      c.valued ? `${c.name} __` : c.name
    ),
    consumables,
    strikes,
  };
}
