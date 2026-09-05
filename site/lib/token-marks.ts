/**
 * Что нарисовать на фишке, кроме неё самой: чей ход и какие состояния.
 *
 * Очередь боя игрок видит списком, состояния — тоже списком, а бой идёт на
 * карте. Пока «чей ход» и «напуган» живут только в списках, взгляд мечется
 * между двумя местами, и за столом каждый раунд звучит «а кто сейчас?».
 *
 * Разбор вынесен из отрисовки: сопоставление «состояние → значок» и «участник
 * очереди → фишка» одинаково нужно и мастеру, и игроку, а написанное дважды
 * оно разъедется — это уже случалось со всем, что жило на двух экранах.
 */

/** Короткая метка состояния для кружка в сорок восемь точек. */
export interface ConditionMark {
  /** Одна-две буквы: больше на фишке не читается. */
  short: string;
  /** Полное название — уходит в подсказку. */
  full: string;
  /** Цвет метки: вредное красным, полезное зелёным, прочее серым. */
  tone: "bad" | "good" | "flat";
}

const GOOD = ["ускорен", "благословен", "невидим", "скрыт", "укрыт", "поднят щит"];

const SHORT: Record<string, string> = {
  напуган: "Нп",
  замедлен: "Зм",
  ошеломлён: "Ош",
  оглушён: "Ог",
  ослеплён: "Осл",
  глух: "Гл",
  схвачен: "Сх",
  обездвижен: "Об",
  сбит: "Сб",
  "лежит ничком": "Лж",
  истощён: "Ис",
  изнурён: "Из",
  неуклюж: "Нк",
  ослаблен: "Осб",
  туп: "Тп",
  болен: "Бл",
  отравлен: "Яд",
  ранен: "Рн",
  умирает: "Ум",
  "без сознания": "Бс",
  "не в себе": "Нс",
  зачарован: "Зч",
  контролируем: "Кн",
  парализован: "Пр",
  окаменел: "Ок",
  "вне боя": "Вб",
  застигнут: "Зс",
  ускорен: "Ус",
  невидим: "Нв",
  скрыт: "Ск",
};

/** Первые буквы слова, если готовой метки нет. */
function fallback(label: string): string {
  const word = label.trim().split(/\s+/)[0] ?? "";
  if (!word) return "?";
  const head = word[0].toUpperCase();
  const tail = word.slice(1).replace(/[аеёиоуыэюя]/gi, "")[0] ?? "";
  return (head + tail.toLowerCase()).slice(0, 3);
}

/**
 * Метка одного состояния. Значение (например, «Напуган 2») остаётся в
 * подсказке, а на фишке видно только буквы: цифра в кружке такого размера
 * сливается с полосой хитов.
 */
export function conditionMark(label: string): ConditionMark {
  const clean = label.trim();
  const base = clean.replace(/\s*\d+\s*$/, "").toLowerCase().replace(/ё/g, "ё");
  const short = SHORT[base] ?? fallback(clean);
  const tone: ConditionMark["tone"] = GOOD.includes(base)
    ? "good"
    : base
      ? "bad"
      : "flat";
  return { short, full: clean, tone };
}

/** Сколько меток помещается на фишке, не закрывая её. */
export const MAX_MARKS = 3;

/**
 * Метки для фишки. Лишние сворачиваются в «+N», а полный список всё равно
 * уходит в подсказку: обрезать сведения молча нельзя.
 */
export function conditionMarks(labels: string[]): {
  marks: ConditionMark[];
  extra: number;
  title: string;
} {
  const all = labels.map(conditionMark);
  return {
    marks: all.slice(0, MAX_MARKS),
    extra: Math.max(0, all.length - MAX_MARKS),
    title: all.map((m) => m.full).join(", "),
  };
}

/** Участник очереди — по имени: так же ищется «я» в бою и своя фишка на столе. */
export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Подпись состояния вместе со значением: «Напуган 2». */
export function conditionLabel(condition: { name: string; value?: number }): string {
  return condition.value ? `${condition.name} ${condition.value}` : condition.name;
}

/**
 * Состояния по именам участников: очередь боя приходит списком, а фишке нужен
 * поиск по имени. Форма записи у мастера и в выжимке стола одна и та же, так
 * что разбор один на обе стороны.
 */
export function conditionsByName(
  order: { name: string; conditions?: { name: string; value?: number }[] }[],
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const combatant of order) {
    if (!combatant.conditions?.length) continue;
    out[combatant.name.trim().toLowerCase()] = combatant.conditions.map(conditionLabel);
  }
  return out;
}

/** Имя того, чей сейчас ход, или null — если очереди нет. */
export function activeName(
  battle: { order: { name: string }[]; turnIndex: number } | null | undefined,
): string | null {
  if (!battle) return null;
  return battle.order[battle.turnIndex]?.name ?? null;
}
