/**
 * Построение сквозного поискового индекса из уже существующих наборов
 * данных: заклинания (spells-data), ритуалы (rituals), черты
 * (feats-data-extended), предметы
 * и бестиарий (data). Всё приводится к общей форме SearchEntry, которую
 * ждёт компонент SearchView.
 *
 * Модуль чистый (без обращения к window) — годится и для клиентского
 * импорта, и для офлайн-обработчика /api/search в local-api.
 */
import type { SearchEntry } from "@/components/search-view";
import { featKeysFor } from "@/lib/ancestries";
import { heritageToRaceName } from "@/lib/feats-data";
import { spellsByLevel, focusSpells, getClassTraditions } from "@/lib/spells-data";
import { RITUALS } from "@/lib/rituals";
import { allClassFeats, allRaceFeats } from "@/lib/feats-data-extended";
import { featTypeLabels, type Feat } from "@/lib/feats-data";
import {
  shopData,
  shopCategoryLabels,
  characterClassLabels,
  getAllEntries,
  type CharacterClass,
} from "@/lib/data";

export interface SearchCharacterContext {
  characterClass?: string;
  /** Народ; у персонажей, заведённых раньше, здесь может лежать наследие. */
  heritage?: string;
  versatileHeritage?: string;
  level?: number;
}

const TRADITION_RU: Record<string, string> = {
  arcane: "магическая",
  divine: "духовная",
  occult: "оккультная",
  primal: "первородная",
};

/** Русское название класса → английский ключ (для compatibleClasses/традиций). */
const CLASS_KEY_BY_RU: Record<string, CharacterClass> = Object.entries(
  characterClassLabels
).reduce((acc, [key, ru]) => {
  acc[ru] = key as CharacterClass;
  return acc;
}, {} as Record<string, CharacterClass>);

/** Разбор цены магазина ("1 зм", "9 см", "2 зм 5 см") в золото. */
export function parsePriceToGold(price: string): number {
  let gold = 0;
  const re = /(\d+)\s*(зм|см|мм)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(price)) !== null) {
    const value = parseInt(m[1], 10);
    if (m[2] === "зм") gold += value;
    else if (m[2] === "см") gold += value / 10;
    else gold += value / 100;
  }
  return gold;
}

function spellMeta(level: number, traditions: string[]): string {
  const rank = level === 0 ? "Заговор" : `${level} круг`;
  const tr = traditions.map((t) => TRADITION_RU[t] ?? t).join(", ");
  return tr ? `${rank} · ${tr}` : rank;
}

function featMine(feat: Feat, ctx?: SearchCharacterContext): boolean {
  if (!ctx || !ctx.characterClass) return true;
  if (feat.type === "general" || feat.type === "skill") return true;
  // У черты класс и народ записаны так же, как в наборах: класс в нижнем
  // регистре («следопыт»), народ ключом во множественном числе («люди»). В
  // персонаже — «Следопыт» и «Человек». Сравнение напрямую не совпадало
  // никогда, поэтому в поиске ни одна черта не помечалась как своя.
  const className = (ctx.characterClass ?? "").toLowerCase();
  if (feat.className && feat.className.toLowerCase() === className) return true;
  const raceKeys = featKeysFor(
    { heritage: ctx.heritage ?? "", versatileHeritage: ctx.versatileHeritage },
    heritageToRaceName,
  );
  if (feat.raceName && raceKeys.includes(feat.raceName.toLowerCase())) {
    return true;
  }
  return false;
}

/**
 * Собирает единый индекс. Если передан контекст персонажа, поле mine
 * проставляется по классу/наследию/традициям; без контекста — всё «моё».
 */
export function buildSearchIndex(
  ctx?: SearchCharacterContext
): SearchEntry[] {
  const entries: SearchEntry[] = [];

  const myTraditions =
    ctx && ctx.characterClass ? getClassTraditions(ctx.characterClass) : [];

  // --- Заклинания -----------------------------------------------------
  for (const [levelKey, list] of Object.entries(spellsByLevel)) {
    const level = Number(levelKey);
    for (const spell of list) {
      const mine =
        !ctx || myTraditions.length === 0
          ? true
          : spell.traditions.some((t) => myTraditions.includes(t));
      entries.push({
        id: `spell-${spell.name}`,
        kind: "spell",
        name: spell.name,
        meta: spellMeta(level, spell.traditions),
        mine,
        cost: 0,
        tag: level === 0 ? "загов." : `${level}`,
      });
    }
  }
  for (const fs of focusSpells) {
    entries.push({
      id: `focus-${fs.name}`,
      kind: "spell",
      name: fs.name,
      meta: "Фокус-заклинание",
      mine: true,
      cost: 0,
      tag: "фокус",
    });
  }

  // --- Черты ----------------------------------------------------------
  for (const feat of [...allClassFeats, ...allRaceFeats]) {
    entries.push({
      id: `feat-${feat.id}`,
      kind: "feat",
      name: feat.name,
      meta: `${featTypeLabels[feat.type] ?? "Черта"} · ${feat.level} ур.`,
      mine: featMine(feat, ctx),
      cost: 0,
      tag: `${feat.level} ур.`,
    });
  }

  // --- Ритуалы --------------------------------------------------------
  // Ритуал доступен не по классу, а по навыку, и заранее мы не знаем, до
  // какого ранга персонаж его прокачал. Поэтому «своё» здесь всегда true:
  // отсечь по классу означало бы спрятать от воина «Покаяние», которое ему
  // как раз доступно.
  for (const ritual of RITUALS) {
    entries.push({
      id: `ritual-${ritual.id}`,
      kind: "ritual",
      name: ritual.name,
      meta: `Ритуал ${ritual.rank} · ${ritual.primarySkills.join(" или ")}`,
      mine: true,
      cost: 0,
      tag: `${ritual.rank} круг`,
      href: "/rituals",
    });
  }

  // --- Предметы -------------------------------------------------------
  const myKey = ctx?.characterClass
    ? CLASS_KEY_BY_RU[ctx.characterClass]
    : undefined;
  for (const item of shopData) {
    const mine =
      !myKey || !item.compatibleClasses || item.compatibleClasses.length === 0
        ? true
        : item.compatibleClasses.includes(myKey);
    entries.push({
      id: `item-${item.slug}`,
      kind: "item",
      name: item.name,
      meta: `${shopCategoryLabels[item.category]} · ${item.price}`,
      mine,
      cost: parsePriceToGold(item.price),
      href: `/shop/${item.slug}`,
    });
  }

  // --- Бестиарий ------------------------------------------------------
  for (const entry of getAllEntries()) {
    if (entry.category !== "bestiary") continue;
    entries.push({
      id: `foe-${entry.slug}`,
      kind: "foe",
      name: entry.name,
      meta: entry.shortDescription || "Бестиарий",
      mine: true,
      cost: 0,
      href: `/world/bestiary/${entry.slug}`,
    });
  }

  return entries;
}
