import { docClient } from "./db";
import { readAllPages, isConditionalConflict } from "./db-pages";
import {
  GetCommand,
  PutCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { TableName, IndexName } from "./schema";
import { getDefaultSkills } from "./skills";
import { mergeMove, parseMoves, type TableMove } from "./table-moves";
import { derivePlayerFeatEffects } from "./feat-mechanics";
import { getWeaponProficienciesForClass } from "./weapon-proficiencies";
import { getArmorProficienciesForClass } from "./armor-proficiencies";
import { shieldSpeedPenalty } from "./pf2e-shields";
import { armorSpeedPenalty, effectiveArmorCheckPenalty } from "./pf2e-armor";

export interface Service {
  id: string;
  name: string;
  description?: string;
  status: "active" | "inactive" | "deploying";
  url?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AbilityScores {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface Pf2eSkill {
  name: string;
  total: number;
  proficiencyLevel: "untrained" | "trained" | "expert" | "master" | "legendary";
  ability: number;
  item: number;
  temp: number;
}

export interface Pf2eWeaponProficiency {
  name: string;
  proficiencyLevel: "untrained" | "trained" | "expert" | "master" | "legendary";
}

export interface Pf2eArmorProficiency {
  name: string;
  proficiencyLevel: "untrained" | "trained" | "expert" | "master" | "legendary";
}

export function getProficiencyBonus(
  level: number,
  proficiencyLevel: string,
  treatUntrainedAsTrained = false,
): number {
  if (proficiencyLevel === "untrained" && treatUntrainedAsTrained) {
    // Импровизация без обучения (Untrained Improvisation): бонус владения к
    // необученным навыкам равен половине уровня, а с 7-го уровня — полному
    // уровню (правила PF2e Legacy). Так необученная проверка перестаёт быть 0.
    return level >= 7 ? level : Math.floor(level / 2);
  }
  const bonuses: Record<string, number> = {
    untrained: 0,
    trained: 2 + level,
    expert: 4 + level,
    master: 6 + level,
    legendary: 8 + level,
  };
  return bonuses[proficiencyLevel] ?? 0;
}

export function computeSkillTotal(
  level: number,
  skill: Pf2eSkill,
  treatUntrainedAsTrained = false,
  armorCheckPenalty = 0,
  featBonus = 0,
): number {
  return (
    getProficiencyBonus(
      level,
      skill.proficiencyLevel,
      treatUntrainedAsTrained,
    ) +
    skill.ability +
    skill.item +
    skill.temp +
    featBonus -
    getArmorCheckPenalty(skill.name, armorCheckPenalty)
  );
}

/**
 * Навыки, на которые распространяется штраф от брони (armor check penalty)
 * в Second Edition: проверки, основанные на Силе и Ловкости.
 */
export const ARMOR_PENALTY_SKILLS: string[] = [
  "Акробатика",
  "Атлетика",
  "Ловкость рук",
  "Скрытность",
];

export function isArmorPenaltySkill(skillName: string): boolean {
  return ARMOR_PENALTY_SKILLS.includes(skillName);
}

/**
 * Возвращает величину штрафа от брони (положительное число) для конкретного
 * навыка. Хранимое armorCheckPenalty считается модулем штрафа (0, 1, 2, …),
 * поэтому при отображении он всегда получает знак «минус».
 */
export function getArmorCheckPenalty(
  skillName: string,
  armorCheckPenalty: number,
): number {
  if (!armorCheckPenalty || !isArmorPenaltySkill(skillName)) return 0;
  return Math.max(0, Math.abs(armorCheckPenalty));
}

export interface Pf2eAttack {
  name: string;
  bonus: number;
  damage: string;
  traits: string;
}

export interface CompanionStats {
  name: string;
  hp: number;
  ac: number;
  speed: number;
  attack: string;
  /**
   * Лицо питомца. Как и у персонажа: пусто — подбирается по виду (волк,
   * ворон), ключ из набора — выбран руками, `data:` — своя картинка.
   */
  portrait?: string | null;
}

export interface Pf2eCharacter {
  id: string;
  userId?: string;
  name: string;
  /**
   * Лицо персонажа. Три состояния: пусто — портрет подбирается сам по расе и
   * классу; ключ из набора (`folk-elf-rogue`) — выбран руками; `data:` —
   * своя картинка игрока.
   *
   * Ключ весит десяток байт и ездит между устройствами вместе с персонажем;
   * своя картинка ужата до пары десятков килобайт и ездит так же — запись
   * персонажа это выдерживает, в отличие от карты с десятком фишек.
   */
  portrait?: string | null;
  playerName: string;
  /**
   * Народ персонажа (ancestry). У персонажей, заведённых до разделения
   * народов и наследий, здесь может лежать наследие — см. splitAncestry.
   */
  heritage: string;
  /** Наследие поверх народа: полуэльф, полуорк, аасимар, тифлинг. */
  versatileHeritage?: string;
  /**
   * Пол персонажа. Влияет только на подбор лица по умолчанию: на правила пол
   * в PF2e не влияет никак. У персонажей, заведённых раньше, поля нет — тогда
   * лицо подбирается как прежде.
   */
  gender?: "male" | "female";
  background: string;
  characterClass: string;
  size: string;
  alignment: string;
  traits: string;
  deity: string;
  level: number;
  heroPoints: number;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  baseAbilities?: AbilityScores;
  classDc: number;
  initiative: number;
  ac: number;
  acBase: number;
  acArmor: number;
  acShield: number;
  acBonus: number;
  armorCheckPenalty: number;
  armorType: string;
  shield: string;
  /**
   * Текущие ОЗ щита. Не задано — щит целый. Считается только при «Блоке
   * щитом»: щит принимает урон наравне с бойцом и на пороге поломки перестаёт
   * давать бонус к КД.
   */
  shieldHp?: number;
  /**
   * Щит поднят.
   *
   * По правилам щит даёт бонус к КД не сам по себе, а только после действия
   * «Поднять щит», и держится он до начала вашего следующего хода. Раньше
   * бонус входил в КД всегда: персонаж со щитом за поясом защищался так же,
   * как боец, потративший на это действие.
   */
  shieldRaised?: boolean;
  /**
   * Персонаж Укрылся.
   *
   * Действие «Укрыться» даёт +2 обстоятельственных к КД, а с поднятым башенным
   * щитом — +4: ради этого щит и носят. Держится, пока персонаж не выйдет
   * из укрытия.
   *
   * Книга даёт укрытию ещё бонус к спасброскам Ловкости против площадных
   * эффектов и к Скрытности. Здесь считается только КД: он безусловный, а те
   * два — нет, и приложение не знает, площадной ли эффект перед ним.
   */
  takingCover?: boolean;
  /**
   * Когда персонажа последний раз лечили занятием «Лечение ранений».
   *
   * Цель невосприимчива к следующему лечению час, причём десять минут самого
   * занятия входят в этот час: лечить можно раз в час, а не каждые семьдесят
   * минут.
   */
  treatWoundsAt?: string;
  fortitude: number;
  fortitudeBase: number;
  fortitudeAbility: number;
  fortitudeItem: number;
  fortitudeTemp: number;
  reflex: number;
  reflexBase: number;
  reflexAbility: number;
  reflexItem: number;
  reflexTemp: number;
  will: number;
  willBase: number;
  willAbility: number;
  willItem: number;
  willTemp: number;
  hpMax: number;
  hpCurrent: number;
  hpTemp: number;
  dying: number;
  wounded: number;
  featHpBonus?: number;
  featSpeedBonus?: number;
  resistances: string;
  immunities: string;
  conditions: string;
  perception: number;
  senses: string;
  speed: number;
  speedTypes: string;
  meleeAttacks: Pf2eAttack[];
  rangedAttacks: Pf2eAttack[];
  weaponProficiency: string;
  weaponProficiencies: Pf2eWeaponProficiency[];
  armorProficiencies: Pf2eArmorProficiency[];
  skills: Pf2eSkill[];
  veteran?: boolean;
  muse?: string;
  doctrine?: string;
  /**
   * Выбор внутри классовых особенностей: ключ выбора → идентификатор варианта
   * (`rogue-racket` → `racket-ruffian`). Что именно даёт вариант, описано в
   * `lib/class-choices.ts`; здесь лежит только сам выбор.
   */
  classChoices?: Record<string, string>;
  /** Вложенные выборы внутри черт: ключ — id черты. */
  featChoices?: Record<string, string>;
  spells: string[];
  focuses: string[];
  spellDc: number;
  spellSlots: Record<string, number>;
  companion?: string;
  familiar?: string;
  companionStats?: CompanionStats;
  familiarStats?: CompanionStats;
  divineAlly?: string;
  favoredTerrain?: string;
  feats?: string[];
  languages: string;
  archived?: boolean;
  archivedAt?: string;
  updatedAt: string;
}

export type EquipSlotType =
  | "armor"
  | "melee"
  | "ranged"
  | "amulet"
  | "boots"
  | "gloves"
  | "belt"
  | "hat"
  | "ring"
  | null;

export type EquipmentSlot =
  | "armor"
  | "melee_1"
  | "melee_2"
  | "ranged"
  | "amulet"
  | "boots"
  | "gloves"
  | "belt"
  | "hat"
  | "ring_1"
  | "ring_2";

export interface EquipmentState {
  id: string;
  slots: Record<EquipmentSlot, string | null>;
  runes: Record<EquipmentSlot, Record<string, string> | null>;
  updatedAt: string;
}

export function getSlotForEquipType(type: EquipSlotType): EquipmentSlot[] {
  const map: Record<NonNullable<EquipSlotType>, EquipmentSlot[]> = {
    armor: ["armor"],
    melee: ["melee_1", "melee_2"],
    ranged: ["ranged"],
    amulet: ["amulet"],
    boots: ["boots"],
    gloves: ["gloves"],
    belt: ["belt"],
    hat: ["hat"],
    ring: ["ring_1", "ring_2"],
  };
  return type ? map[type] : [];
}

/**
 * Разряды сумки.
 *
 * Их было пять, и всё, что не оружие, не броня, не зелье и не магический
 * предмет, попадало в «прочее». Туда же уезжали покупки: талисман, свиток и
 * яд лежали в сумке рядом с мелом и верёвкой, а боевой экран показывал только
 * зелья — значит до боя они не доходили вовсе.
 *
 * Яды и бомбы сведены в «Алхимию»: в сумке их перебирают вместе, а разделять
 * их важно в магазине, где ищут покупку, а не вещь.
 */
export type ItemCategory =
  | "weapon"
  | "armor"
  | "potion"
  | "alchemical"
  | "talisman"
  | "scroll"
  | "magic_item"
  | "gear"
  | "other";

export interface InventoryItem {
  id: string;
  /** Владелец. На сервере обязателен, в офлайне отсутствует: игрок один. */
  userId?: string;
  name: string;
  quantity: number;
  weight: number;
  price: number;
  description: string;
  category: ItemCategory;
  icon: string;
  equipSlot: EquipSlotType;
  damageDice?: string;
  damageBonus?: number;
  damageType?: string;
  /** Груз одной единицы в десятых долях (1 Груз = 10, 1 лёгкий = 1). */
  bulkTenths?: number;
  /** Где предмет находится: надет, в руках или убран в сумку. */
  state?: "WORN" | "HELD" | "STOWED";
  /** id контейнера, внутри которого лежит предмет. */
  containerId?: string | null;
  isContainer?: boolean;
  containerKind?: "backpack" | "bagOfHolding" | null;
  isCoins?: boolean;
  /** Боеприпасы: сколько единиц составляют 1 L. */
  perLight?: number;
  /** Магический предмет активирован (лимит 10 в день). */
  invested?: boolean;
  /**
   * Руны, нанесённые на предмет: ключ слота руны → выбранное значение.
   * Руны принадлежат самому предмету, а не слоту экипировки: снятие оружия
   * их не стирает, а при надевании они снова дают свои бонусы.
   */
  runes?: Record<string, string>;
  /** Имя без рунных приписок — чтобы название не обрастало при смене рун. */
  baseName?: string;
  updatedAt: string;
}

export interface CharacterHistory {
  id: string;
  biography: string;
  past: string;
  plans: string;
  quests: string;
  updatedAt: string;
}

export interface ChangeDescription {
  field: string;
  label: string;
  oldValue: string;
  newValue: string;
}

export interface CharacterChangeEntry {
  id: string;
  characterId: string;
  timestamp: string;
  summary: string;
  changes: ChangeDescription[];
}

export interface Note {
  id: string;
  /** Владелец. На сервере обязателен, в офлайне отсутствует. */
  userId?: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  /** Пустой у тех, кто входит через Яндекс ID: пароля у нас нет. */
  passwordHash: string;
  /** Changed whenever the password is replaced; invalidates existing sessions. */
  authVersion?: string;
  /** Durable removal job. While set, only DELETE account may use an existing session. */
  deletionPending?: string;
  /** Как пользователь входит: своим паролем или через Яндекс ID. */
  provider?: "password" | "yandex";
  /** Идентификатор в Яндексе — по нему находим запись при повторном входе. */
  yandexId?: string;
  resetToken?: string;
  resetTokenExpiry?: string;
  createdAt: string;
  activeCharacterId?: string;
}

export async function getAllCharacters(
  userId?: string,
): Promise<Pf2eCharacter[]> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.CHARACTERS,
      ...(userId
        ? {
            FilterExpression: "userId = :userId",
            ExpressionAttributeValues: { ":userId": userId },
          }
        : {}),
    }),
  );
  const items = (result.Items as Pf2eCharacter[]) ?? [];
  return items
    .filter((c) => !c.archived)
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
}

export async function createCharacter(
  data: Pick<Pf2eCharacter, "name" | "heritage" | "characterClass"> & {
    userId?: string;
    versatileHeritage?: string;
    gender?: "male" | "female";
  },
): Promise<Pf2eCharacter> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const character: Pf2eCharacter = {
    id,
    userId: data.userId,
    name: data.name,
    playerName: "",
    heritage: data.heritage,
    ...(data.versatileHeritage
      ? { versatileHeritage: data.versatileHeritage }
      : {}),
    ...(data.gender ? { gender: data.gender } : {}),
    background: "",
    characterClass: data.characterClass,
    size: "Средний",
    alignment: "",
    traits: "",
    deity: "",
    level: 0,
    heroPoints: 0,
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
    classDc: 0,
    initiative: 0,
    ac: 10,
    acBase: 10,
    acArmor: 0,
    acShield: 0,
    acBonus: 0,
    armorCheckPenalty: 0,
    armorType: "",
    shield: "",
    fortitude: 0,
    fortitudeBase: 0,
    fortitudeAbility: 0,
    fortitudeItem: 0,
    fortitudeTemp: 0,
    reflex: 0,
    reflexBase: 0,
    reflexAbility: 0,
    reflexItem: 0,
    reflexTemp: 0,
    will: 0,
    willBase: 0,
    willAbility: 0,
    willItem: 0,
    willTemp: 0,
    hpMax: 0,
    hpCurrent: 0,
    hpTemp: 0,
    dying: 0,
    wounded: 0,
    featHpBonus: 0,
    featSpeedBonus: 0,
    resistances: "",
    immunities: "",
    conditions: "",
    perception: 0,
    senses: "",
    speed: 25,
    speedTypes: "",
    meleeAttacks: [],
    rangedAttacks: [],
    weaponProficiency: "",
    // Черты не передаём: у нового персонажа их нет. Владение бронёй и оружием
    // от черт появится при первом же повышении уровня.
    weaponProficiencies: getWeaponProficienciesForClass(data.characterClass, 0),
    armorProficiencies: getArmorProficienciesForClass(data.characterClass, 0),
    skills: getDefaultSkills({
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    }),
    spells: [],
    focuses: [],
    spellDc: 0,
    spellSlots: {},
    languages: "",
    updatedAt: now,
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHARACTERS,
      Item: character,
    }),
  );

  return character;
}

export async function getCharacterById(
  id: string,
): Promise<Pf2eCharacter | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.CHARACTERS,
      Key: { id },
    }),
  );
  const item = result.Item as Pf2eCharacter | undefined;
  if (item && !item.archived) return item;
  return null;
}

export async function getServiceById(id: string): Promise<Service | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.SERVICES,
      Key: { id },
    }),
  );
  return (result.Item as Service) ?? null;
}

export async function getServicesByStatus(status: string): Promise<Service[]> {
  const result = await readAllPages(
    new QueryCommand({
      TableName: TableName.SERVICES,
      IndexName: IndexName.SERVICES_STATUS,
      KeyConditionExpression: "#status = :status",
      ExpressionAttributeNames: {
        "#status": "status",
      },
      ExpressionAttributeValues: {
        ":status": status,
      },
    }),
  );
  return (result.Items as Service[]) ?? [];
}

export async function getAllServices(): Promise<Service[]> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.SERVICES,
    }),
  );
  return (result.Items as Service[]) ?? [];
}

export async function createService(
  data: Omit<Service, "createdAt" | "updatedAt">,
): Promise<Service> {
  const now = new Date().toISOString();
  const service: Service = {
    ...data,
    createdAt: now,
    updatedAt: now,
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.SERVICES,
      Item: service,
    }),
  );

  return service;
}

export async function updateService(
  id: string,
  data: Partial<Pick<Service, "name" | "description" | "status" | "url">>,
): Promise<Service> {
  const updateExpr = [];
  const exprValues: Record<string, unknown> = {};
  const exprNames: Record<string, string> = {};

  if (data.name !== undefined) {
    updateExpr.push("#name = :name");
    exprValues[":name"] = data.name;
    exprNames["#name"] = "name";
  }

  if (data.description !== undefined) {
    updateExpr.push("#description = :description");
    exprValues[":description"] = data.description;
    exprNames["#description"] = "description";
  }

  if (data.status !== undefined) {
    updateExpr.push("#status = :status");
    exprValues[":status"] = data.status;
    exprNames["#status"] = "status";
  }

  if (data.url !== undefined) {
    updateExpr.push("#url = :url");
    exprValues[":url"] = data.url;
    exprNames["#url"] = "url";
  }

  updateExpr.push("updatedAt = :updatedAt");
  exprValues[":updatedAt"] = new Date().toISOString();

  const result = await docClient.send(
    new UpdateCommand({
      TableName: TableName.SERVICES,
      Key: { id },
      UpdateExpression: `set ${updateExpr.join(", ")}`,
      ExpressionAttributeValues: exprValues,
      ExpressionAttributeNames:
        Object.keys(exprNames).length > 0 ? exprNames : undefined,
      ReturnValues: "ALL_NEW",
    }),
  );

  return result.Attributes as Service;
}

export async function deleteService(id: string): Promise<void> {
  await docClient.send(
    new DeleteCommand({
      TableName: TableName.SERVICES,
      Key: { id },
    }),
  );
}

export async function getPf2eCharacter(): Promise<Pf2eCharacter | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.CHARACTERS,
      Key: { id: "default" },
    }),
  );
  return (result.Item as Pf2eCharacter) ?? null;
}

export async function upsertPf2eCharacter(
  data: Omit<Pf2eCharacter, "updatedAt">,
): Promise<Pf2eCharacter> {
  const character: Pf2eCharacter = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHARACTERS,
      Item: character,
    }),
  );

  return character;
}

export async function archiveCurrentCharacter(
  characterId?: string,
): Promise<string> {
  const current = characterId
    ? await getCharacterById(characterId)
    : await getPf2eCharacter();
  if (!current) throw new Error("No character to archive");

  const archived: Pf2eCharacter = {
    ...current,
    archived: true,
    archivedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHARACTERS,
      Item: archived,
    }),
  );

  return current.id;
}

export async function getArchivedCharacters(
  userId?: string,
): Promise<Pf2eCharacter[]> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.CHARACTERS,
    }),
  );
  const items = (result.Items as Pf2eCharacter[]) ?? [];
  const filtered = items.filter(
    (c) => c.archived && (!userId || c.userId === userId),
  );
  return filtered.sort(
    (a, b) =>
      new Date(b.archivedAt ?? 0).getTime() -
      new Date(a.archivedAt ?? 0).getTime(),
  );
}

export async function getArchivedCharacterById(
  id: string,
): Promise<Pf2eCharacter | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.CHARACTERS,
      Key: { id },
    }),
  );
  const item = result.Item as Pf2eCharacter | undefined;
  if (item && item.archived) return item;
  return null;
}

export async function restoreCharacter(
  id: string,
): Promise<Pf2eCharacter | null> {
  const archived = await getArchivedCharacterById(id);
  if (!archived) return null;

  const restored: Pf2eCharacter = {
    ...archived,
    archived: false,
    archivedAt: undefined,
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHARACTERS,
      Item: restored,
    }),
  );

  return restored;
}

function emptyCharacter(): Pf2eCharacter {
  return {
    id: "default",
    name: "Новый персонаж",
    playerName: "",
    heritage: "",
    background: "",
    characterClass: "",
    size: "Средний",
    alignment: "",
    traits: "",
    deity: "",
    level: 0,
    heroPoints: 0,
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
    classDc: 0,
    initiative: 0,
    ac: 10,
    acBase: 10,
    acArmor: 0,
    acShield: 0,
    acBonus: 0,
    armorCheckPenalty: 0,
    armorType: "",
    shield: "",
    fortitude: 0,
    fortitudeBase: 0,
    fortitudeAbility: 0,
    fortitudeItem: 0,
    fortitudeTemp: 0,
    reflex: 0,
    reflexBase: 0,
    reflexAbility: 0,
    reflexItem: 0,
    reflexTemp: 0,
    will: 0,
    willBase: 0,
    willAbility: 0,
    willItem: 0,
    willTemp: 0,
    hpMax: 0,
    hpCurrent: 0,
    hpTemp: 0,
    dying: 0,
    wounded: 0,
    featHpBonus: 0,
    featSpeedBonus: 0,
    resistances: "",
    immunities: "",
    conditions: "",
    perception: 0,
    senses: "",
    speed: 25,
    speedTypes: "",
    meleeAttacks: [
      { name: "", bonus: 0, damage: "", traits: "" },
      { name: "", bonus: 0, damage: "", traits: "" },
      { name: "", bonus: 0, damage: "", traits: "" },
    ],
    rangedAttacks: [
      { name: "", bonus: 0, damage: "", traits: "" },
      { name: "", bonus: 0, damage: "", traits: "" },
      { name: "", bonus: 0, damage: "", traits: "" },
    ],
    weaponProficiency: "",
    weaponProficiencies: [],
    armorProficiencies: [],
    skills: getDefaultSkills({
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    }),
    spells: [],
    focuses: [],
    spellDc: 0,
    spellSlots: {},
    languages: "",
    updatedAt: new Date().toISOString(),
  };
}

export async function resetToNewCharacter(): Promise<Pf2eCharacter> {
  const blank = emptyCharacter();

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHARACTERS,
      Item: blank,
    }),
  );

  return blank;
}

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

const SKILL_ABILITY_KEY: Record<string, keyof AbilityScores> = {
  Акробатика: "dexterity",
  Аркана: "intelligence",
  Атлетика: "strength",
  Дипломатия: "charisma",
  Запугивание: "charisma",
  Изготовление: "intelligence",
  "Ловкость рук": "dexterity",
  Оккультизм: "intelligence",
  Медицина: "wisdom",
  Обман: "charisma",
  Общество: "intelligence",
  Природа: "wisdom",
  Религия: "wisdom",
  Скрытность: "dexterity",
  Спектакль: "charisma",
  Выживание: "wisdom",
};

function getSkillAbilityKey(skillName: string): keyof AbilityScores {
  if (skillName.startsWith("Знание")) return "intelligence";
  return SKILL_ABILITY_KEY[skillName] ?? "intelligence";
}

/**
 * Модификатор ключевой характеристики навыка, вычисленный по актуальным
 * характеристикам персонажа (а не по устаревшему сохранённому значению).
 */
export function skillAbilityModifier(
  character: Pf2eCharacter,
  skillName: string,
): number {
  return abilityMod(character[getSkillAbilityKey(skillName)]);
}

/**
 * Есть ли у персонажа «Импровизация без обучения». Учитывает как выбранную
 * черту (по id), так и ручной флаг veteran.
 */
export function hasUntrainedImprovisation(
  character: Pick<Pf2eCharacter, "veteran" | "feats">,
): boolean {
  return (
    !!character.veteran ||
    (character.feats ?? []).includes("untrained-improvisation")
  );
}

/**
 * Скорость, с которой персонаж на самом деле ходит: записанная минус штраф
 * надетой брони.
 *
 * Поле `speed` на листе остаётся базовым — это скорость народа плюс бонусы от
 * черт, её и вводят руками. Броню персонаж снимает и надевает, поэтому её
 * влияние считается на лету, ровно как штраф проверки и КД, а не вписывается
 * в поле. Иначе снятые латы навсегда оставили бы персонажа медленным.
 */
/**
 * «Невероятное движение» монаха: +10 футов скорости без брони с 3 уровня и
 * дальше по +5 каждые четыре уровня (7, 11, 15, 19). Особенность была записана
 * в справочнике текстом, но к скорости не применялась вовсе — монах двадцатого
 * уровня бегал как первого.
 *
 * Работает только без брони: надел доспех — бонус пропал, как в книге.
 */
export function monkSpeedBonus(
  characterClass: string | undefined,
  level: number,
  armorType: string | undefined,
): number {
  if ((characterClass ?? "").trim().toLowerCase() !== "монах") return 0;
  if ((armorType ?? "").trim()) return 0;
  if (level < 3) return 0;
  return 10 + 5 * Math.min(4, Math.floor((level - 3) / 4));
}

export function effectiveSpeed(
  character: Pick<
    Pf2eCharacter,
    "speed" | "armorType" | "strength" | "characterClass" | "level" | "shield"
  > & { feats?: string[] },
): number {
  // «Необременённое железо» дварфа: штраф скорости от брони не действует.
  // Черта лежала в наборе и ни на что не влияла — дварф в латах терял свои
  // 10 футов ровно так же, как без неё.
  const fx = derivePlayerFeatEffects(character.feats);
  const armorPenalty = fx.ignoreArmorSpeedPenalty
    ? 0
    : armorSpeedPenalty(character.armorType ?? "", character.strength);
  // Башенный щит замедляет на 5 футов сам по себе, и смягчения по Силе, как у
  // брони, у него нет. Раньше щит на скорость не влиял вовсе. Щит держат в
  // руке, а не носят, поэтому «Необременённое железо» на него не действует.
  const penalty = armorPenalty + shieldSpeedPenalty(character.shield);
  const monk = monkSpeedBonus(
    character.characterClass,
    character.level ?? 1,
    character.armorType,
  );
  return Math.max(0, (character.speed ?? 0) + monk - penalty);
}

/**
 * Пересчитывает у всех навыков модификатор характеристики (по актуальным
 * характеристикам) и итог, с учётом Импровизации без обучения. Единый
 * источник правды для листа персонажа, экспорта и т.п.
 */
export function syncSkillModifiers(character: Pf2eCharacter): Pf2eSkill[] {
  const improv = hasUntrainedImprovisation(character);
  // Штраф проверки берётся из надетой брони и Силы, а не из ручного поля:
  // раньше поле оставалось нулём, и латы никак не мешали Скрытности.
  const armorCheckPenalty = effectiveArmorCheckPenalty(
    character.armorType ?? "",
    character.strength,
    character.armorCheckPenalty ?? 0
  );
  const featFx = derivePlayerFeatEffects(character.feats);
  return (character.skills ?? []).map((s) => {
    const skill = { ...s, ability: skillAbilityModifier(character, s.name) };
    return {
      ...skill,
      total: computeSkillTotal(
        character.level,
        skill,
        improv,
        armorCheckPenalty,
        featFx.skillBonuses[s.name] ?? 0,
      ),
    };
  });
}

/**
 * Пересчитывает производные показатели персонажа под заданные базовые
 * характеристики на уровне 0 (все владения на этом уровне необученные), чтобы
 * сброшенный персонаж соответствовал состоянию «до прохождения мастера
 * повышения» и его можно было прокачать заново.
 */
function recalcDerivedAtLevelZero(
  character: Pf2eCharacter,
  base: AbilityScores,
): Pf2eCharacter {
  const strMod = abilityMod(base.strength);
  const dexMod = abilityMod(base.dexterity);
  const conMod = abilityMod(base.constitution);
  const intMod = abilityMod(base.intelligence);
  const wisMod = abilityMod(base.wisdom);
  const chaMod = abilityMod(base.charisma);

  const modsByKey: Record<keyof AbilityScores, number> = {
    strength: strMod,
    dexterity: dexMod,
    constitution: conMod,
    intelligence: intMod,
    wisdom: wisMod,
    charisma: chaMod,
  };

  const armorCheckPenalty = character.armorCheckPenalty ?? 0;

  const skills = (character.skills ?? []).map((s) => {
    const ability = modsByKey[getSkillAbilityKey(s.name)] ?? s.ability;
    const skill = { ...s, ability, proficiencyLevel: "untrained" as const };
    return {
      ...skill,
      total: computeSkillTotal(
        0,
        skill,
        !!character.veteran,
        armorCheckPenalty,
      ),
    };
  });

  return {
    ...character,
    level: 0,
    strength: base.strength,
    dexterity: base.dexterity,
    constitution: base.constitution,
    intelligence: base.intelligence,
    wisdom: base.wisdom,
    charisma: base.charisma,
    baseAbilities: base,
    heroPoints: 0,
    featHpBonus: 0,
    featSpeedBonus: 0,
    hpMax: 0,
    hpCurrent: 0,
    hpTemp: 0,
    perception: wisMod,
    classDc: 10,
    spellDc: 10,
    spellSlots: {},
    ac: 10 + dexMod,
    acBase: 10,
    acArmor: 0,
    acShield: 0,
    acBonus: 0,
    fortitude: conMod,
    fortitudeBase: 0,
    fortitudeAbility: conMod,
    fortitudeItem: 0,
    fortitudeTemp: 0,
    reflex: dexMod,
    reflexBase: 0,
    reflexAbility: dexMod,
    reflexItem: 0,
    reflexTemp: 0,
    will: wisMod,
    willBase: 0,
    willAbility: wisMod,
    willItem: 0,
    willTemp: 0,
    speed: Math.max(0, character.speed - (character.featSpeedBonus ?? 0)),
    feats: [],
    spells: [],
    focuses: [],
    muse: undefined,
    doctrine: undefined,
    classChoices: undefined,
    featChoices: undefined,
    companion: undefined,
    familiar: undefined,
    companionStats: undefined,
    familiarStats: undefined,
    divineAlly: undefined,
    favoredTerrain: undefined,
    senses: "",
    resistances: "",
    immunities: "",
    meleeAttacks: (character.meleeAttacks ?? []).map((a) => ({
      ...a,
      bonus: strMod,
    })),
    rangedAttacks: (character.rangedAttacks ?? []).map((a) => ({
      ...a,
      bonus: dexMod,
    })),
    skills,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Сбрасывает уровни персонажа: уровень опускается до 0, а характеристики
 * возвращаются к базовым значениям (baseAbilities), чтобы можно было заново
 * пройти мастер повышения уровня. Бонусы и производные показатели, накопленные
 * при повышении уровня, сбрасываются и пересчитываются под базовые
 * характеристики.
 */
export async function resetCharacterLevels(
  characterId: string = "default",
): Promise<Pf2eCharacter> {
  const current =
    characterId === "default"
      ? await getPf2eCharacter()
      : await getCharacterById(characterId);
  if (!current) throw new Error("No character to reset");

  const base: AbilityScores = current.baseAbilities ?? {
    strength: current.strength,
    dexterity: current.dexterity,
    constitution: current.constitution,
    intelligence: current.intelligence,
    wisdom: current.wisdom,
    charisma: current.charisma,
  };

  const reset = recalcDerivedAtLevelZero(current, base);

  await upsertPf2eCharacter(reset);

  return reset;
}

export async function deleteCharacter(id: string): Promise<void> {
  const character = await getCharacterById(id);
  const logs = await getCharacterChangeLog(id);
  await Promise.all(logs.map(log => docClient.send(new DeleteCommand({
    TableName: TableName.CHANGE_LOGS, Key: { id: log.id },
  }))));
  if (character?.userId) {
    const user = await getUserById(character.userId);
    if (user?.activeCharacterId === id) await clearActiveCharacterId(user.id);
  }
  await docClient.send(
    new DeleteCommand({
      TableName: TableName.CHARACTERS,
      Key: { id },
    }),
  );
}

/**
 * Предметы владельца. `owner === null` — офлайн, где игрок на устройстве один
 * и разделять нечего; строка — сервер, там чужое отдавать нельзя.
 */
export async function getAllInventoryItems(
  owner: string | null = null,
): Promise<InventoryItem[]> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.INVENTORY,
      ...(owner
        ? {
            FilterExpression: "userId = :owner",
            ExpressionAttributeValues: { ":owner": owner },
          }
        : {}),
    }),
  );
  return (result.Items as InventoryItem[]) ?? [];
}

export async function createInventoryItem(
  data: Omit<InventoryItem, "id" | "updatedAt">,
): Promise<InventoryItem> {
  const id = crypto.randomUUID();
  const item: InventoryItem = {
    ...data,
    id,
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.INVENTORY,
      Item: item,
    }),
  );

  return item;
}

export async function updateInventoryItem(
  id: string,
  data: Partial<
    Pick<
      InventoryItem,
      | "name"
      | "quantity"
      | "weight"
      | "price"
      | "description"
      | "category"
      | "icon"
      | "equipSlot"
      | "damageDice"
      | "damageBonus"
      | "damageType"
      | "bulkTenths"
      | "state"
      | "containerId"
      | "isContainer"
      | "containerKind"
      | "isCoins"
      | "perLight"
      | "invested"
      | "runes"
      | "baseName"
    >
  >,
): Promise<InventoryItem> {
  const updateExpr = [];
  const exprValues: Record<string, unknown> = {};
  const exprNames: Record<string, string> = {};

  if (data.name !== undefined) {
    updateExpr.push("#name = :name");
    exprValues[":name"] = data.name;
    exprNames["#name"] = "name";
  }

  if (data.quantity !== undefined) {
    updateExpr.push("quantity = :quantity");
    exprValues[":quantity"] = data.quantity;
  }

  if (data.weight !== undefined) {
    updateExpr.push("#weight = :weight");
    exprValues[":weight"] = data.weight;
    exprNames["#weight"] = "weight";
  }

  if (data.price !== undefined) {
    updateExpr.push("#price = :price");
    exprValues[":price"] = data.price;
    exprNames["#price"] = "price";
  }

  if (data.description !== undefined) {
    updateExpr.push("#description = :description");
    exprValues[":description"] = data.description;
    exprNames["#description"] = "description";
  }

  if (data.category !== undefined) {
    updateExpr.push("category = :category");
    exprValues[":category"] = data.category;
  }

  if (data.icon !== undefined) {
    updateExpr.push("icon = :icon");
    exprValues[":icon"] = data.icon;
  }

  if (data.equipSlot !== undefined) {
    updateExpr.push("equipSlot = :equipSlot");
    exprValues[":equipSlot"] = data.equipSlot;
  }

  if (data.damageDice !== undefined) {
    updateExpr.push("damageDice = :damageDice");
    exprValues[":damageDice"] = data.damageDice;
  }

  if (data.damageBonus !== undefined) {
    updateExpr.push("damageBonus = :damageBonus");
    exprValues[":damageBonus"] = data.damageBonus;
  }

  if (data.damageType !== undefined) {
    updateExpr.push("damageType = :damageType");
    exprValues[":damageType"] = data.damageType;
  }

  // Поля системы Груза (Bulk). Имена не конфликтуют с зарезервированными словами,
  // поэтому обходимся без ExpressionAttributeNames.
  const bulkFields = [
    "bulkTenths",
    "containerId",
    "isContainer",
    "containerKind",
    "isCoins",
    "perLight",
    "invested",
    "runes",
    "baseName",
  ] as const;

  for (const field of bulkFields) {
    const value = data[field];
    if (value !== undefined) {
      updateExpr.push(`${field} = :${field}`);
      exprValues[`:${field}`] = value;
    }
  }

  if (data.state !== undefined) {
    // «state» — зарезервированное слово в DynamoDB.
    updateExpr.push("#state = :state");
    exprValues[":state"] = data.state;
    exprNames["#state"] = "state";
  }

  updateExpr.push("updatedAt = :updatedAt");
  exprValues[":updatedAt"] = new Date().toISOString();

  const result = await docClient.send(
    new UpdateCommand({
      TableName: TableName.INVENTORY,
      Key: { id },
      UpdateExpression: `set ${updateExpr.join(", ")}`,
      ExpressionAttributeValues: exprValues,
      ExpressionAttributeNames:
        Object.keys(exprNames).length > 0 ? exprNames : undefined,
      ReturnValues: "ALL_NEW",
    }),
  );

  return result.Attributes as InventoryItem;
}

export async function deleteInventoryItem(id: string): Promise<void> {
  await docClient.send(
    new DeleteCommand({
      TableName: TableName.INVENTORY,
      Key: { id },
    }),
  );
}

export async function getInventoryItemById(
  id: string,
): Promise<InventoryItem | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.INVENTORY,
      Key: { id },
    }),
  );
  return (result.Item as InventoryItem) ?? null;
}

/**
 * Возвращает предмет-валюту (монеты) из инвентаря. Если монет ещё нет в БД,
 * создаёт нулевой баланс для серверного аккаунта. Демонстрационные монеты
 * сохраняются только в локальном режиме без владельца.
 */
export async function getOrCreateCoinsItem(
  owner: string | null = null,
): Promise<InventoryItem> {
  const allItems = await getAllInventoryItems(owner);
  const existing = allItems.find((item) => item.icon === "Coins");
  if (existing) return existing;

  return createInventoryItem({
    ...(owner ? { userId: owner } : {}),
    name: "Золотые монеты",
    quantity: owner ? 0 : 23000,
    weight: owner ? 0 : 2.3,
    price: 0,
    description:
      "Золотые монеты королевской чеканки. Добыча за выполнение контрактов.",
    category: "other",
    icon: "Coins",
    equipSlot: null,
  });
}

// Цены рун по Second Edition Core Rulebook (в золотых монетах).
const runePrices: Record<string, number> = {
  // Усиление оружия (potency)
  "+1": 35,
  "+2": 935,
  "+3": 8935,
  // Разящая (striking)
  striking: 65,
  "greater-striking": 1065,
  "major-striking": 31065,
  // Стихийные руны свойств
  fire: 500,
  cold: 500,
  electricity: 500,
  acid: 500,
  sound: 500,
  // Усиление брони (armor potency)
  "protection+1": 160,
  "protection+2": 1060,
  "protection+3": 20560,
  // Стойкость (resilient)
  resilient: 340,
  "greater-resilient": 3440,
  "major-resilient": 49440,
  // Руны характеристик — в PF2e как рун не существует; оставлены для
  // совместимости со старыми данными, цены не выверялись.
  "dex+1": 4000,
  "dex+2": 25000,
  "dex+3": 100000,
};

export function getRunePrice(runes: Record<string, string> | null): number {
  if (!runes) return 0;
  let total = 0;
  for (const value of Object.values(runes)) {
    total += runePrices[value] ?? 0;
  }
  return total;
}

/** Заметки владельца; правило то же, что и у предметов. */
export async function getAllNotes(owner: string | null = null): Promise<Note[]> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.NOTES,
      ...(owner
        ? {
            FilterExpression: "userId = :owner",
            ExpressionAttributeValues: { ":owner": owner },
          }
        : {}),
    }),
  );
  return (result.Items as Note[]) ?? [];
}

/** Заметка по идентификатору — нужна для проверки владельца. */
export async function getNoteById(id: string): Promise<Note | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.NOTES,
      Key: { id },
    }),
  );
  return (result.Item as Note) ?? null;
}

export async function createNote(
  data: Omit<Note, "id" | "updatedAt">,
): Promise<Note> {
  const id = crypto.randomUUID();
  const note: Note = {
    ...data,
    id,
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.NOTES,
      Item: note,
    }),
  );

  return note;
}

export async function updateNote(
  id: string,
  data: Partial<Pick<Note, "title" | "content" | "tags" | "pinned">>,
): Promise<Note> {
  const updateExpr = [];
  const exprValues: Record<string, unknown> = {};
  const exprNames: Record<string, string> = {};

  if (data.title !== undefined) {
    updateExpr.push("#title = :title");
    exprValues[":title"] = data.title;
    exprNames["#title"] = "title";
  }

  if (data.content !== undefined) {
    updateExpr.push("#content = :content");
    exprValues[":content"] = data.content;
    exprNames["#content"] = "content";
  }

  if (data.tags !== undefined) {
    updateExpr.push("#tags = :tags");
    exprValues[":tags"] = data.tags;
    exprNames["#tags"] = "tags";
  }

  if (data.pinned !== undefined) {
    updateExpr.push("#pinned = :pinned");
    exprValues[":pinned"] = data.pinned;
    exprNames["#pinned"] = "pinned";
  }

  updateExpr.push("updatedAt = :updatedAt");
  exprValues[":updatedAt"] = new Date().toISOString();

  const result = await docClient.send(
    new UpdateCommand({
      TableName: TableName.NOTES,
      Key: { id },
      UpdateExpression: `set ${updateExpr.join(", ")}`,
      ExpressionAttributeValues: exprValues,
      ExpressionAttributeNames:
        Object.keys(exprNames).length > 0 ? exprNames : undefined,
      ReturnValues: "ALL_NEW",
    }),
  );

  return result.Attributes as Note;
}

export async function deleteNote(id: string): Promise<void> {
  await docClient.send(
    new DeleteCommand({
      TableName: TableName.NOTES,
      Key: { id },
    }),
  );
}

export async function getCharacterHistory(
  owner: string | null = null,
): Promise<CharacterHistory | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.CHARACTER_HISTORY,
      Key: { id: ownerKey(owner) },
    }),
  );
  return (result.Item as CharacterHistory) ?? null;
}

export async function upsertCharacterHistory(
  data: Omit<CharacterHistory, "updatedAt">,
): Promise<CharacterHistory> {
  const history: CharacterHistory = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHARACTER_HISTORY,
      Item: history,
    }),
  );

  return history;
}

// ─── CRUD: Character Change Log ──────────────────────────────────

export async function getCharacterChangeLog(
  characterId?: string,
): Promise<CharacterChangeEntry[]> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.CHANGE_LOGS,
    }),
  );
  const items = (result.Items as CharacterChangeEntry[]) ?? [];
  return items
    .filter((entry) => !characterId || entry.characterId === characterId)
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
}

export async function createCharacterChangeEntry(
  data: Omit<CharacterChangeEntry, "id">,
): Promise<CharacterChangeEntry> {
  const entry: CharacterChangeEntry = {
    ...data,
    id: crypto.randomUUID(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.CHANGE_LOGS,
      Item: entry,
    }),
  );

  return entry;
}

// ─── CRUD: Users ─────────────────────────────────────────────────

/**
 * Пользователь по токену сброса пароля. Нужен серверу: письмо со ссылкой
 * приходит человеку, который в этот момент никуда не вошёл, поэтому найти его
 * можно только по самому токену.
 *
 * Перебор таблицы здесь допустим: пользователей немного, а операция редкая —
 * только в момент перехода по ссылке из письма.
 */
export async function getUserByResetToken(
  token: string,
): Promise<User | null> {
  if (!token) return null;
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.USERS,
      FilterExpression: "resetToken = :token",
      ExpressionAttributeValues: { ":token": token },
    }),
  );
  const users = (result.Items as User[]) ?? [];
  return users[0] ?? null;
}

/**
 * Запись пользователя, вошедшего через Яндекс ID. Ищем по адресу почты: если
 * человек раньше заводил обычный аккаунт с тем же адресом, вход через Яндекс
 * приводит его в ту же учётку, а не создаёт вторую.
 */
export async function findOrCreateYandexUser(profile: {
  id: string;
  email: string;
}): Promise<User> {
  const existing = await getUserByEmail(profile.email);
  if (existing) {
    if (existing.deletionPending) throw new AccountDeletionPendingError();
    if (existing.yandexId !== profile.id) {
      try { await docClient.send(
        new UpdateCommand({
          TableName: TableName.USERS,
          Key: { id: existing.id },
          ConditionExpression: "attribute_exists(id) AND attribute_not_exists(deletionPending)",
          UpdateExpression: "set yandexId = :yandexId",
          ExpressionAttributeValues: { ":yandexId": profile.id },
        }),
      ); } catch (error) {
        if (isConditionalConflict(error)) throw new AccountDeletionPendingError();
        throw error;
      }
    }
    const current = await getUserById(existing.id);
    if (!current || current.deletionPending) throw new AccountDeletionPendingError();
    return current;
  }
  try {
    return await createUser({
      email: profile.email,
      passwordHash: "",
      provider: "yandex",
      yandexId: profile.id,
    });
  } catch (error) {
    if (!(error instanceof UserAlreadyExistsError)) throw error;
    const winner = await getUserByEmail(profile.email);
    if (!winner) throw error;
    if (winner.deletionPending) throw new AccountDeletionPendingError();
    return winner;
  }
}

/** New accounts claim their normalized email atomically with the user row. */
async function emailUserId(email: string): Promise<string> {
  const bytes = new TextEncoder().encode(email.trim().toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `email-${Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("")}`;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  const direct = await getUserById(await emailUserId(normalized));
  if (direct) return direct;
  // Existing UUID accounts keep their identifiers and all data references.
  for (const address of new Set([email.trim(), normalized])) {
    const result = await readAllPages(new QueryCommand({
      TableName: TableName.USERS,
      IndexName: IndexName.USERS_EMAIL,
      KeyConditionExpression: "#email = :email",
      ExpressionAttributeNames: { "#email": "email" },
      ExpressionAttributeValues: { ":email": address },
    }));
    for (const item of result.Items as User[]) {
      const current = await getUserById(item.id);
      if (current) return current;
    }
  }
  return null;
}

export async function getUserById(id: string): Promise<User | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.USERS,
      Key: { id },
      ConsistentRead: true,
    }),
  );
  return (result.Item as User) ?? null;
}

export class UserAlreadyExistsError extends Error {}
export class AccountDeletionPendingError extends Error {
  constructor() {
    super("Удаление аккаунта ещё не завершено. Повторите удаление из текущей сессии");
    this.name = "AccountDeletionPendingError";
  }
}
export class InvalidPasswordResetTokenError extends Error {
  constructor() {
    super("Недействительная или истёкшая ссылка для сброса пароля");
    this.name = "InvalidPasswordResetTokenError";
  }
}

export async function createUser(
  data: Pick<User, "email" | "passwordHash"> &
    Partial<Pick<User, "provider" | "yandexId">>,
): Promise<User> {
  if (await getUserByEmail(data.email)) throw new UserAlreadyExistsError("Пользователь с таким email уже существует");
  // Only registration pays for the legacy scan. Normal login uses keyed
  // reads; an unknown address must not trigger a full-table scan.
  // GSI consistency cannot establish uniqueness for pre-existing UUID rows.
  const legacy = await readAllPages(new ScanCommand({
    TableName: TableName.USERS, ConsistentRead: true,
    ProjectionExpression: "id, #email", ExpressionAttributeNames: { "#email": "email" },
  }));
  if ((legacy.Items as User[]).some(user => user.email?.trim().toLowerCase() === data.email.trim().toLowerCase())) {
    throw new UserAlreadyExistsError("Пользователь с таким email уже существует");
  }
  const user: User = {
    id: await emailUserId(data.email),
    email: data.email.trim().toLowerCase(),
    passwordHash: data.passwordHash,
    // The ID can be reused after deletion; old tokens must never become valid again.
    authVersion: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...(data.provider ? { provider: data.provider } : {}),
    ...(data.yandexId ? { yandexId: data.yandexId } : {}),
  };

  try {
    await docClient.send(new PutCommand({
      TableName: TableName.USERS, Item: user,
      ConditionExpression: "attribute_not_exists(id)",
    }));
  } catch (error) {
    if (isConditionalConflict(error)) throw new UserAlreadyExistsError("Пользователь с таким email уже существует");
    throw error;
  }

  return user;
}

export async function deleteUser(id: string): Promise<void> {
  await docClient.send(
    new DeleteCommand({
      TableName: TableName.USERS,
      Key: { id },
    }),
  );
}

export async function setActiveCharacterId(
  userId: string,
  characterId: string,
): Promise<void> {
  await docClient.send(
    new UpdateCommand({
      TableName: TableName.USERS,
      Key: { id: userId },
      UpdateExpression: "set activeCharacterId = :characterId",
      ExpressionAttributeValues: { ":characterId": characterId },
    }),
  );
}

export async function clearActiveCharacterId(userId: string): Promise<void> {
  await docClient.send(
    new UpdateCommand({
      TableName: TableName.USERS,
      Key: { id: userId },
      UpdateExpression: "remove activeCharacterId",
    }),
  );
}

export async function getActiveCharacter(
  userId: string,
  offline = false,
): Promise<Pf2eCharacter | null> {
  const user = await getUserById(userId);
  const characterId = user?.activeCharacterId;
  if (!characterId) return null;

  const character = await getCharacterById(characterId);
  if (!character || (!offline && character.userId !== userId)) return null;
  return character;
}

export async function updateUserPassword(
  id: string,
  passwordHash: string,
  expectedResetToken?: string,
): Promise<string> {
  const authVersion = crypto.randomUUID();
  try { await docClient.send(
    new UpdateCommand({
      TableName: TableName.USERS,
      Key: { id },
      ConditionExpression: "attribute_exists(id) AND attribute_not_exists(deletionPending)" +
        (expectedResetToken !== undefined ? " AND #resetToken = :expectedResetToken" : ""),
      UpdateExpression:
        "set passwordHash = :passwordHash, authVersion = :authVersion, #resetToken = :nullVal, resetTokenExpiry = :nullVal",
      ExpressionAttributeNames: {
        "#resetToken": "resetToken",
      },
      ExpressionAttributeValues: {
        ":passwordHash": passwordHash,
        ":authVersion": authVersion,
        ":nullVal": null,
        ...(expectedResetToken !== undefined ? { ":expectedResetToken": expectedResetToken } : {}),
      },
    }),
  ); } catch (error) {
    if (isConditionalConflict(error)) {
      const current = await getUserById(id);
      if (!current || current.deletionPending || expectedResetToken === undefined) throw new AccountDeletionPendingError();
      throw new InvalidPasswordResetTokenError();
    }
    throw error;
  }
  return authVersion;
}

export async function updateUserResetToken(
  id: string,
  resetToken: string,
  resetTokenExpiry: string,
): Promise<void> {
  try { await docClient.send(
    new UpdateCommand({
      TableName: TableName.USERS,
      Key: { id },
      ConditionExpression: "attribute_exists(id) AND attribute_not_exists(deletionPending)",
      UpdateExpression:
        "set #resetToken = :resetToken, resetTokenExpiry = :resetTokenExpiry",
      ExpressionAttributeNames: {
        "#resetToken": "resetToken",
      },
      ExpressionAttributeValues: {
        ":resetToken": resetToken,
        ":resetTokenExpiry": resetTokenExpiry,
      },
    }),
  ); } catch (error) {
    if (isConditionalConflict(error)) throw new AccountDeletionPendingError();
    throw error;
  }
}

export async function deleteUserCharacters(userId: string): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.CHARACTERS,
      FilterExpression: "userId = :userId",
      ExpressionAttributeValues: { ":userId": userId },
    }),
  );
  const characters = (result.Items as Pf2eCharacter[]) ?? [];
  await Promise.all(
    characters.map((c) =>
      docClient.send(
        new DeleteCommand({
          TableName: TableName.CHARACTERS,
          Key: { id: c.id },
        }),
      ),
    ),
  );
}

/** Удаление аккаунта всегда ограничено владельцем, включая архив и обмен. */
export async function deleteAccountData(userId: string): Promise<void> {
  if (!userId) throw new Error("Не указан владелец аккаунта");
  type Row = { id: string; characterId?: string };
  async function scan(table: TableName, owned = true): Promise<Row[]> {
    const rows: Row[] = [];
    let cursor: Record<string, unknown> | undefined;
    do {
      const page = await docClient.send(new ScanCommand({
        TableName: table,
        ...(owned ? {
          FilterExpression: "userId = :owner",
          ExpressionAttributeValues: { ":owner": userId },
        } : {}),
        ...(cursor ? { ExclusiveStartKey: cursor } : {}),
      }));
      rows.push(...((page.Items as Row[]) ?? []));
      cursor = page.LastEvaluatedKey;
    } while (cursor);
    return rows;
  }
  async function remove(table: TableName, rows: Row[]): Promise<void> {
    await Promise.all(rows.map(({ id }) => docClient.send(
      new DeleteCommand({ TableName: table, Key: { id } }),
    )));
  }
  const characters = await scan(TableName.CHARACTERS);
  const ids = new Set(characters.map((c) => c.id));
  const logs = (await scan(TableName.CHANGE_LOGS, false))
    .filter((log) => !!log.characterId && ids.has(log.characterId));
  const tables = await scan(TableName.TABLES);
  // Журнал ссылается на персонажа: удаляем его до самих персонажей,
  // чтобы повторный запрос после частичного сбоя мог закончить очистку.
  await remove(TableName.CHANGE_LOGS, logs);
  await Promise.all(tables.map((table) => deleteTableMoves(table.id)));
  await Promise.all([
    remove(TableName.CHARACTERS, characters),
    ...[TableName.INVENTORY, TableName.NOTES, TableName.STATES].map(async (table) =>
      remove(table, await scan(table)),
    ),
    remove(TableName.TABLES, tables),
    ...[TableName.EQUIPMENT, TableName.CHARACTER_HISTORY].map((table) =>
      remove(table, [{ id: ownerKey(userId) }]),
    ),
  ]);
}

export async function deleteAllInventory(): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({ TableName: TableName.INVENTORY }),
  );
  const items = (result.Items as InventoryItem[]) ?? [];
  await Promise.all(
    items.map((item) =>
      docClient.send(
        new DeleteCommand({
          TableName: TableName.INVENTORY,
          Key: { id: item.id },
        }),
      ),
    ),
  );
}

export async function deleteAllNotes(): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({ TableName: TableName.NOTES }),
  );
  const notes = (result.Items as Note[]) ?? [];
  await Promise.all(
    notes.map((note) =>
      docClient.send(
        new DeleteCommand({
          TableName: TableName.NOTES,
          Key: { id: note.id },
        }),
      ),
    ),
  );
}

export async function deleteAllChangeLogs(): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({ TableName: TableName.CHANGE_LOGS }),
  );
  const logs = (result.Items as CharacterChangeEntry[]) ?? [];
  await Promise.all(
    logs.map((log) =>
      docClient.send(
        new DeleteCommand({
          TableName: TableName.CHANGE_LOGS,
          Key: { id: log.id },
        }),
      ),
    ),
  );
}

// ─── CRUD: Состояния устройств ────────────────────────────────────

/**
 * Документ синхронизации: журнал мастера, бои, наборы снаряжения и прочее,
 * что живёт на устройстве целиком. Версия растёт при каждой записи — по ней
 * клиент понимает, что кто-то опередил.
 */
export interface StateDocument {
  id: string;
  userId: string;
  key: string;
  value: string;
  version: number;
  updatedAt: string;
}

function stateId(userId: string, key: string): string {
  return `${userId}:${key}`;
}

export async function getStateDocument(
  userId: string,
  key: string,
): Promise<StateDocument | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.STATES,
      Key: { id: stateId(userId, key) },
      ConsistentRead: true,
    }),
  );
  return (result.Item as StateDocument) ?? null;
}

export async function getStateDocuments(
  userId: string,
  keys: string[],
): Promise<StateDocument[]> {
  const found = await Promise.all(
    keys.map((key) => getStateDocument(userId, key)),
  );
  return found.filter((doc): doc is StateDocument => doc !== null);
}

/**
 * Запись документа. `baseVersion` — версия, от которой отталкивался клиент:
 * если на сервере уже новее, запись не проходит, и клиент разбирается сам.
 */
export async function putStateDocument(
  userId: string,
  key: string,
  value: string,
  baseVersion: number,
): Promise<{ ok: true; document: StateDocument } | { ok: false; document: StateDocument }> {
  const existing = await getStateDocument(userId, key);
  if (existing && existing.version !== baseVersion) {
    return { ok: false, document: existing };
  }
  if (!existing && baseVersion !== 0) {
    return { ok: false, document: {
      id: stateId(userId, key), userId, key, value: "", version: 0,
      updatedAt: new Date(0).toISOString(),
    } };
  }

  const document: StateDocument = {
    id: stateId(userId, key),
    userId,
    key,
    value,
    version: (existing?.version ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };

  try {
    await docClient.send(new PutCommand({
      TableName: TableName.STATES, Item: document,
      ConditionExpression: existing ? "#version = :version" : "attribute_not_exists(id)",
      ...(existing ? {
        ExpressionAttributeNames: { "#version": "version" },
        ExpressionAttributeValues: { ":version": baseVersion },
      } : {}),
    }));
  } catch (error) {
    if (!isConditionalConflict(error)) throw error;
    const current = await getStateDocument(userId, key);
    if (!current) throw error;
    return { ok: false, document: current };
  }

  return { ok: true, document };
}

export async function deleteStateDocuments(userId: string): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.STATES,
      FilterExpression: "userId = :owner",
      ExpressionAttributeValues: { ":owner": userId },
    }),
  );
  const documents = (result.Items as StateDocument[]) ?? [];
  await Promise.all(
    documents.map((doc) =>
      docClient.send(
        new DeleteCommand({
          TableName: TableName.STATES,
          Key: { id: doc.id },
        }),
      ),
    ),
  );
}

// ─── CRUD: Стол мастера ───────────────────────────────────────────

/**
 * Стол: карта, которую мастер выложил игрокам. Ключ — код приглашения, его
 * мастер диктует за столом. По коду карту читают без входа: у игроков свои
 * учётные записи, и лезть в чужую ради одной картинки незачем.
 *
 * Владелец записан, чтобы чужой стол нельзя было перебить своим: код занят
 * тем, кто его создал, пока он сам не уберёт карту.
 */
export interface TableDocument {
  /** Код приглашения, шесть знаков. */
  id: string;
  /** Мастер, которому принадлежит стол. */
  userId: string;
  /** Выжимка карты (см. lib/table-share.ts) строкой. */
  value: string;
  version: number;
  updatedAt: string;
}

export async function getTableDocument(code: string): Promise<TableDocument | null> {
  const result = await docClient.send(
    new GetCommand({ TableName: TableName.TABLES, Key: { id: code }, ConsistentRead: true }),
  );
  const table = (result.Item as TableDocument) ?? null;
  // Stop public reads immediately when deletion is fenced, before physical
  // cleanup finishes. Old invitation codes cannot expose a pending account.
  if (table && (await getUserById(table.userId))?.deletionPending) return null;
  return table;
}

/**
 * Выложить карту на стол. Если код занят другим мастером, запись не проходит:
 * иначе случайное совпадение кодов увело бы игроков на чужую карту.
 */
export async function putTableDocument(
  code: string,
  userId: string,
  value: string,
): Promise<{ ok: true; document: TableDocument } | { ok: false; reason: "taken" }> {
  const existing = await getTableDocument(code);
  if (existing && existing.userId !== userId) return { ok: false, reason: "taken" };

  const document: TableDocument = {
    id: code,
    userId,
    value,
    version: (existing?.version ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  try {
    await docClient.send(new PutCommand({
      TableName: TableName.TABLES, Item: document,
      ConditionExpression: existing ? "userId = :owner AND #version = :version" : "attribute_not_exists(id)",
      ...(existing ? {
        ExpressionAttributeNames: { "#version": "version" },
        ExpressionAttributeValues: { ":owner": userId, ":version": existing.version },
      } : {}),
    }));
  } catch (error) {
    if (!isConditionalConflict(error)) throw error;
    return { ok: false, reason: "taken" };
  }
  return { ok: true, document };
}

/** Убрать карту со стола. Чужой стол не трогаем. */
export async function deleteTableDocument(
  code: string,
  userId: string,
): Promise<boolean> {
  const existing = await getTableDocument(code);
  if (!existing || existing.userId !== userId) return false;
  await docClient.send(
    new DeleteCommand({ TableName: TableName.TABLES, Key: { id: code } }),
  );
  // Шаги игроков живут вместе со столом: закрыли стол — они больше ничьи.
  await deleteTableMoves(code);
  return true;
}

/* ── Шаги игроков ────────────────────────────────────────────────
 *
 * Обратная дорожка стола: игрок двигает свою фишку у себя, шаг ложится сюда,
 * мастер его подхватывает. Хранится рядом со столом, под тем же кодом с
 * приставкой: код стола — шесть букв и цифр, решётка в него попасть не может,
 * поэтому запись шагов и запись карты никогда не столкнутся.
 */

export interface TableMovesDocument {
  id: string;
  moves: TableMove[];
  version: number;
  updatedAt: string;
}

function movesKey(code: string): string {
  return `${code}#moves`;
}

export async function getTableMovesDocument(
  code: string,
): Promise<TableMovesDocument | null> {
  const result = await docClient.send(
    new GetCommand({ TableName: TableName.TABLES, Key: { id: movesKey(code) }, ConsistentRead: true }),
  );
  const item = result.Item as Partial<TableMovesDocument> | undefined;
  if (!item) return null;
  return {
    id: movesKey(code),
    moves: parseMoves(item.moves),
    version: typeof item.version === "number" ? item.version : 0,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "",
  };
}

/** Записать шаг игрока. Прежний шаг той же фишки затирается. */
export async function pushTableMove(
  code: string,
  move: TableMove,
): Promise<TableMovesDocument> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const existing = await getTableMovesDocument(code);
    const document: TableMovesDocument = {
      id: movesKey(code),
      moves: mergeMove(existing?.moves ?? [], move),
      version: (existing?.version ?? 0) + 1,
      updatedAt: move.at,
    };
    try {
      await docClient.send(new PutCommand({
        TableName: TableName.TABLES, Item: document,
        ConditionExpression: existing ? "#version = :version" : "attribute_not_exists(id)",
        ...(existing ? {
          ExpressionAttributeNames: { "#version": "version" },
          ExpressionAttributeValues: { ":version": existing.version },
        } : {}),
      }));
      return document;
    } catch (error) {
      if (!isConditionalConflict(error) || attempt === 7) throw error;
    }
  }
  throw new Error("Concurrent table moves could not be saved");
}

async function deleteTableMoves(code: string): Promise<void> {
  await docClient.send(
    new DeleteCommand({ TableName: TableName.TABLES, Key: { id: movesKey(code) } }),
  );
}

/** Все столы мастера — нужны при удалении учётной записи. */
export async function deleteUserTables(userId: string): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({
      TableName: TableName.TABLES,
      FilterExpression: "userId = :owner",
      ExpressionAttributeValues: { ":owner": userId },
    }),
  );
  const documents = (result.Items as TableDocument[]) ?? [];
  await Promise.all(
    documents.map((doc) =>
      docClient.send(
        new DeleteCommand({ TableName: TableName.TABLES, Key: { id: doc.id } }),
      ),
    ),
  );
}

// ─── CRUD: Equipment ──────────────────────────────────────────────

/** Ключ записи владельца: в офлайне общий, на сервере — свой у каждого. */
export function ownerKey(owner: string | null): string {
  return owner ?? "default";
}

export async function getEquipmentState(
  owner: string | null = null,
): Promise<EquipmentState | null> {
  const result = await docClient.send(
    new GetCommand({
      TableName: TableName.EQUIPMENT,
      Key: { id: ownerKey(owner) },
    }),
  );
  return (result.Item as EquipmentState) ?? null;
}

export async function upsertEquipmentState(
  data: Omit<EquipmentState, "updatedAt">,
): Promise<EquipmentState> {
  const state: EquipmentState = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: TableName.EQUIPMENT,
      Item: state,
    }),
  );

  return state;
}

export async function deleteAllEquipment(): Promise<void> {
  const result = await readAllPages(
    new ScanCommand({ TableName: TableName.EQUIPMENT }),
  );
  const items = (result.Items as EquipmentState[]) ?? [];
  await Promise.all(
    items.map((item) =>
      docClient.send(
        new DeleteCommand({
          TableName: TableName.EQUIPMENT,
          Key: { id: item.id },
        }),
      ),
    ),
  );
}
