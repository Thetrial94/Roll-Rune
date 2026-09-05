/**
 * Состояния персонажа как данные, а не строка.
 *
 * Раньше на листе состояния были свободным текстом: «Ослаблен 2» ничего не
 * менял в числах, игрок держал поправку в голове. Здесь состояние — запись со
 * значением, а модуль считает, на что именно оно влияет.
 *
 * Логика чистая: на входе список состояний, на выходе поправки к атакам, КД,
 * спасброскам, Восприятию и навыкам.
 */

import type { AbilityKey } from "@/lib/skills";
import { skillAbility } from "@/lib/skills";

export interface ConditionDef {
  key: string;
  name: string;
  /** Состояние со значением: «Ослаблен 2», «Напуган 1». */
  valued: boolean;
  /** Что делает — коротко, для подсказки на листе. */
  note: string;
}

/**
 * Набор состояний, которые встречаются за столом чаще всего. Те, что дают
 * числовую поправку, считаются; остальные показываются как напоминание.
 */
export const CONDITION_DEFS: ConditionDef[] = [
  { key: "frightened", name: "Напуган", valued: true, note: "−N ко всем проверкам и КС" },
  { key: "sickened", name: "Дурно", valued: true, note: "−N ко всем проверкам и КС" },
  { key: "enfeebled", name: "Ослаблен", valued: true, note: "−N к броскам от Силы и урону" },
  { key: "clumsy", name: "Неуклюжий", valued: true, note: "−N к броскам от Ловкости, КД и Реакции" },
  { key: "drained", name: "Истощён", valued: true, note: "−N к броскам от Телосложения и Стойкости" },
  { key: "stupefied", name: "Отупевший", valued: true, note: "−N к броскам от Инт, Мдр и Хар" },
  { key: "fatigued", name: "Утомлён", valued: false, note: "−1 к КД и спасброскам" },
  { key: "offGuard", name: "Застигнут врасплох", valued: false, note: "−2 к КД" },
  { key: "prone", name: "Лежит", valued: false, note: "−2 к броскам атаки, застигнут врасплох" },
  { key: "unconscious", name: "Без сознания", valued: false, note: "−4 к КД, Реакции и Восприятию" },
  { key: "dazzled", name: "Ослеплён вспышкой", valued: false, note: "Всё вокруг скрыто" },
  { key: "blinded", name: "Слеп", valued: false, note: "Провал проверок на зрение, всё скрыто" },
  { key: "deafened", name: "Глух", valued: false, note: "Провал проверок на слух" },
  { key: "grabbed", name: "Схвачен", valued: false, note: "Обездвижен, застигнут врасплох" },
  { key: "immobilized", name: "Обездвижен", valued: false, note: "Нельзя двигаться" },
  { key: "restrained", name: "Связан", valued: false, note: "Обездвижен, только Побег" },
  { key: "slowed", name: "Замедлен", valued: true, note: "На N действий меньше в ходу" },
  // «Ошеломлён» был в быстром списке мастера, но в словаре игрока
  // отсутствовал: мастер вешал его, а у игрока состояние не появлялось вовсе.
  { key: "stunned", name: "Ошеломлён", valued: true, note: "Теряет N действий, пока значение не исчерпается" },
  { key: "quickened", name: "Ускорен", valued: false, note: "Одно дополнительное действие" },
  { key: "wounded", name: "Ранен", valued: true, note: "Умирание начинается с более высокого значения" },
  { key: "dying", name: "Умирает", valued: true, note: "Смерть при пределе умирания (обычно 4)" },
  { key: "doomed", name: "Обречён", valued: true, note: "Смерть наступает раньше на N" },
];

/**
 * Состояния, значение которых живёт на листе персонажа, а не в столе.
 *
 * «Умирает» и «Ранен» — единственные два состояния, которые переживают бой и
 * попадают в лист, PDF и печатный набор. Раньше они существовали дважды:
 * числовые поля «Умирание» и «Ранен» на листе — и одноимённые состояния в
 * панели, каждое со своим хранилищем. Одно про другое не знало, и персонаж
 * мог быть при смерти на листе и здоровым в панели. Теперь значение одно —
 * то, что на листе, — а панель показывает его и меняет через лист.
 */
export const SHEET_CONDITION_KEYS = ["dying", "wounded"] as const;

export type SheetConditionKey = (typeof SHEET_CONDITION_KEYS)[number];

export function isSheetCondition(key: string): key is SheetConditionKey {
  return (SHEET_CONDITION_KEYS as readonly string[]).includes(key);
}

/** Значения с листа персонажа, из которых собираются эти два состояния. */
export interface SheetConditionValues {
  dying?: number;
  wounded?: number;
}

/** Состояния с листа: только те, чьё значение больше нуля. */
export function sheetConditions(
  sheet: SheetConditionValues | null | undefined
): ActiveCondition[] {
  if (!sheet) return [];
  const out: ActiveCondition[] = [];
  for (const key of SHEET_CONDITION_KEYS) {
    const value = Math.round(sheet[key] ?? 0);
    if (Number.isFinite(value) && value > 0) out.push({ key, value });
  }
  return out;
}

/**
 * Полный список состояний персонажа: временные из стола плюс те два, что
 * лежат на листе. Порядок сохраняется, лист идёт первым — «Умирает» важнее
 * всего остального, что может висеть на персонаже.
 */
export function mergeConditions(
  stored: ActiveCondition[],
  sheet: SheetConditionValues | null | undefined
): ActiveCondition[] {
  const fromSheet = sheetConditions(sheet);
  return [...fromSheet, ...stored.filter((c) => !isSheetCondition(c.key))];
}

export function findCondition(key: string): ConditionDef | undefined {
  return CONDITION_DEFS.find((c) => c.key === key);
}

export interface ActiveCondition {
  key: string;
  /** Значение состояния; у состояний без значения не используется. */
  value?: number;
}

export interface ConditionEffects {
  attackMelee: number;
  attackRanged: number;
  ac: number;
  fortitude: number;
  reflex: number;
  will: number;
  perception: number;
  /** Поправка к навыкам по характеристике, от которой навык бросается. */
  skills: Record<AbilityKey, number>;
  /** Что применилось — строка на каждое влияющее состояние. */
  notes: string[];
}

function emptyEffects(): ConditionEffects {
  return {
    attackMelee: 0,
    attackRanged: 0,
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    perception: 0,
    skills: {
      strength: 0,
      dexterity: 0,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
    },
    notes: [],
  };
}

/** Значение состояния: не меньше единицы у тех, где оно есть. */
export function conditionValue(condition: ActiveCondition): number {
  const def = findCondition(condition.key);
  if (!def?.valued) return 0;
  const value = Math.round(condition.value ?? 1);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

/** Подпись состояния для листа: «Ослаблен 2» или «Утомлён». */
export function conditionLabel(condition: ActiveCondition): string {
  const def = findCondition(condition.key);
  if (!def) return condition.key;
  return def.valued ? `${def.name} ${conditionValue(condition)}` : def.name;
}

/**
 * Итоговые поправки от набора состояний. Штрафы от разных состояний
 * складываются — по правилам это не бонусы, а штрафы разного происхождения.
 */
export function conditionEffects(
  conditions: ActiveCondition[]
): ConditionEffects {
  const fx = emptyEffects();

  const allChecks = (n: number) => {
    fx.attackMelee -= n;
    fx.attackRanged -= n;
    fx.fortitude -= n;
    fx.reflex -= n;
    fx.will -= n;
    fx.perception -= n;
    for (const key of Object.keys(fx.skills) as AbilityKey[]) {
      fx.skills[key] -= n;
    }
  };

  for (const condition of conditions) {
    const def = findCondition(condition.key);
    if (!def) continue;
    const n = conditionValue(condition);

    switch (def.key) {
      case "frightened":
      case "sickened":
        allChecks(n);
        fx.notes.push(`${conditionLabel(condition)}: −${n} ко всем проверкам`);
        break;
      case "enfeebled":
        fx.attackMelee -= n;
        fx.skills.strength -= n;
        fx.notes.push(`${conditionLabel(condition)}: −${n} к Силе`);
        break;
      case "clumsy":
        fx.attackRanged -= n;
        fx.ac -= n;
        fx.reflex -= n;
        fx.skills.dexterity -= n;
        fx.notes.push(`${conditionLabel(condition)}: −${n} к Ловкости`);
        break;
      case "drained":
        fx.fortitude -= n;
        fx.skills.constitution -= n;
        fx.notes.push(`${conditionLabel(condition)}: −${n} к Телосложению`);
        break;
      case "stupefied":
        fx.skills.intelligence -= n;
        fx.skills.wisdom -= n;
        fx.skills.charisma -= n;
        fx.will -= n;
        fx.perception -= n;
        fx.notes.push(`${conditionLabel(condition)}: −${n} к Инт, Мдр и Хар`);
        break;
      case "fatigued":
        fx.ac -= 1;
        fx.fortitude -= 1;
        fx.reflex -= 1;
        fx.will -= 1;
        fx.notes.push("Утомлён: −1 к КД и спасброскам");
        break;
      case "offGuard":
        fx.ac -= 2;
        fx.notes.push("Застигнут врасплох: −2 к КД");
        break;
      case "prone":
        fx.attackMelee -= 2;
        fx.attackRanged -= 2;
        fx.notes.push("Лежит: −2 к броскам атаки");
        break;
      case "unconscious":
        // Считается ниже, один раз: умирающий персонаж без сознания по
        // правилам, и раньше два состояния подряд давали −8 вместо −4.
        break;
      default:
        // Остальные состояния числа не меняют — они напоминание для игрока.
        break;
    }
  }

  /*
   * «Умирает» означает «без сознания» — это часть определения состояния, а не
   * отдельная галочка. Раньше умирающий персонаж считался бодрым: −4 к КД,
   * Реакции и Восприятию появлялись, только если игрок помнил добавить
   * «Без сознания» руками. Штраф применяется один раз, даже если висят оба.
   */
  const dying = conditions.find((c) => c.key === "dying");
  const unconscious =
    conditions.some((c) => c.key === "unconscious") ||
    (dying !== undefined && conditionValue(dying) > 0);
  if (unconscious) {
    fx.ac -= 4;
    fx.reflex -= 4;
    fx.perception -= 4;
    fx.notes.push(
      dying
        ? "Умирает — без сознания: −4 к КД, Реакции и Восприятию"
        : "Без сознания: −4 к КД, Реакции и Восприятию"
    );
  }

  return fx;
}

/** Поправка к конкретному навыку с учётом характеристики, от которой он идёт. */
export function skillPenalty(fx: ConditionEffects, skillName: string): number {
  const ability = skillAbility(skillName);
  return ability ? fx.skills[ability] : 0;
}

/** Добавляет состояние или поднимает его значение, если оно уже висит. */
export function addCondition(
  conditions: ActiveCondition[],
  key: string,
  value?: number
): ActiveCondition[] {
  const def = findCondition(key);
  if (!def) return conditions;
  const existing = conditions.find((c) => c.key === key);
  if (!existing) {
    return [...conditions, def.valued ? { key, value: value ?? 1 } : { key }];
  }
  if (!def.valued) return conditions;
  const next = value ?? conditionValue(existing) + 1;
  return conditions.map((c) =>
    c.key === key ? { key, value: Math.max(1, Math.round(next)) } : c
  );
}

/**
 * Снимает состояние: у состояний со значением сначала уменьшает его на
 * единицу, и только с единицы убирает совсем.
 */
export function removeCondition(
  conditions: ActiveCondition[],
  key: string,
  options: { whole?: boolean } = {}
): ActiveCondition[] {
  const def = findCondition(key);
  const existing = conditions.find((c) => c.key === key);
  if (!def || !existing) return conditions;
  if (options.whole || !def.valued || conditionValue(existing) <= 1) {
    return conditions.filter((c) => c.key !== key);
  }
  return conditions.map((c) =>
    c.key === key ? { key, value: conditionValue(existing) - 1 } : c
  );
}

/** Оставляет только известные состояния с разумными значениями. */
export function normalizeConditions(raw: unknown): ActiveCondition[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ActiveCondition[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const key = (item as ActiveCondition).key;
    if (typeof key !== "string") continue;
    const def = findCondition(key);
    if (!def || seen.has(key)) continue;
    // «Умирает» и «Ранен» живут на листе: в столе их значение когда-то
    // хранилось параллельно листу, и старые записи здесь отбрасываются.
    if (isSheetCondition(key)) continue;
    seen.add(key);
    out.push(
      def.valued
        ? { key, value: conditionValue(item as ActiveCondition) }
        : { key }
    );
  }
  return out;
}

/**
 * Предел умирания: значение состояния «Умирает», при котором персонаж гибнет.
 *
 * По умолчанию 4. Состояние «Обречён» снижает его на своё значение, а черта
 * «Живучий» (Diehard) поднимает до 5 — именно в этом её смысл. Раньше черта
 * была описана механикой первой редакции («не умираете, пока хиты не упадут до
 * минус уровень плюс четыре»), а предел был зашит в подпись состояния числом
 * 4 и ни от чего не зависел.
 */
export const BASE_DYING_THRESHOLD = 4;

export function dyingThreshold(
  feats: string[] | undefined,
  doomedValue = 0
): number {
  const diehard = (feats ?? []).some(
    (id) => id === "diehard" || id.startsWith("diehard-")
  );
  const base = BASE_DYING_THRESHOLD + (diehard ? 1 : 0);
  // Предел не опускается ниже единицы: при пределе 0 персонаж погибал бы, ещё
  // не начав умирать.
  return Math.max(1, base - Math.max(0, doomedValue));
}
