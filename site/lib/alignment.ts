/**
 * Мировоззрение персонажа: разбор написанного словами.
 *
 * На листе это свободная строка — «Законопослушно-добрый», «Хаотично-злая»,
 * «Нейтральный», иногда просто «ЗД». Требования черт при этом спрашивают не
 * строку, а ось: «злое мировоззрение», «доброе».
 *
 * Раньше сравнивали подстрокой по одной букве, и это тихо врало: в
 * «Законопослушно-добрый» есть «З», поэтому доброму жрецу разрешалась
 * «Власть над нежитью» — черта только для злых. Одна буква не может отличить
 * закон от зла, поэтому строка разбирается целиком.
 *
 * Разбор нарочно снисходителен к записи (падежи, дефисы, латиница, сокращения)
 * и строг к выводу: чего в строке нет, того он не выдумывает. Пустая или
 * непонятная строка даёт «неизвестно» — и требование по ней не отсеивает
 * персонажа, а не отсеивает молча наоборот.
 */

/** Ось «закон — хаос». */
export type LawAxis = "lawful" | "neutral" | "chaotic" | null;

/** Ось «добро — зло». */
export type MoralAxis = "good" | "neutral" | "evil" | null;

export interface Alignment {
  law: LawAxis;
  moral: MoralAxis;
}

const EMPTY: Alignment = { law: null, moral: null };

/** Приводим к сравнимому виду: строчные, «ё» как «е», только буквы. */
function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я]+/g, " ")
    .trim();
}

/*
 * Корни, а не полные слова: «добрый», «доброе», «добрая», «добро» — всё это
 * одно и то же, и падежи перечислять незачем.
 */
const LAW_WORDS: { root: string; value: Exclude<LawAxis, null> }[] = [
  { root: "законопослушн", value: "lawful" },
  { root: "законн", value: "lawful" },
  { root: "закон", value: "lawful" },
  { root: "принципиальн", value: "lawful" },
  { root: "хаотичн", value: "chaotic" },
  { root: "хаос", value: "chaotic" },
];

const MORAL_WORDS: { root: string; value: Exclude<MoralAxis, null> }[] = [
  { root: "добр", value: "good" },
  { root: "благ", value: "good" },
  { root: "зл", value: "evil" },
  { root: "порочн", value: "evil" },
];

/** Короткая запись: ЗД, НЗ, ХН, LG, CE и так далее. */
const SHORT_LAW: Record<string, Exclude<LawAxis, null>> = {
  з: "lawful",
  l: "lawful",
  х: "chaotic",
  c: "chaotic",
  н: "neutral",
  n: "neutral",
};

const SHORT_MORAL: Record<string, Exclude<MoralAxis, null>> = {
  д: "good",
  g: "good",
  з: "evil",
  e: "evil",
  н: "neutral",
  n: "neutral",
};

function parseShort(text: string): Alignment | null {
  // Ровно две буквы и ничего больше — иначе это слово, а не сокращение.
  if (!/^[а-яa-z]{2}$/.test(text)) return null;
  const law = SHORT_LAW[text[0]];
  const moral = SHORT_MORAL[text[1]];
  if (!law || !moral) return null;
  return { law, moral };
}

/**
 * Разбор строки мировоззрения. Возвращает то, что в ней действительно
 * сказано: «Нейтральный» — это нейтралитет по обеим осям, «Нейтрально-злая» —
 * нейтралитет по закону и зло по морали, а «Странник» — ничего.
 */
export function parseAlignment(raw: string | null | undefined): Alignment {
  if (!raw) return EMPTY;
  const text = normalize(raw);
  if (!text) return EMPTY;

  const short = parseShort(text.replace(/\s+/g, ""));
  if (short) return short;

  let law: LawAxis = null;
  let moral: MoralAxis = null;

  for (const { root, value } of LAW_WORDS) {
    if (text.includes(root)) {
      law = value;
      break;
    }
  }
  for (const { root, value } of MORAL_WORDS) {
    if (text.includes(root)) {
      moral = value;
      break;
    }
  }

  // «Нейтральный» без второго слова — нейтралитет по обеим осям.
  const neutral = text.includes("нейтральн") || text.includes("neutral");
  if (neutral) {
    if (law === null && moral === null) return { law: "neutral", moral: "neutral" };
    if (law === null) law = "neutral";
    if (moral === null) moral = "neutral";
  }

  return { law, moral };
}

export function isEvil(raw: string | null | undefined): boolean {
  return parseAlignment(raw).moral === "evil";
}

export function isGood(raw: string | null | undefined): boolean {
  return parseAlignment(raw).moral === "good";
}

export function isLawful(raw: string | null | undefined): boolean {
  return parseAlignment(raw).law === "lawful";
}

export function isChaotic(raw: string | null | undefined): boolean {
  return parseAlignment(raw).law === "chaotic";
}

/** Оси, которые умеют спрашивать требования черт. */
export type AlignmentAxis = "good" | "evil" | "lawful" | "chaotic";

/**
 * Подходит ли мировоззрение под требование. Непонятная и пустая строка даёт
 * «неизвестно» (null): решать за игрока, кто он, приложение не будет.
 */
export function matchesAxis(
  raw: string | null | undefined,
  axis: AlignmentAxis,
): boolean | null {
  const { law, moral } = parseAlignment(raw);
  if (axis === "good" || axis === "evil") {
    if (moral === null) return null;
    return moral === axis;
  }
  if (law === null) return null;
  return law === axis;
}
