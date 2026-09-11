import { z } from "zod";

const pf2eSkillSchema = z.object({
  name: z.string().min(1).max(50),
  total: z.number().int().default(0),
  proficiencyLevel: z
    .enum(["untrained", "trained", "expert", "master", "legendary"])
    .default("untrained"),
  ability: z.number().int().default(0),
  item: z.number().int().default(0),
  temp: z.number().int().default(0),
});

const pf2eAttackSchema = z.object({
  name: z.string().max(100).default(""),
  bonus: z.number().int().default(0),
  damage: z.string().max(50).default(""),
  traits: z.string().max(100).default(""),
});

const pf2eWeaponProficiencySchema = z.object({
  name: z.string().min(1).max(100),
  proficiencyLevel: z
    .enum(["untrained", "trained", "expert", "master", "legendary"])
    .default("untrained"),
});

const pf2eArmorProficiencySchema = z.object({
  name: z.string().min(1).max(100),
  proficiencyLevel: z
    .enum(["untrained", "trained", "expert", "master", "legendary"])
    .default("untrained"),
});

const companionStatsSchema = z.object({
  name: z.string().max(100).default(""),
  // Портрет питомца: ключ из набора или своя картинка.
  portrait: z.string().max(200_000).nullable().optional(),
  hp: z.number().int().min(0).default(0),
  ac: z.number().int().min(0).default(0),
  speed: z.number().int().min(0).default(0),
  attack: z.string().max(100).default(""),
});

const abilityScoresSchema = z.object({
  strength: z.number().int().min(1).max(30),
  dexterity: z.number().int().min(1).max(30),
  constitution: z.number().int().min(1).max(30),
  intelligence: z.number().int().min(1).max(30),
  wisdom: z.number().int().min(1).max(30),
  charisma: z.number().int().min(1).max(30),
});

export const MAX_HERO_POINTS = 3;

export const pf2eCharacterSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(100),
  // Портрет: ключ из набора или своя картинка data:URL. Потолок с запасом —
  // картинка ужимается на клиенте до пары десятков килобайт.
  portrait: z.string().max(200_000).nullable().optional(),
  playerName: z.string().max(100).default(""),
  heritage: z.string().max(50).default(""),
  versatileHeritage: z.string().max(50).optional(),
  gender: z.enum(["male", "female"]).optional(),
  background: z.string().max(100).default(""),
  characterClass: z.string().min(1).max(50),
  size: z.string().max(20).default("Средний"),
  alignment: z.string().max(30).default(""),
  traits: z.string().max(100).default(""),
  deity: z.string().max(50).default(""),
  level: z.number().int().min(0).max(20),
  // Очков героя по правилам не больше трёх: одно даётся в начале сессии,
  // мастер выдаёт ещё за подвиги, но копить сверх трёх нельзя.
  heroPoints: z.number().int().min(0).max(MAX_HERO_POINTS).default(0),
  strength: z.number().int().min(1).max(30),
  dexterity: z.number().int().min(1).max(30),
  constitution: z.number().int().min(1).max(30),
  intelligence: z.number().int().min(1).max(30),
  wisdom: z.number().int().min(1).max(30),
  charisma: z.number().int().min(1).max(30),
  baseAbilities: abilityScoresSchema.optional(),
  classDc: z.number().int().min(0),
  initiative: z.number().int().min(0).default(0),
  ac: z.number().int().min(0),
  acBase: z.number().int().min(0),
  acArmor: z.number().int().min(0),
  acShield: z.number().int().min(0),
  acBonus: z.number().int(),
  armorCheckPenalty: z.number().int().min(0).default(0),
  armorType: z.string().max(50).default(""),
  shield: z.string().max(50).default(""),
  // ОЗ щита: не задано — щит целый.
  shieldHp: z.number().int().min(0).max(200).optional(),
  // Щит поднят: бонус к КД действует только тогда.
  shieldRaised: z.boolean().optional(),
  takingCover: z.boolean().optional(),
  // Время последнего «Лечения ранений»: цель невосприимчива час.
  treatWoundsAt: z.string().max(40).optional(),
  fortitude: z.number().int(),
  fortitudeBase: z.number().int(),
  fortitudeAbility: z.number().int(),
  fortitudeItem: z.number().int(),
  fortitudeTemp: z.number().int(),
  reflex: z.number().int(),
  reflexBase: z.number().int(),
  reflexAbility: z.number().int(),
  reflexItem: z.number().int(),
  reflexTemp: z.number().int(),
  will: z.number().int(),
  willBase: z.number().int(),
  willAbility: z.number().int(),
  willItem: z.number().int(),
  willTemp: z.number().int(),
  hpMax: z.number().int().min(0),
  hpCurrent: z.number().int().min(0),
  hpTemp: z.number().int().min(0),
  dying: z.number().int().min(0).max(4),
  wounded: z.number().int().min(0).max(4),
  featHpBonus: z.number().int().optional(),
  featSpeedBonus: z.number().int().optional(),
  resistances: z.string().max(200).default(""),
  immunities: z.string().max(200).default(""),
  conditions: z.string().max(500).default(""),
  perception: z.number().int().default(0),
  senses: z.string().max(200).default(""),
  speed: z.number().int().min(0),
  speedTypes: z.string().max(200).default(""),
  meleeAttacks: z.array(pf2eAttackSchema),
  rangedAttacks: z.array(pf2eAttackSchema),
  weaponProficiency: z.string().max(200).default(""),
  weaponProficiencies: z.array(pf2eWeaponProficiencySchema).default([]),
  armorProficiencies: z.array(pf2eArmorProficiencySchema).default([]),
  skills: z.array(pf2eSkillSchema),
  veteran: z.boolean().optional(),
  muse: z.string().optional(),
  doctrine: z.string().optional(),
  // Выбор внутри классовых особенностей: ключ выбора → идентификатор варианта.
  classChoices: z.record(z.string(), z.string()).optional(),
  // Вложенные выборы внутри черт: ключ — id черты, значение — что выбрали.
  // Пока здесь живёт только «Острый ум», но поле общее: любая черта с выбором
  // ложится сюда, не заводя себе отдельного поля на листе.
  featChoices: z.record(z.string(), z.string()).optional(),
  spells: z.array(z.string()).default([]),
  focuses: z.array(z.string()).default([]),
  spellDc: z.number().int().min(0).default(0),
  spellSlots: z.record(z.string(), z.number().int().min(0)).default({}),
  companion: z.string().optional(),
  familiar: z.string().optional(),
  companionStats: companionStatsSchema.optional(),
  familiarStats: companionStatsSchema.optional(),
  divineAlly: z.string().optional(),
  favoredTerrain: z.string().optional(),
  feats: z.array(z.string()).default([]),
  languages: z.string().max(200).default(""),
  archived: z.boolean().optional(),
  archivedAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type Pf2eCharacterFormData = z.infer<typeof pf2eCharacterSchema>;

/**
 * Разряды сумки для проверки входящих данных.
 *
 * Список обязан совпадать с `ItemCategory` в `lib/models.ts`: сервер молча
 * отвергает предмет с незнакомым разрядом, и покупка не доходит до сумки —
 * кнопка отрабатывает, тост ругается, а игрок видит пустую сумку. Совпадение
 * держит проверка в `lib/shop-to-table.test.ts`.
 */
export const itemCategoryEnum = z.enum([
  "weapon",
  "armor",
  "potion",
  "alchemical",
  "talisman",
  "scroll",
  "magic_item",
  "gear",
  "other",
]);

export const equipSlotEnum = z.enum([
  "armor",
  "melee",
  "ranged",
  "amulet",
  "boots",
  "gloves",
  "belt",
  "hat",
  "ring",
]);

export const inventoryItemSchema = z.object({
  name: z.string().min(1).max(200),
  quantity: z.number().int().min(0),
  weight: z.number().min(0),
  price: z.number().int().min(0).default(0),
  description: z.string().max(1000).optional().default(""),
  category: itemCategoryEnum.default("other"),
  icon: z.string().max(50).default("Package"),
  equipSlot: equipSlotEnum.nullable().optional().default(null),
  damageDice: z.string().max(20).optional(),
  damageBonus: z.number().int().optional(),
  damageType: z.string().max(50).optional(),
  bulkTenths: z.number().int().min(0).max(10000).optional(),
  state: z.enum(["WORN", "HELD", "STOWED"]).optional(),
  containerId: z.string().max(200).nullable().optional(),
  isContainer: z.boolean().optional(),
  containerKind: z.enum(["backpack", "bagOfHolding"]).nullable().optional(),
  isCoins: z.boolean().optional(),
  perLight: z.number().int().min(1).max(1000).optional(),
  invested: z.boolean().optional(),
  runes: z.record(z.string().max(50), z.string().max(50)).optional(),
  baseName: z.string().max(200).optional(),
});

export type InventoryItemFormData = z.infer<typeof inventoryItemSchema>;

export const noteTags = ["NPC", "локации", "сюжет", "планы"] as const;

export type NoteTag = (typeof noteTags)[number];

export const noteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().max(10000).optional().default(""),
  tags: z.array(z.enum(noteTags)).optional().default([]),
  pinned: z.boolean().optional().default(false),
});

export type NoteFormData = z.infer<typeof noteSchema>;

export const characterHistorySchema = z.object({
  biography: z.string().max(10000).optional().default(""),
  past: z.string().max(10000).optional().default(""),
  plans: z.string().max(10000).optional().default(""),
  quests: z.string().max(10000).optional().default(""),
});

export type CharacterHistoryFormData = z.infer<typeof characterHistorySchema>;

export const equipmentSlotEnum = z.enum([
  "armor",
  "melee_1",
  "melee_2",
  "ranged",
  "amulet",
  "boots",
  "gloves",
  "belt",
  "hat",
  "ring_1",
  "ring_2",
]);

export const equipActionSchema = z.object({
  action: z.enum(["equip", "unequip", "set-runes"]),
  itemId: z.string().optional(),
  slot: equipmentSlotEnum,
  runes: z.record(z.string(), z.string()).optional(),
});

export type EquipActionFormData = z.infer<typeof equipActionSchema>;

const changeDescriptionSchema = z.object({
  field: z.string().min(1),
  label: z.string().min(1),
  oldValue: z.string(),
  newValue: z.string(),
});

export const characterChangeEntrySchema = z.object({
  characterId: z.string().min(1),
  summary: z.string().min(1).max(500),
  changes: z.array(changeDescriptionSchema).min(1),
});

export type CharacterChangeEntryFormData = z.infer<
  typeof characterChangeEntrySchema
>;

/**
 * Народы, которые можно выбрать при создании. Полуэльф, полуорк, аасимар и
 * тифлинг сюда не входят: по правилам это наследия, а не народы, и они
 * выбираются отдельным шагом. Персонажи, заведённые раньше с такими
 * значениями, продолжают работать — список ограничивает только создание
 * нового.
 */
export const RACES = [
  "Человек",
  "Эльф",
  "Дварф",
  "Полурослик",
  "Гном",
  "Кобольд",
  "Гоблин",
  "Леший",
  "Кошка-человек",
] as const;

/** Наследия, накладываемые поверх народа. */
export const HERITAGE_NAMES = [
  "Полуэльф",
  "Полуорк",
  "Аасимар",
  "Тифлинг",
] as const;

export const CLASSES = [
  "Воин",
  "Следопыт",
  "Плут",
  "Волшебник",
  "Жрец",
  "Бард",
  "Чемпион",
  "Друид",
  "Чародей",
  "Монах",
  "Варвар",
  "Изобретатель",
] as const;

export const createCharacterSchema = z.object({
  name: z.string().min(1, "Введите имя персонажа").max(100),
  race: z.enum(RACES),
  class: z.enum(CLASSES),
  heritage: z.enum(HERITAGE_NAMES).optional(),
  gender: z.enum(["male", "female"]).optional(),
});

export type CreateCharacterFormData = z.infer<typeof createCharacterSchema>;

// ─── Auth ────────────────────────────────────────────────────────

export const registerSchema = z.object({
  email: z.string().email("Введите корректный email"),
  password: z.string().min(6, "Пароль должен быть минимум 6 символов").max(100),
});

export const loginSchema = z.object({
  email: z.string().email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export type RegisterFormData = z.infer<typeof registerSchema>;
export type LoginFormData = z.infer<typeof loginSchema>;

// ─── Password Management ──────────────────────────────────────────

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newPassword: z
    .string()
    .min(6, "Новый пароль должен быть минимум 6 символов")
    .max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Введите корректный email"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Токен обязателен"),
  password: z.string().min(6, "Пароль должен быть минимум 6 символов").max(100),
});

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

// ─── Character validation message formatting ─────────────────────

interface FieldSectionInfo {
  section: string;
  label: string;
}

/**
 * Маппинг технических имён полей листа персонажа на человекочитаемые
 * названия разделов и конкретных полей. Ключи совпадают с именами,
 * которые возвращает z.flatten() в поле `fieldErrors`.
 */
const PF2E_FIELD_SECTIONS: Record<string, FieldSectionInfo> = {
  name: { section: "Общие данные", label: "Имя" },
  playerName: { section: "Общие данные", label: "Игрок" },
  heritage: { section: "Происхождение", label: "Происхождение" },
  background: { section: "Предыстория", label: "Предыстория" },
  characterClass: { section: "Класс", label: "Класс" },
  size: { section: "Общие данные", label: "Размер" },
  alignment: { section: "Мировоззрение", label: "Мировоззрение" },
  traits: { section: "Черты", label: "Черты" },
  deity: { section: "Божество", label: "Божество" },
  level: { section: "Общие данные", label: "Уровень" },
  heroPoints: { section: "Очки героя", label: "Очки героя" },
  strength: { section: "Характеристики", label: "Сила" },
  dexterity: { section: "Характеристики", label: "Ловкость" },
  constitution: { section: "Характеристики", label: "Телосложение" },
  intelligence: { section: "Характеристики", label: "Интеллект" },
  wisdom: { section: "Характеристики", label: "Мудрость" },
  charisma: { section: "Характеристики", label: "Харизма" },
  classDc: { section: "Характеристики", label: "КС класса" },
  initiative: { section: "Боевые показатели", label: "Инициатива" },
  ac: { section: "КД и Спасброски", label: "КД" },
  acBase: { section: "КД и Спасброски", label: "КД — база" },
  acArmor: { section: "КД и Спасброски", label: "КД — доспех" },
  acShield: { section: "КД и Спасброски", label: "КД — щит" },
  acBonus: { section: "КД и Спасброски", label: "КД — бонус" },
  armorType: { section: "КД и Спасброски", label: "Тип доспеха" },
  shield: { section: "КД и Спасброски", label: "Щит" },
  hpMax: { section: "Здоровье и Внимание", label: "Хиты — максимум" },
  hpCurrent: { section: "Здоровье и Внимание", label: "Хиты — текущие" },
  hpTemp: { section: "Здоровье и Внимание", label: "Хиты — временные" },
  dying: { section: "Здоровье и Внимание", label: "Умирание" },
  wounded: { section: "Здоровье и Внимание", label: "Ранен" },
  resistances: { section: "Здоровье и Внимание", label: "Сопротивления" },
  immunities: { section: "Здоровье и Внимание", label: "Иммунитеты" },
  conditions: { section: "Здоровье и Внимание", label: "Состояния" },
  perception: { section: "Внимание", label: "Внимание" },
  senses: { section: "Внимание", label: "Чувства" },
  speed: { section: "Скорость", label: "Скорость" },
  speedTypes: { section: "Скорость", label: "Типы передвижения" },
  meleeAttacks: { section: "Атаки ближнего боя", label: "атака" },
  rangedAttacks: { section: "Атаки дальнего боя", label: "атака" },
  weaponProficiency: { section: "Владение оружием", label: "Владение оружием" },
  weaponProficiencies: {
    section: "Владение оружием",
    label: "владение оружием",
  },
  armorProficiencies: {
    section: "Владение бронёй",
    label: "владение бронёй",
  },
  skills: { section: "Навыки", label: "навык" },
  languages: { section: "Языки", label: "Языки" },
  spells: { section: "Заклинания", label: "Заклинания" },
  focuses: { section: "Фокусы", label: "Фокусы" },
  muse: { section: "Прочее", label: "Муза" },
  doctrine: { section: "Прочее", label: "Доктрина" },
  classChoices: { section: "Прочее", label: "Классовый выбор" },
  featChoices: { section: "Прочее", label: "Выбор в черте" },
  companion: { section: "Прочее", label: "Спутник" },
  familiar: { section: "Прочее", label: "Фамильяр" },
  divineAlly: { section: "Прочее", label: "Божественный союзник" },
  favoredTerrain: { section: "Прочее", label: "Хозяин местности" },
};

function resolveFieldSection(field: string): FieldSectionInfo {
  const exact = PF2E_FIELD_SECTIONS[field];
  if (exact) return exact;
  if (field.startsWith("fortitude")) {
    return { section: "КД и Спасброски", label: "Стойкость" };
  }
  if (field.startsWith("reflex")) {
    return { section: "КД и Спасброски", label: "Реакция" };
  }
  if (field.startsWith("will")) {
    return { section: "КД и Спасброски", label: "Воля" };
  }
  return { section: "", label: field };
}

function humanizeValidationMessage(message: string): string {
  const msg = message.trim();
  const lower = msg.toLowerCase();
  if (
    /too small|must have >=1|expected string to have >=1 characters/i.test(msg)
  ) {
    return "поле не должно быть пустым";
  }
  if (/expected string/i.test(lower) && /received/i.test(lower)) {
    return "нужно строковое значение";
  }
  if (/expected number, received string/i.test(lower)) {
    return "должно быть числом";
  }
  if (/invalid input: expected number/i.test(lower)) {
    return "должно быть числом";
  }
  if (/must be a valid email/i.test(lower)) {
    return "введён некорректный email";
  }
  if (/expected false to equal true|invalid_literal/i.test(lower)) {
    return "недопустимое значение";
  }
  if (/too big|maximum|less than or equal/i.test(lower)) {
    return "значение вне допустимого диапазона";
  }
  return msg;
}

function formatFieldError(field: string, errors: unknown[]): string {
  const { section, label } = resolveFieldSection(field);
  const detail = errors
    .map((e) => humanizeValidationMessage(String(e)))
    .join("; ");
  const sectionPart = section ? `«${section}»` : "Ошибка в данных";
  return `${sectionPart}: «${label}» — ${detail}`;
}

/**
 * Преобразует результат `z.flatten()` (поле `details` из ответа API) в
 * человекочитаемое сообщение об ошибке валидации персонажа: показывает
 * раздел листа и конкретное поле.
 */
export function formatValidationDetails(details: unknown): string | null {
  if (!details || typeof details !== "object") return null;
  const d = details as {
    formErrors?: unknown[];
    fieldErrors?: Record<string, unknown[]>;
  };

  const parts: string[] = [];
  if (Array.isArray(d.formErrors) && d.formErrors.length > 0) {
    parts.push(
      ...d.formErrors.map((e) => humanizeValidationMessage(String(e))),
    );
  }
  if (d.fieldErrors && typeof d.fieldErrors === "object") {
    for (const [field, errors] of Object.entries(d.fieldErrors)) {
      if (Array.isArray(errors) && errors.length > 0) {
        parts.push(formatFieldError(field, errors));
      }
    }
  }
  return parts.length > 0 ? parts.join(". ") : null;
}
