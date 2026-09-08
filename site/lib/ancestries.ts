/**
 * Народы и наследия по Core Rulebook.
 *
 * В Pathfinder 2e у персонажа есть НАРОД (ancestry) и НАСЛЕДИЕ (heritage):
 * народ задаёт хиты предка, размер, скорость, зрение и повышения
 * характеристик, а наследие — уточнение внутри народа. Полуэльф и полуорк —
 * это наследия ЧЕЛОВЕКА, а не отдельные народы; аасимар и тифлинг —
 * «универсальные наследия», которые накладываются поверх любого народа.
 *
 * В приложении историческое поле `heritage` хранит именно народ (так уже
 * заведены все персонажи), а универсальное наследие лежит рядом в
 * `versatileHeritage`. Ради уже существующих персонажей поле `heritage` может
 * содержать и одно из четырёх наследий — так их заводили раньше. Такие записи
 * НЕ переписываются: `splitAncestry` разбирает их на лету, показывает
 * правильно и даёт доступ к чертам обоих наборов. Переписать персонажа молча
 * значило бы менять его лист без ведома игрока.
 */

/** Народы, которые можно выбрать при создании персонажа. */
export const ANCESTRY_NAMES = [
  "Человек",
  "Эльф",
  "Дварф",
  "Полурослик",
  "Гном",
  "Гоблин",
  "Кобольд",
  "Леший",
  "Кошка-человек",
] as const;

export interface HeritageInfo {
  name: string;
  /** Народ, к которому наследие привязано; null — подходит любому. */
  ancestry: string | null;
  description: string;
  /** Ключ набора расовых черт, который наследие открывает дополнительно. */
  featKey: string;
}

/**
 * Наследия, заведённые в приложении. Наследия, специфичные для одного народа
 * (вроде «сумеречного эльфа»), берутся расовыми чертами первого уровня —
 * здесь только те, что раньше числились отдельными расами.
 */
export const HERITAGES: HeritageInfo[] = [
  {
    name: "Полуэльф",
    ancestry: "Человек",
    description:
      "Наследие человека: один из родителей был эльфом. Даёт сумеречное зрение и доступ к эльфийским чертам предка.",
    featKey: "полуэльфы",
  },
  {
    name: "Полуорк",
    ancestry: "Человек",
    description:
      "Наследие человека: в роду были орки. Даёт тёмное зрение и доступ к орочьим чертам предка.",
    featKey: "полуорки",
  },
  {
    name: "Аасимар",
    ancestry: null,
    description:
      "Универсальное наследие: в роду небожитель. Накладывается на любой народ, даёт сумеречное зрение (а если оно уже есть — тёмное) и небесные черты.",
    featKey: "аазимары",
  },
  {
    name: "Тифлинг",
    ancestry: null,
    description:
      "Универсальное наследие: в роду исчадие. Накладывается на любой народ, даёт сумеречное зрение (а если оно уже есть — тёмное) и исчадские черты.",
    featKey: "тифлинги",
  },
];

const HERITAGE_BY_NAME = new Map(
  HERITAGES.map((h) => [h.name.toLowerCase(), h])
);

/** Является ли значение наследием, а не народом. */
export function isHeritageName(value: string): boolean {
  return HERITAGE_BY_NAME.has((value ?? "").toLowerCase());
}

export function heritageInfo(name: string): HeritageInfo | null {
  return HERITAGE_BY_NAME.get((name ?? "").toLowerCase()) ?? null;
}

export interface AncestrySplit {
  /** Народ персонажа. */
  ancestry: string;
  /** Наследие или null. */
  heritage: string | null;
  /**
   * Правда, если народ пришлось выводить: персонаж заведён по старой схеме,
   * где наследие лежало в поле народа. Интерфейс показывает это явно, чтобы
   * игрок мог поправить народ сам.
   */
  inferred: boolean;
}

/**
 * Разбирает пару «поле heritage + versatileHeritage» на народ и наследие.
 *
 * Старые персонажи хранят наследие в поле народа. Для полуэльфа и полуорка
 * народ известен точно — человек. Для аасимара и тифлинга народ по записи
 * восстановить нельзя: наследие накладывается на любой народ. Берём человека
 * как самый частый случай и помечаем результат выведенным, чтобы это было
 * видно на листе, а не подставлено молча. Хиты предка у всех четырёх и у
 * человека одинаковы (8), поэтому числа персонажа от этого не меняются.
 */
export function splitAncestry(character: {
  heritage: string;
  versatileHeritage?: string | null;
}): AncestrySplit {
  const stored = character.heritage ?? "";
  const explicit = character.versatileHeritage ?? null;

  if (isHeritageName(stored)) {
    const info = heritageInfo(stored);
    return {
      ancestry: info?.ancestry ?? "Человек",
      heritage: info?.name ?? stored,
      inferred: true,
    };
  }

  return { ancestry: stored, heritage: explicit, inferred: false };
}

/** Подпись для листа: «Человек» или «Человек · полуэльф». */
export function formatAncestry(character: {
  heritage: string;
  versatileHeritage?: string | null;
}): string {
  const { ancestry, heritage } = splitAncestry(character);
  if (!heritage) return ancestry;
  return `${ancestry} · ${heritage.toLowerCase()}`;
}

/**
 * Ключи наборов расовых черт, доступных персонажу: набор своего народа плюс
 * набор наследия. Полуэльф берёт и человеческие черты, и полуэльфийские — по
 * правилам ему открыты оба.
 */
export function featKeysFor(
  character: { heritage: string; versatileHeritage?: string | null },
  heritageToRaceName: Record<string, string>
): string[] {
  const { ancestry, heritage } = splitAncestry(character);
  const keys: string[] = [];
  const ancestryKey = heritageToRaceName[ancestry.toLowerCase()];
  if (ancestryKey) keys.push(ancestryKey);
  if (heritage) {
    const info = heritageInfo(heritage);
    if (info && !keys.includes(info.featKey)) keys.push(info.featKey);
  }
  return keys;
}

/** Наследия, доступные выбранному народу. */
export function heritagesFor(ancestry: string): HeritageInfo[] {
  const key = (ancestry ?? "").toLowerCase();
  return HERITAGES.filter(
    (h) => h.ancestry === null || h.ancestry.toLowerCase() === key
  );
}
