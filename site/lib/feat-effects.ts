export interface ExtractedEffects {
  senses: string[];
  resistances: string[];
  immunities: string[];
  languages: string[];
  hpBonus: number;
  speedBonus: number;
}

function extractSenses(effect: string): string[] {
  const result: string[] = [];
  const lower = effect.toLowerCase();

  if (lower.includes("ночное зрение")) {
    result.push("ночное зрение");
  }

  const darkvisionMatch = lower.match(/тёмное зрение\s*(\((\d+)\s*фут\w*\))?/);
  if (darkvisionMatch) {
    const range = darkvisionMatch[2];
    result.push(range ? `тёмное зрение (${range} фт)` : "тёмное зрение");
  }

  return result;
}

function extractResistances(effect: string): string[] {
  const result: string[] = [];

  const resistancePatterns = [
    /сопротивление\s+(\d+)\s+к\s+([^\.;]+?)(?:\s*\.|;|$)/gi,
    /сопротивление\s+([а-яёА-ЯЁ\s-]+?)\s+(\d+)/gi,
  ];

  for (const pattern of resistancePatterns) {
    let match: RegExpExecArray | null;
    const regex = new RegExp(pattern.source, "gi");
    while ((match = regex.exec(effect)) !== null) {
      if (match[1] && /^\d+$/.test(match[1])) {
        const value = match[1];
        let types = match[2].trim();
        types = types.replace(/\([^)]*\)/g, "").trim();
        const parts = types
          .split(/[,и]+/g)
          .map((p) => p.trim())
          .filter(Boolean);
        for (const part of parts) {
          const normalized = normalizeDamageType(part);
          if (normalized && !isChoicePhrase(normalized)) {
            result.push(`${normalized} ${value}`);
          }
        }
      } else if (match[2] && /^\d+$/.test(match[2])) {
        const value = match[2];
        let types = match[1].trim();
        types = types.replace(/\([^)]*\)/g, "").trim();
        const parts = types
          .split(/[,и]+/g)
          .map((p) => p.trim())
          .filter(Boolean);
        for (const part of parts) {
          const normalized = normalizeDamageType(part);
          if (normalized && !isChoicePhrase(normalized)) {
            result.push(`${normalized} ${value}`);
          }
        }
      }
    }
  }

  return result;
}

function extractImmunities(effect: string): string[] {
  const result: string[] = [];

  const immunityPattern = /иммунитет\s+к\s+([^\.;]+?)(?:\s*\.|;|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = immunityPattern.exec(effect)) !== null) {
    const immunity = match[1].trim();
    if (immunity && !isChoicePhrase(immunity)) {
      result.push(immunity.charAt(0).toUpperCase() + immunity.slice(1));
    }
  }

  const immunePattern = /вы\s+иммунны\s+к\s+([^\.;]+?)(?:\s*\.|;|$)/gi;
  while ((match = immunePattern.exec(effect)) !== null) {
    const immunity = match[1].trim();
    if (immunity && !isChoicePhrase(immunity)) {
      result.push(immunity.charAt(0).toUpperCase() + immunity.slice(1));
    }
  }

  return result;
}

function extractLanguages(effect: string): string[] {
  const result: string[] = [];

  const speakPattern = /говорите\s+на\s+([А-Яа-яёЁ]+?)(?:\s+языке)?/gi;
  let match: RegExpExecArray | null;
  while ((match = speakPattern.exec(effect)) !== null) {
    const lang = match[1].trim();
    if (lang && lang !== "Орочьем" && !isChoicePhrase(lang.toLowerCase())) {
      result.push(lang.endsWith("ом") || lang.endsWith("ем") ? lang : lang);
    }
  }

  const knowPattern = /знаете\s+язык\s+([^\.;]+?)(?:\s*\.|;|$)/gi;
  while ((match = knowPattern.exec(effect)) !== null) {
    const lang = match[1].trim();
    if (lang && !isChoicePhrase(lang.toLowerCase())) {
      result.push(lang);
    }
  }

  /*
   * Черта даёт языки, но не называет их: «вы изучаете два новых языка» —
   * выбирает игрок. Раньше разбор в таком случае возвращал пустоту, и черта,
   * помеченная как дающая языки, не давала ничего: обещание висело, а в листе
   * не менялось ни строчки.
   *
   * Ставим в строку языков видимую пометку с числом. Игрок впишет конкретные
   * языки сам — поле и так его, — но теперь он видит, что ему причитается, и
   * сколько.
   */
  if (result.length === 0) {
    // `\b` в JavaScript считает буквой только латиницу, поэтому `\bдва\b` по
    // русскому тексту не находит ничего. Границу слова приходится писать
    // просмотрами по кириллице.
    const word = (w: string) =>
      new RegExp(`(?<![А-Яа-яЁё])${w}(?![А-Яа-яЁё])`, "i").test(effect);
    const count = word("два") || word("двух") ? 2 : word("один") || word("новый язык") ? 1 : 0;
    if (count > 0 && /язык/i.test(effect)) {
      result.push(count === 1 ? "язык на выбор" : `${count} языка на выбор`);
    }
  }

  return result;
}

function normalizeDamageType(type: string): string {
  let t = type
    .trim()
    .toLowerCase()
    .replace(/^(урону\s+от\s+)/i, "")
    .replace(/^(типам?\s+)/i, "")
    .replace(/^(видам?\s+)/i, "")
    .replace(/^(типу\s+)/i, "")
    .replace(/(?:ого|его|его)$/, "")
    .replace(/^к\s+/, "")
    .trim();

  const damageMap: Record<string, string> = {
    огн: "огонь",
    кислот: "кислота",
    холод: "холод",
    электричеств: "электричество",
    звук: "звук",
    физическ: "физический",
    дробящ: "дробящий",
    колющ: "колющий",
    рубящ: "рубящий",
    ментальн: "ментальный",
    некротическ: "некротический",
    священ: "священный",
    яд: "яд",
    падени: "падение",
    нежит: "нежить",
    демон: "демон",
    исчад: "исчадие",
  };

  for (const [key, val] of Object.entries(damageMap)) {
    if (t.startsWith(key)) return val;
    if (t.includes(key)) return t.replace(key, val);
  }

  return t;
}

function isChoicePhrase(text: string): boolean {
  const choiceWords = [
    "выбранн",
    "по вашему выбору",
    "двум типам",
    "этому типу",
    "одним",
    "всем",
    "все",
  ];
  return choiceWords.some((w) => text.includes(w));
}

function extractHpBonus(effect: string): number {
  const match = effect.match(/\+?(\d+)\s*ОЗ\s*(?:за\s*уровень)?/i);
  if (match) {
    return parseInt(match[1], 10);
  }
  return 0;
}

/**
 * Прибавка к Скорости из текста черты. Тексты правил и лист персонажа
 * считают в футах, поэтому число берётся из текста как есть — без пересчёта
 * из метров, которым раньше были записаны черты.
 */
function extractSpeedBonus(effect: string): number {
  const match = effect.match(
    /скорость\S*(?:\s+передвижения)?\s*(?:увеличивается|растёт)\s+на\s+(\d+)\s*фут/i
  );
  if (match) {
    return parseInt(match[1], 10);
  }
  return 0;
}

export function parseFeatEffects(
  effect: string,
  tags: string[]
): ExtractedEffects {
  const result: ExtractedEffects = {
    senses: [],
    resistances: [],
    immunities: [],
    languages: [],
    hpBonus: 0,
    speedBonus: 0,
  };

  if (tags.includes("senses")) {
    result.senses = extractSenses(effect);
  }

  if (tags.includes("resistance")) {
    result.resistances = extractResistances(effect);
    result.immunities = extractImmunities(effect);
  }

  if (tags.includes("language")) {
    result.languages = extractLanguages(effect);
  }

  if (tags.includes("hp_bonus")) {
    result.hpBonus = extractHpBonus(effect);
  }

  if (tags.includes("speed_bonus")) {
    result.speedBonus = extractSpeedBonus(effect);
  }

  return result;
}

function mergeCommaSeparated(existing: string, newItems: string[]): string {
  const existingItems = existing
    ? existing
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const allItems = [...existingItems];
  for (const item of newItems) {
    const lowerItem = item.toLowerCase();
    if (!allItems.some((existing) => existing.toLowerCase() === lowerItem)) {
      allItems.push(item);
    }
  }

  return allItems.join(", ");
}

export function applyFeatEffects(
  character: {
    senses: string;
    resistances: string;
    immunities: string;
    languages: string;
  },
  effect: string,
  tags: string[]
): Pick<
  typeof character,
  "senses" | "resistances" | "immunities" | "languages"
> & { hpBonus: number; speedBonus: number } {
  const extracted = parseFeatEffects(effect, tags);

  return {
    senses: mergeCommaSeparated(character.senses, extracted.senses),
    resistances: mergeCommaSeparated(
      character.resistances,
      extracted.resistances
    ),
    immunities: mergeCommaSeparated(character.immunities, extracted.immunities),
    languages: mergeCommaSeparated(character.languages, extracted.languages),
    hpBonus: extracted.hpBonus,
    speedBonus: extracted.speedBonus,
  };
}
