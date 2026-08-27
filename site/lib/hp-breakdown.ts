import { type Pf2eCharacter } from "@/lib/models";
import { ancestryHpByHeritage, classHpByClass } from "@/lib/feats-data";

export interface HpBreakdownLine {
  label: string;
  value: string;
}

export interface HpBreakdown {
  formula: string;
  lines: HpBreakdownLine[];
  total: string;
}

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

const displayName: Record<string, string> = {
  бард: "Бард",
  варвар: "Варвар",
  воин: "Воин",
  волшебник: "Волшебник",
  друид: "Друид",
  жрец: "Жрец",
  монах: "Монах",
  чемпион: "Чемпион",
  плут: "Плут",
  следопыт: "Следопыт",
  чародей: "Чародей",
};

const heritageName: Record<string, string> = {
  аасимар: "Аасимар",
  гном: "Гном",
  гоблин: "Гоблин",
  дварф: "Дварф",
  кобольд: "Кобольд",
  человек: "Человек",
  полуорк: "Полуорк",
  полурослик: "Полурослик",
  полуэльф: "Полуэльф",
  тифлинг: "Тифлинг",
  леший: "Леший",
  эльф: "Эльф",
};

const formatClass = (cls: string): string =>
  displayName[cls.toLowerCase()] ?? cls;

const formatHeritage = (heritage: string): string =>
  heritageName[heritage.toLowerCase()] ?? heritage;

/**
 * Строит расшифровку расчёта максимальных ОЗ так, чтобы сумма строк всегда
 * сходилась с фактическим значением character.hpMax. Источники: происхождение
 * (род), класс × уровень, Телосложение × уровень + бонусы от черт и прочие
 * бонусы (вычисляются как остаток, чтобы расшифровка сходилась).
 */
export function getHpBreakdown(character: Pf2eCharacter): HpBreakdown {
  const level = character.level;
  const classKey = character.characterClass.toLowerCase();
  const heritageKey = character.heritage.toLowerCase();

  const ancestryHp = ancestryHpByHeritage[heritageKey] ?? 8;
  const classHpPerLevel = classHpByClass[classKey] ?? 10;
  const conMod = abilityMod(character.constitution);

  const classTotal = classHpPerLevel * level;
  const conTotal = conMod * level;
  const baseTotal = ancestryHp + classTotal + conTotal;

  const featHpTotal = (character.featHpBonus ?? 0) * level;
  const residual = character.hpMax - baseTotal - featHpTotal;

  const lines: HpBreakdownLine[] = [
    {
      label: `Происхождение · ${formatHeritage(character.heritage)} (${ancestryHp})`,
      value: String(ancestryHp),
    },
    {
      label: `Класс · ${formatClass(character.characterClass)} (${classHpPerLevel} × ${level})`,
      value: String(classTotal),
    },
    {
      label: `Телосложение (${conMod} × ${level})`,
      value: String(conTotal),
    },
  ];

  const signedLine = (label: string, n: number): HpBreakdownLine => {
    const sign = n > 0 ? "+" : "−";
    return { label, value: `${sign}${Math.abs(n)}` };
  };

  if (character.featHpBonus) {
    lines.push(
      signedLine(`Черты (${character.featHpBonus} × ${level})`, featHpTotal)
    );
    if (residual !== 0) {
      lines.push(signedLine("Прочие корректировки", residual));
    }
  } else if (residual !== 0) {
    lines.push(
      signedLine(
        residual > 0 ? "Черты и прочие бонусы" : "Прочие корректировки",
        residual
      )
    );
  }

  return {
    formula:
      "происхождение + класс × уровень + Телосложение × уровень + бонусы от черт",
    lines,
    total: String(character.hpMax),
  };
}
