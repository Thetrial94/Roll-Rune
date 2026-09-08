/**
 * Повышения и недостатки характеристик от происхождения (Core Rulebook, Legacy).
 *
 * На первом уровне характеристики растут из четырёх источников: происхождение,
 * предыстория, класс и четыре свободных повышения. Здесь описан только первый.
 *
 * У большинства народов это ДВА фиксированных повышения в названные
 * характеристики плюс ОДНО свободное, и один недостаток (−2). Исключение —
 * человек: у него два свободных повышения и недостатка нет.
 *
 * Повышение и недостаток на первом уровне меняют характеристику на ±2
 * (правило «до 18 по +2» применяется к последующим уровням, а стартовые
 * значения считаются от 10).
 */

export interface AncestryBoosts {
  /** Ключи характеристик, которые повышаются обязательно. */
  fixed: string[];
  /** Сколько повышений игрок выбирает сам. */
  free: number;
  /** Характеристика, получающая −2, или null, если недостатка нет. */
  flaw: string | null;
}

const HUMANLIKE: AncestryBoosts = { fixed: [], free: 2, flaw: null };

/**
 * Ключи совпадают с `ancestryHpByHeritage`: нижний регистр, единственное число.
 *
 * Полуэльф и полуорк в правилах — наследия человека, поэтому повышения у них
 * человеческие. Аасимар и тифлинг в правилах вообще не отдельные народы, а
 * «универсальные наследия», которые накладываются поверх другого происхождения
 * и своих повышений не дают вовсе; пока они заведены как народы, им дан
 * человеческий набор, чтобы персонаж не оставался без повышений. Это упрощение
 * в пользу игрока: аазимар-дварф по книге получил бы дварфийский набор.
 *
 * Числа сверены с книгой 8 сентября: девять народов сошлись один в один
 * (человек — CRB 54, эльф — 38, дварф — 34, полурослик — 50, гном — 42,
 * гоблин — 46, кобольд — APG 12, леший — Character Guide 52, кошка-человек —
 * APG 8). Недостатки (−2) в наборе есть — это legacy; в ремастере их убрали.
 */
export const ANCESTRY_BOOSTS: Record<string, AncestryBoosts> = {
  человек: HUMANLIKE,
  полуэльф: HUMANLIKE,
  полуорк: HUMANLIKE,
  аасимар: HUMANLIKE,
  тифлинг: HUMANLIKE,

  эльф: { fixed: ["dexterity", "intelligence"], free: 1, flaw: "constitution" },
  дварф: { fixed: ["constitution", "wisdom"], free: 1, flaw: "charisma" },
  полурослик: { fixed: ["dexterity", "wisdom"], free: 1, flaw: "strength" },
  гном: { fixed: ["constitution", "charisma"], free: 1, flaw: "strength" },
  гоблин: { fixed: ["dexterity", "charisma"], free: 1, flaw: "wisdom" },
  кобольд: { fixed: ["dexterity", "charisma"], free: 1, flaw: "constitution" },
  леший: { fixed: ["constitution", "wisdom"], free: 1, flaw: "intelligence" },
  "кошка-человек": {
    fixed: ["dexterity", "charisma"],
    free: 1,
    flaw: "wisdom",
  },
};

export function ancestryBoosts(heritage: string): AncestryBoosts {
  return ANCESTRY_BOOSTS[(heritage ?? "").toLowerCase()] ?? HUMANLIKE;
}

/**
 * Свободное повышение от происхождения нельзя вложить в характеристику, которая
 * уже повышена фиксированно этим же происхождением: два повышения из одного
 * набора всегда идут в разные характеристики.
 */
export function ancestryFreeOptions(
  heritage: string,
  abilityKeys: string[]
): string[] {
  const { fixed } = ancestryBoosts(heritage);
  return abilityKeys.filter((k) => !fixed.includes(k));
}
