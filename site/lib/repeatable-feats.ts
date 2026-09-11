import { allFeats } from "@/lib/feats-data";

/**
 * Черты, которые книга разрешает брать несколько раз.
 *
 * Мастер повышения выбрасывал из списка всё, что у персонажа уже есть, —
 * разумно для обычной черты и неверно для этих. «Владение оружием» книга прямо
 * называет берущимся не раз: первое взятие даёт простое оружие, второе —
 * воинское, третье — одно продвинутое по выбору. До сих пор второе взятие было
 * невозможно: черта исчезала из списка навсегда.
 *
 * Список строится из самих текстов, а не выписан руками: черта, которой
 * дописали «можно выбрать несколько раз», попадёт сюда сама.
 */
const REPEATABLE_PHRASE =
  /(выбрать|взять|брать)[^.]{0,40}(более одного раза|несколько раз|повторно)|(несколько раз|более одного раза)[^.]{0,30}(для разных|для каждого)/i;

const REPEATABLE_IDS: ReadonlySet<string> = new Set(
  allFeats
    .filter(
      (f) =>
        REPEATABLE_PHRASE.test(f.effect ?? "") ||
        REPEATABLE_PHRASE.test(f.description ?? ""),
    )
    .map((f) => f.id),
);

/** Можно ли брать эту черту ещё раз. */
export function isRepeatable(featId: string): boolean {
  return REPEATABLE_IDS.has(baseFeatId(featId));
}

/** Все повторяемые черты — для проверок и подсказок. */
export function repeatableFeatIds(): string[] {
  return [...REPEATABLE_IDS].sort();
}

/**
 * Идентификатор без номера повтора.
 *
 * Повторы пишутся тем же идентификатором с суффиксом («weapon-proficiency-2»),
 * как это уже сделано у «Живучего». Суффикс — только цифры: «nimble-elf-elf»
 * не должен превратиться в «nimble-elf».
 */
export function baseFeatId(featId: string): string {
  return featId.replace(/-\d+$/, "");
}

/** Сколько раз черта уже взята. */
export function timesTaken(
  feats: readonly string[] | undefined | null,
  featId: string,
): number {
  const base = baseFeatId(featId);
  return (feats ?? []).filter((f) => baseFeatId(f) === base).length;
}

/**
 * Идентификатор для следующего взятия: первый раз — как есть, дальше с номером.
 * Номер, а не слепое добавление в список: одинаковых строк в списке черт быть
 * не должно, иначе повтор потеряется при любом сравнении по множеству.
 */
export function nextFeatId(
  feats: readonly string[] | undefined | null,
  featId: string,
): string {
  const base = baseFeatId(featId);
  const n = timesTaken(feats, base);
  return n === 0 ? base : `${base}-${n + 1}`;
}
