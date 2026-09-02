import { Pf2eCharacter } from "@/lib/models";

const FIELD_LABELS: Record<string, string> = {
  name: "Имя",
  playerName: "Имя игрока",
  heritage: "Народ",
  versatileHeritage: "Наследие",
  gender: "Пол",
  background: "Происхождение",
  characterClass: "Класс",
  size: "Размер",
  alignment: "Мировоззрение",
  traits: "Черты",
  deity: "Божество",
  level: "Уровень",
  heroPoints: "Очки героизма",
  strength: "Сила",
  dexterity: "Ловкость",
  constitution: "Телосложение",
  intelligence: "Интеллект",
  wisdom: "Мудрость",
  charisma: "Харизма",
  classDc: "Классовая сложность",
  initiative: "Инициатива",
  ac: "КД",
  acBase: "КД (база)",
  acArmor: "КД (броня)",
  acShield: "КД (щит)",
  acBonus: "КД (бонус)",
  armorType: "Тип брони",
  shield: "Щит",
  fortitude: "Стойкость",
  fortitudeBase: "Стойкость (база)",
  fortitudeAbility: "Стойкость (характеристика)",
  fortitudeItem: "Стойкость (предмет)",
  fortitudeTemp: "Стойкость (врем.)",
  reflex: "Рефлексы",
  reflexBase: "Рефлексы (база)",
  reflexAbility: "Рефлексы (характеристика)",
  reflexItem: "Рефлексы (предмет)",
  reflexTemp: "Рефлексы (врем.)",
  will: "Воля",
  willBase: "Воля (база)",
  willAbility: "Воля (характеристика)",
  willItem: "Воля (предмет)",
  willTemp: "Воля (врем.)",
  hpMax: "Макс. хиты",
  hpCurrent: "Текущие хиты",
  hpTemp: "Временные хиты",
  dying: "Умирание",
  wounded: "Ранен",
  resistances: "Сопротивления",
  immunities: "Иммунитеты",
  conditions: "Состояния",
  perception: "Восприятие",
  senses: "Чувства",
  speed: "Скорость",
  speedTypes: "Типы скорости",
  meleeAttacks: "Атаки ближнего боя",
  rangedAttacks: "Атаки дальнего боя",
  weaponProficiency: "Владение оружием",
  weaponProficiencies: "Владение оружием",
  armorProficiencies: "Владение бронёй",
  skills: "Навыки",
  spells: "Заклинания",
  focuses: "Фокусы",
  spellDc: "КС заклинаний",
  spellSlots: "Слоты заклинаний",
  languages: "Языки",
  companion: "Спутник",
  familiar: "Фамильяр",
  companionStats: "Спутник (показатели)",
  familiarStats: "Фамильяр (показатели)",
};

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object" && !Array.isArray(value))
    return JSON.stringify(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "object" && item !== null) {
          return Object.values(item).join(", ");
        }
        return String(item);
      })
      .join("; ");
  }
  return String(value);
}

function isSimpleField(key: string): boolean {
  const simpleFields = new Set([
    "name",
    "playerName",
    "heritage",
    "versatileHeritage",
    "gender",
    "background",
    "characterClass",
    "size",
    "alignment",
    "traits",
    "deity",
    "level",
    "heroPoints",
    "strength",
    "dexterity",
    "constitution",
    "intelligence",
    "wisdom",
    "charisma",
    "classDc",
    "initiative",
    "ac",
    "acBase",
    "acArmor",
    "acShield",
    "acBonus",
    "armorType",
    "shield",
    "fortitude",
    "fortitudeBase",
    "fortitudeAbility",
    "fortitudeItem",
    "fortitudeTemp",
    "reflex",
    "reflexBase",
    "reflexAbility",
    "reflexItem",
    "reflexTemp",
    "will",
    "willBase",
    "willAbility",
    "willItem",
    "willTemp",
    "hpMax",
    "hpCurrent",
    "hpTemp",
    "dying",
    "wounded",
    "resistances",
    "immunities",
    "conditions",
    "perception",
    "senses",
    "speed",
    "speedTypes",
    "weaponProficiency",
    "languages",
    "companion",
    "familiar",
    "spellDc",
  ]);
  return simpleFields.has(key);
}

function isArrayField(key: string): boolean {
  return [
    "meleeAttacks",
    "rangedAttacks",
    "weaponProficiencies",
    "armorProficiencies",
    "skills",
    "spells",
    "focuses",
  ].includes(key);
}

function isRecordField(key: string): boolean {
  return (
    key === "spellSlots" || key === "companionStats" || key === "familiarStats"
  );
}

interface DiffChange {
  field: string;
  label: string;
  oldValue: string;
  newValue: string;
}

export function diffCharacters(
  oldChar: Pf2eCharacter,
  newChar: Pf2eCharacter
): DiffChange[] {
  const changes: DiffChange[] = [];
  const oldData = oldChar as unknown as Record<string, unknown>;
  const newData = newChar as unknown as Record<string, unknown>;

  for (const key of Object.keys(FIELD_LABELS)) {
    if (key === "id" || key === "updatedAt") continue;

    if (isSimpleField(key)) {
      const oldVal = oldData[key];
      const newVal = newData[key];
      if (String(oldVal) !== String(newVal)) {
        changes.push({
          field: key,
          label: FIELD_LABELS[key] ?? key,
          oldValue: formatValue(oldVal),
          newValue: formatValue(newVal),
        });
      }
    } else if (isArrayField(key) || isRecordField(key)) {
      const oldVal = JSON.stringify(oldData[key]);
      const newVal = JSON.stringify(newData[key]);
      if (oldVal !== newVal) {
        changes.push({
          field: key,
          label: FIELD_LABELS[key] ?? key,
          oldValue: formatValue(oldData[key]),
          newValue: formatValue(newData[key]),
        });
      }
    }
  }

  return changes;
}

export function generateSummary(changes: DiffChange[]): string {
  if (changes.length === 0) return "Сохранение без изменений";

  const labels = changes.map((c) => c.label);
  if (labels.length <= 3) return `Изменено: ${labels.join(", ")}`;
  return `Изменено: ${labels.slice(0, 3).join(", ")} и ещё ${labels.length - 3}`;
}

export function hasLevelUp(changes: DiffChange[]): boolean {
  return changes.some((c) => c.field === "level");
}

export function hasNewWeapon(changes: DiffChange[]): boolean {
  return changes.some(
    (c) => c.field === "meleeAttacks" || c.field === "rangedAttacks"
  );
}
