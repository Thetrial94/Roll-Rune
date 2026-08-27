/**
 * Источники заклинаний, лежащие в инвентаре: посохи, жезлы, свитки, талисманы.
 *
 * Предметы хранятся в общем инвентаре, поэтому экран магии не заводит для них
 * отдельной сущности, а распознаёт их по названию: первое слово задаёт вид
 * источника, а остаток названия сопоставляется со списком заклинаний.
 *
 * Модуль чистый: ни localStorage, ни сети — только разбор и сборка.
 */

import type { InventoryItem } from "@/lib/models";
import { SPELLS, findSpell, type Spell } from "@/lib/magic-spells";
import type { StaffState, WandState } from "@/lib/spellcasting";

export type MagicSourceKind = "staff" | "wand" | "scroll" | "talisman";

export const SOURCE_LABEL: Record<MagicSourceKind, string> = {
  staff: "Посох",
  wand: "Жезл",
  scroll: "Свиток",
  talisman: "Талисман",
};

/** Как источник расходуется — влияет на подписи и на поведение кнопки. */
export const SOURCE_HINT: Record<MagicSourceKind, string> = {
  staff:
    "Заряды восполняются при ежедневной подготовке: их столько, каков ваш высший круг.",
  wand: "Одно использование в день. Восстанавливается при ежедневной подготовке.",
  scroll: "Одноразовый: после применения списывается из инвентаря.",
  talisman: "Одноразовый: после применения списывается из инвентаря.",
};

const KIND_WORDS: Array<{ kind: MagicSourceKind; words: string[] }> = [
  { kind: "staff", words: ["посох", "staff"] },
  { kind: "wand", words: ["жезл", "палочка", "wand"] },
  { kind: "scroll", words: ["свиток", "scroll"] },
  { kind: "talisman", words: ["талисман", "talisman"] },
];

/** Вид источника по названию предмета (по первому значащему слову). */
export function detectSourceKind(name: string): MagicSourceKind | null {
  const lower = name.trim().toLowerCase();
  for (const { kind, words } of KIND_WORDS) {
    for (const w of words) {
      if (
        lower === w ||
        lower.startsWith(w + " ") ||
        lower.startsWith(w + ",")
      ) {
        return kind;
      }
    }
  }
  return null;
}

/**
 * Заклинание внутри названия предмета. Сначала пробуем самые длинные названия,
 * чтобы «Лечение серьёзных ран» не срезалось до «Лечение».
 */
export function matchSpell(name: string): Spell | null {
  const lower = name.toLowerCase();
  const sorted = [...SPELLS].sort((a, b) => b.name.length - a.name.length);
  for (const spell of sorted) {
    if (lower.includes(spell.name.toLowerCase())) return spell;
  }
  return null;
}

/**
 * Круг, на котором предмет творит заклинание. Явное указание в названии
 * («(3 круг)», «3 круга», «3-го круга») важнее круга самого заклинания.
 */
export function parseRank(name: string, spell: Spell | null): number {
  const explicit = name.match(/(\d{1,2})\s*(?:-?[а-я]{1,2})?\s*круг/i);
  if (explicit) {
    const rank = Number(explicit[1]);
    if (rank >= 1 && rank <= 10) return rank;
  }
  return spell ? Math.max(1, spell.rank) : 1;
}

export interface MagicSource {
  /** id предмета инвентаря — он же ключ состояния источника. */
  id: string;
  kind: MagicSourceKind;
  /** Название предмета как оно записано в инвентаре. */
  itemName: string;
  spellId: string | null;
  spellName: string | null;
  rank: number;
  quantity: number;
}

/** Все источники заклинаний, которые лежат в инвентаре персонажа. */
export function magicSourcesFromInventory(
  items: InventoryItem[],
): MagicSource[] {
  const sources: MagicSource[] = [];
  for (const item of items) {
    const kind = detectSourceKind(item.name);
    if (!kind) continue;
    if (item.quantity <= 0) continue;
    const spell = matchSpell(item.name);
    sources.push({
      id: item.id,
      kind,
      itemName: item.name,
      spellId: spell?.id ?? null,
      spellName: spell?.name ?? null,
      rank: parseRank(item.name, spell),
      quantity: item.quantity,
    });
  }
  return sources;
}

/** Название заклинания источника для показа (или сам предмет, если не распознали). */
export function sourceSpellLabel(source: MagicSource): string {
  if (source.spellName) return source.spellName;
  const known = source.spellId ? findSpell(source.spellId) : null;
  return known?.name ?? "заклинание не распознано";
}

/* ------------------------------------------------------------------ */
/* Состояние посохов и жезлов                                          */
/* ------------------------------------------------------------------ */

/**
 * Приводит сохранённое состояние посохов к тому, что реально лежит в инвентаре:
 * пропавшие предметы забываются, новые заводятся с нулём зарядов (заряды
 * появляются при ежедневной подготовке).
 */
export function reconcileStaves(
  saved: StaffState[],
  sources: MagicSource[],
): StaffState[] {
  return sources
    .filter((s) => s.kind === "staff")
    .map((s) => {
      const old = saved.find((x) => x.id === s.id);
      return old
        ? { ...old, name: s.itemName }
        : { id: s.id, name: s.itemName, charges: 0, maxCharges: 0 };
    });
}

/** То же для жезлов: круг берётся из названия, расход за день сохраняется. */
export function reconcileWands(
  saved: WandState[],
  sources: MagicSource[],
): WandState[] {
  return sources
    .filter((s) => s.kind === "wand")
    .map((s) => {
      const old = saved.find((x) => x.id === s.id);
      return {
        id: s.id,
        name: s.itemName,
        spellRank: s.rank,
        usedToday: old?.usedToday ?? false,
      };
    });
}

/** Одноразовые источники: свитки и талисманы. */
export function consumables(sources: MagicSource[]): MagicSource[] {
  return sources.filter((s) => s.kind === "scroll" || s.kind === "talisman");
}
