/**
 * Общая логика API: одни и те же обработчики обслуживают и офлайн-режим, и
 * настоящий сервер.
 *
 * Раньше вся логика жила в перехватчике fetch (`lib/local-api.ts`) и работала
 * только в браузере поверх localStorage. Теперь она вынесена сюда и ничего не
 * знает ни про окно, ни про Next.js: на входе метод, адрес, тело и контекст
 * запроса, на выходе — статус и данные.
 *
 * Сессия приходит извне. В офлайне её хранит localStorage, на сервере —
 * подписанная кука. Обработчик её только читает и просит изменить, а как
 * именно она хранится, решает обёртка (`lib/local-api.ts` или маршрут
 * `app/api/[...path]/route.ts`).
 */
import { applyRunes } from "@/lib/item-runes";
import {
  MAX_BLOB_BYTES,
  base64Bytes,
  blobBackend,
  blobRef,
  getBlob,
  parseDataUrl,
  putBlob,
  toDataUrl,
} from "@/lib/blob-store";
import {
  pf2eCharacterSchema,
  inventoryItemSchema,
  noteSchema,
  characterHistorySchema,
  characterChangeEntrySchema,
  equipActionSchema,
  createCharacterSchema,
  registerSchema,
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validation";
import {
  getAllCharacters,
  createCharacter,
  getCharacterById,
  getPf2eCharacter,
  upsertPf2eCharacter,
  archiveCurrentCharacter,
  getArchivedCharacters,
  getArchivedCharacterById,
  restoreCharacter,
  resetToNewCharacter,
  resetCharacterLevels,
  deleteCharacter,
  getAllInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  getInventoryItemById,
  getOrCreateCoinsItem,
  getRunePrice,
  getAllNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  getCharacterHistory,
  upsertCharacterHistory,
  getCharacterChangeLog,
  createCharacterChangeEntry,
  getUserByEmail,
  getUserById,
  getUserByResetToken,
  createUser,
  UserAlreadyExistsError,
  AccountDeletionPendingError,
  InvalidPasswordResetTokenError,
  deleteUser,
  setActiveCharacterId,
  clearActiveCharacterId,
  getActiveCharacter,
  updateUserPassword,
  updateUserResetToken,
  deleteAccountData,
  getAllServices,
  createService,
  updateService,
  deleteService,
  getSlotForEquipType,
  getEquipmentState,
  upsertEquipmentState,
  ownerKey,
  getStateDocuments,
  putStateDocument,
  getTableDocument,
  putTableDocument,
  deleteTableDocument,
  getTableMovesDocument,
  pushTableMove,
  type EquipmentSlot,
  type EquipmentState,
  type EquipSlotType,
  type Note,
  type Pf2eCharacter,
} from "@/lib/models";
import { mockCharacters } from "@/lib/mock-data";
import { diffCharacters, generateSummary } from "@/lib/character-diff";
import { parseRuneBonuses } from "@/lib/combat-stats";
import { computeMeleeAttack, computeRangedAttack } from "@/lib/attack-utils";
import { buildSearchIndex } from "@/lib/search-index";
import { isSyncKey, tooLarge, MAX_DOCUMENT_BYTES } from "@/lib/sync-core";
import {
  PROJECTED_KEYS,
  isProjectedKey,
  projectTable,
  applyTable,
  fingerprint,
  validateTableUpdate,
  ProjectionError,
} from "@/lib/db-projection";
import { isTableCode, normalizeTableCode } from "@/lib/table-share";
import { parseMove } from "@/lib/table-moves";
import { hashPassword, checkPassword } from "@/lib/passwords";
import { buildResetMessage, resetLink, sendMail } from "@/lib/mailer";
import { yandexEnabled } from "@/lib/oauth-yandex";
import { withStateLock, StateBusyError } from "@/lib/db-lock";
import { afterDataCommit, runDataRequest, DataStoreError, type DataRequest } from "@/lib/db-context";
import { isDatabaseAvailable } from "@/lib/db";
// ---------------------------------------------------------------------------
// Контекст запроса
// ---------------------------------------------------------------------------

export interface ApiSession {
  userId: string;
  email: string;
  authVersion?: string;
}

/**
 * Контекст одного запроса. Сессия читается полем, изменение просится вызовом:
 * обёртка сама решит, писать ли куку или localStorage.
 */
export interface ApiRequestContext {
  session: ApiSession | null;
  setSession(next: ApiSession | null): void;
  /**
   * Офлайн-режим: одно устройство, один игрок, вход не обязателен. На сервере
   * это false — там без входа отдавать чужие данные нельзя.
   */
  offline: boolean;
  operationId?: string;
}

/**
 * Пустая экипировка: ни одного надетого предмета. Возвращается, когда у
 * игрока ещё нет своей экипировки, вместо демонстрационного набора.
 */
const EMPTY_EQUIPMENT: EquipmentState = {
  id: "default",
  slots: {
    armor: null,
    melee_1: null,
    melee_2: null,
    ranged: null,
    amulet: null,
    boots: null,
    gloves: null,
    belt: null,
    hat: null,
    ring_1: null,
    ring_2: null,
  },
  runes: {
    armor: null,
    melee_1: null,
    melee_2: null,
    ranged: null,
    amulet: null,
    boots: null,
    gloves: null,
    belt: null,
    hat: null,
    ring_1: null,
    ring_2: null,
  },
  updatedAt: "",
};

/** Учётка офлайнового игрока: под ней работают настольная и телефонная сборки. */
export const DEFAULT_EMAIL = "player@local";

/**
 * Владелец данных для этого запроса.
 *
 * В офлайне владельца нет: устройство своё, игрок один, и делить нечего —
 * возвращаем null, и выборки идут без фильтра, включая записи прежних версий.
 * На сервере владелец обязателен: без него чужой инвентарь и заметки видеть
 * нельзя, поэтому обработчики отвечают отказом.
 */
function ownerOf(ctx: ApiRequestContext): string | null {
  return ctx.offline ? null : (ctx.session?.userId ?? null);
}

/** Признак «на сервере и не вошёл» — общая причина отказа. */
function needsLogin(ctx: ApiRequestContext): boolean {
  return !ctx.offline && !ctx.session;
}

/** Legacy offline records may be ownerless; server records must always belong to the caller. */
async function characterAccess(ctx: ApiRequestContext, id: string): Promise<ApiResult | null> {
  if (ctx.offline) return null;
  if (!ctx.session) return err("Не авторизован", 401);
  const character = await getCharacterById(id) ?? await getArchivedCharacterById(id);
  if (!character || character.userId !== ctx.session.userId) {
    return err("Персонаж не найден", 404);
  }
  return null;
}

export interface ApiResult {
  status: number;
  body: unknown;
}

function ok(body: unknown, status = 200): ApiResult {
  return { status, body };
}

function err(message: string, status: number, details?: unknown): ApiResult {
  return details !== undefined
    ? { status, body: { error: message, details } }
    : { status, body: { error: message } };
}

const DEFAULT_SLOTS: Record<EquipmentSlot, string | null> = {
  armor: null,
  melee_1: null,
  melee_2: null,
  ranged: null,
  amulet: null,
  boots: null,
  gloves: null,
  belt: null,
  hat: null,
  ring_1: null,
  ring_2: null,
};

function getDefaultEquipmentState(owner: string | null): EquipmentState {
  return {
    id: ownerKey(owner),
    slots: { ...DEFAULT_SLOTS },
    runes: Object.fromEntries(
      Object.keys(DEFAULT_SLOTS).map((k) => [k, null]),
    ) as Record<EquipmentSlot, Record<string, string> | null>,
    updatedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Обработчики маршрутов
// ---------------------------------------------------------------------------

async function handleAuth(
  path: string,
  method: string,
  body: unknown,
  ctx: ApiRequestContext,
): Promise<ApiResult | null> {
  try {
    if (!ctx.offline && ctx.session &&
        !(path === "/api/auth/account" && method === "DELETE")) {
      if ((await getUserById(ctx.session.userId))?.deletionPending) throw new AccountDeletionPendingError();
    }
    if (path === "/api/auth/me" && method === "GET") {
      const session = ctx.session;
      if (!session) return { status: 401, body: { user: null } };
      return ok({ user: { id: session.userId, email: session.email } });
    }

    if (path === "/api/auth/login" && method === "POST") {
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const user = await getUserByEmail(parsed.data.email);
      if (!user) return err("Неверный email или пароль", 401);
      const check = await checkPassword(parsed.data.password, user.passwordHash);
      if (!check.ok) return err("Неверный email или пароль", 401);
      const current = await getUserById(user.id);
      if (!current || current.passwordHash !== user.passwordHash || current.authVersion !== user.authVersion) return err("Неверный email или пароль", 401);
      if (current.deletionPending) throw new AccountDeletionPendingError();
      // Запись из прежних сборок хранила пароль открытым — переводим на хеш.
      if (check.needsUpgrade) {
        user.authVersion = await updateUserPassword(user.id, await hashPassword(parsed.data.password));
      }
      ctx.setSession({ userId: user.id, email: user.email, authVersion: user.authVersion });
      return ok({ user: { id: user.id, email: user.email } });
    }

    if (path === "/api/auth/register" && method === "POST") {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const existing = await getUserByEmail(parsed.data.email);
      if (existing) {
        return err("Пользователь с таким email уже существует", 409);
      }
      try {
        const user = await createUser({
          email: parsed.data.email,
          passwordHash: await hashPassword(parsed.data.password),
        });
        ctx.setSession({ userId: user.id, email: user.email, authVersion: user.authVersion });
        return ok({ user: { id: user.id, email: user.email } }, 201);
      } catch (error) {
        if (error instanceof UserAlreadyExistsError) return err(error.message, 409);
        throw error;
      }
    }

    if (path === "/api/auth/token" && method === "POST") {
      // Настольная и телефонная версии не могут пользоваться кукой: они живут на
      // своей схеме, а сервер чужой. Поэтому им выдаётся токен, который они
      // прикладывают к каждому запросу синхронизации.
      if (ctx.offline) return err("Недоступно в офлайне", 400);
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const user = await getUserByEmail(parsed.data.email);
      if (!user) return err("Неверный email или пароль", 401);
      const check = await checkPassword(parsed.data.password, user.passwordHash);
      if (!check.ok) return err("Неверный email или пароль", 401);
      const current = await getUserById(user.id);
      if (!current || current.passwordHash !== user.passwordHash || current.authVersion !== user.authVersion) return err("Неверный email или пароль", 401);
      if (current.deletionPending) throw new AccountDeletionPendingError();
      if (check.needsUpgrade) {
        user.authVersion = await updateUserPassword(user.id, await hashPassword(parsed.data.password));
      }
      // Сам токен подписывает обёртка: ядро про подпись ничего не знает.
      return ok({ issueTokenFor: { userId: user.id, email: user.email, authVersion: user.authVersion, accountCreatedAt: user.createdAt } });
    }

    if (path === "/api/auth/providers" && method === "GET") {
      // Экран входа спрашивает, показывать ли кнопку «Войти через Яндекс».
      return ok({ password: true, yandex: !ctx.offline && yandexEnabled() });
    }

    if (path === "/api/auth/logout" && method === "POST") {
      ctx.setSession(null);
      return ok({ success: true });
    }

    if (path === "/api/auth/change-password" && method === "POST") {
      const session = ctx.session;
      if (!session) return err("Не авторизован", 401);
      const parsed = changePasswordSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const user = await getUserById(session.userId);
      if (!user) return err("Пользователь не найден", 404);
      if (user.deletionPending) throw new AccountDeletionPendingError();
      const current = await checkPassword(
        parsed.data.currentPassword,
        user.passwordHash,
      );
      if (!current.ok) return err("Неверный текущий пароль", 400);
      const authVersion = await updateUserPassword(
        session.userId,
        await hashPassword(parsed.data.newPassword),
      );
      ctx.setSession({ userId: session.userId, email: session.email, authVersion });
      return ok({ success: true });
    }

    if (path === "/api/auth/forgot-password" && method === "POST") {
      const parsed = forgotPasswordSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const user = await getUserByEmail(parsed.data.email);
      const response = ok({
        success: true,
        message: "Если аккаунт с таким email существует, письмо со ссылкой уже отправлено",
      });
      if (!user || user.deletionPending) return response;
      const resetToken = crypto.randomUUID();
      const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      try { await updateUserResetToken(user.id, resetToken, expiry); }
      catch (error) {
        // The public reset form must not reveal that an address is being deleted.
        if (error instanceof AccountDeletionPendingError) return response;
        throw error;
      }

      // В офлайне письма слать некому и незачем: ссылку показываем на месте.
      if (ctx.offline) {
        return ok({
          success: true,
          message: "Ссылка для смены пароля готова",
          resetToken,
        });
      }

      // На сервере токен наружу не отдаём — только письмом на почту владельца.
      await afterDataCommit(async () => {
        const link = resetLink(resetToken);
        const result = await sendMail(user.email, buildResetMessage(link));
        if (!result.sent) {
          console.warn("Письмо восстановления не отправлено:", result.reason);
        }
      });
      return ok({
        success: true,
        message:
          "Если аккаунт с таким email существует, письмо со ссылкой уже отправлено",
      });
    }

    if (path === "/api/auth/reset-password" && method === "POST") {
      const parsed = resetPasswordSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const { token, password } = parsed.data;
      const session = ctx.session;
      // Владельца ищем по самому токену: человек переходит по ссылке из письма,
      // никуда не войдя. Остальные ветки — для офлайна, где пользователь один.
      let userId: string | null = null;
      const byToken = await getUserByResetToken(token);
      if (byToken) userId = byToken.id;
      if (!userId && session) {
        const user = await getUserById(session.userId);
        if (user?.resetToken === token) userId = user.id;
      }
      if (!userId) {
        const user = await getUserByEmail(DEFAULT_EMAIL);
        if (user?.resetToken === token) userId = user.id;
      }
      if (!userId) {
        return err("Недействительная или истёкшая ссылка для сброса пароля", 400);
      }
      const user = await getUserById(userId);
      if (!user) return err("Пользователь не найден", 404);
      if (user.deletionPending) throw new AccountDeletionPendingError();
      if (user.resetToken !== token) throw new InvalidPasswordResetTokenError();
      if (user.resetTokenExpiry && new Date(user.resetTokenExpiry) < new Date()) {
        return err("Срок действия ссылки истёк", 400);
      }
      await updateUserPassword(userId, await hashPassword(password), token);
      ctx.setSession(null);
      return ok({ success: true });
    }

    if (path === "/api/auth/account" && method === "DELETE") {
      const session = ctx.session;
      if (!session) return err("Не авторизован", 401);
      if (ctx.offline) return err("Удаление аккаунта выполняется на сервере", 400);
      await deleteAccountData(session.userId);
      await deleteUser(session.userId);
      ctx.setSession(null);
      return ok({ success: true });
    }

    return null;
  } catch (error) {
    if (error instanceof AccountDeletionPendingError) return err(error.message, 409);
    if (error instanceof InvalidPasswordResetTokenError) return err(error.message, 400);
    throw error;
  }
}

async function handleCharacterGet(
  characterId: string | null,
  owner: string | null,
): Promise<ApiResult> {
  const character: Pf2eCharacter | null = characterId
    ? await getCharacterById(characterId)
    : await getPf2eCharacter();

  // Демо-персонажа больше нет: если персонаж не найден, возвращаем null,
  // и экраны показывают приглашение создать персонажа.
  if (!character) {
    return ok(null);
  }

  const [equipment, items] = await Promise.all([
    getEquipmentState(owner),
    getAllInventoryItems(owner),
  ]);

  let equipmentBonuses = {
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
  };
  if (equipment && items) {
    equipmentBonuses = parseRuneBonuses(equipment, items);
  }

  const meleeAttack = computeMeleeAttack(
    character,
    equipment,
    items,
    equipmentBonuses,
  );
  const rangedAttack = computeRangedAttack(
    character,
    equipment,
    items,
    equipmentBonuses,
  );

  const emptyAttack = { name: "", bonus: 0, damage: "", traits: "" };

  const meleeAttacks =
    character.meleeAttacks.length > 0
      ? character.meleeAttacks.map((atk, i) =>
          i === 0 && meleeAttack ? { ...meleeAttack } : atk,
        )
      : meleeAttack
        ? [meleeAttack, { ...emptyAttack }, { ...emptyAttack }]
        : [{ ...emptyAttack }, { ...emptyAttack }, { ...emptyAttack }];

  const rangedAttacks =
    character.rangedAttacks.length > 0
      ? character.rangedAttacks.map((atk, i) =>
          i === 0 && rangedAttack ? { ...rangedAttack } : atk,
        )
      : rangedAttack
        ? [rangedAttack, { ...emptyAttack }, { ...emptyAttack }]
        : [{ ...emptyAttack }, { ...emptyAttack }, { ...emptyAttack }];

  return ok({
    ...character,
    meleeAttacks,
    rangedAttacks,
    _equipmentBonuses: equipmentBonuses,
  });
}

async function handleCharacterPut(
  characterId: string,
  body: unknown,
  ctx: ApiRequestContext,
): Promise<ApiResult> {
  const parsed = pf2eCharacterSchema.safeParse(body);
  if (!parsed.success)
    return err("Некорректные данные", 400, parsed.error.flatten());

  let oldCharacter: Pf2eCharacter | null;
  if (characterId === "default") {
    oldCharacter = await getPf2eCharacter();
  } else {
    oldCharacter = await getCharacterById(characterId);
    const session = ctx.session;
    if (!session) return err("Не авторизован", 401);
    if (!ctx.offline && oldCharacter?.userId !== session.userId) {
      return err("Доступ запрещён", 403);
    }
  }

  // Схема валидации не содержит userId, поэтому сохраняем привязку к
  // пользователю из существующего персонажа — иначе он «выпадает» из
  // личного кабинета после редактирования.
  const newCharacter = await upsertPf2eCharacter({
    id: characterId,
    ...parsed.data,
    userId: oldCharacter?.userId,
  } as Omit<Pf2eCharacter, "updatedAt">);

  if (oldCharacter) {
    const changes = diffCharacters(oldCharacter, newCharacter);
    if (changes.length > 0) {
      const summary = generateSummary(changes);
      await createCharacterChangeEntry({
        characterId,
        timestamp: new Date().toISOString(),
        summary,
        changes,
      });
    }
  }

  return ok(newCharacter);
}

async function handleEquipmentPost(
  body: unknown,
  owner: string | null,
): Promise<ApiResult> {
  const parsed = equipActionSchema.safeParse(body);
  if (!parsed.success)
    return err("Некорректные данные", 400, parsed.error.flatten());

  const { action, itemId, slot, runes } = parsed.data;
  const existing = await getEquipmentState(owner);
  const state = existing ?? getDefaultEquipmentState(owner);

  if (action === "equip") {
    if (!itemId) return err("Параметр itemId обязателен", 400);
    const items = await getAllInventoryItems(owner);
    const item = items.find((i) => i.id === itemId);
    if (!item) return err("Предмет не найден в инвентаре", 404);
    if (item.quantity < 1) return err("Предмет отсутствует в инвентаре", 400);

    const equipType = (item.equipSlot ?? null) as EquipSlotType;
    const allowedSlots = getSlotForEquipType(equipType);
    if (allowedSlots.length > 0 && !allowedSlots.includes(slot)) {
      return err("Предмет нельзя экипировать в этот слот", 400);
    }

    // Руны принадлежат предмету: при надевании подставляем его собственные,
    // а не то, что осталось в слоте от прежнего оружия.
    state.runes[slot] =
      item.runes && Object.keys(item.runes).length > 0
        ? { ...item.runes }
        : null;
    state.slots[slot] = itemId;
  } else if (action === "unequip") {
    // Снятие не стирает руны: они остаются на предмете в инвентаре.
    state.slots[slot] = null;
    state.runes[slot] = null;
  } else if (action === "set-runes") {
    const selection = (runes as Record<string, string>) ?? null;
    const equippedId = state.slots[slot];
    if (equippedId) {
      // Пишем руны на сам предмет и обновляем его название под новый набор.
      const item = await getInventoryItemById(equippedId);
      if (item) {
        if (owner && item.userId !== owner) return err("Доступ запрещён", 403);
        await updateInventoryItem(equippedId, applyRunes(item, selection));
      }
    }
    state.runes[slot] = selection;
  }

  const updated = await upsertEquipmentState(state);
  return ok(updated);
}

async function handleInventorySell(
  body: unknown,
  owner: string | null,
): Promise<ApiResult> {
  const data = body as { id?: unknown; quantity?: unknown };
  const id = typeof data?.id === "string" ? data.id : "";
  const quantity =
    typeof data?.quantity === "number" && Number.isInteger(data.quantity)
      ? data.quantity
      : 0;
  if (!id || quantity <= 0) return err("Некорректные данные", 400);

  const item = await getInventoryItemById(id);
  if (!item) return err("Предмет не найден", 404);
  if (owner && item.userId !== owner) return err("Доступ запрещён", 403);
  if (item.quantity < quantity) {
    return err(
      `Недостаточно предметов. Есть: ${item.quantity}, продаётся: ${quantity}`,
      400,
    );
  }

  // Руны нанесены на предмет, поэтому их стоимость считается по нему —
  // независимо от того, надет он сейчас или лежит в сумке.
  const runeValue = getRunePrice(item.runes ?? null);
  let equippedSlot: EquipmentSlot | null = null;
  const equipmentState =
    (await getEquipmentState(owner)) ?? getDefaultEquipmentState(owner);
  for (const slot of Object.keys(equipmentState.slots) as EquipmentSlot[]) {
    if (equipmentState.slots[slot] === id) {
      equippedSlot = slot;
      break;
    }
  }

  const totalPrice = Math.floor((item.price + runeValue) * quantity * 0.8);
  const coinsItem = await getOrCreateCoinsItem(owner);
  await updateInventoryItem(coinsItem.id, {
    quantity: coinsItem.quantity + totalPrice,
  });

  if (quantity >= item.quantity) {
    await deleteInventoryItem(id);
    if (equippedSlot) {
      equipmentState.slots[equippedSlot] = null;
      equipmentState.runes[equippedSlot] = null;
      await upsertEquipmentState(equipmentState);
    }
  } else {
    await updateInventoryItem(id, { quantity: item.quantity - quantity });
  }

  return ok({
    success: true,
    price: totalPrice,
    remainingQuantity: item.quantity - quantity,
  });
}

async function handleShopPurchase(
  body: unknown,
  owner: string | null,
): Promise<ApiResult> {
  const parsed = inventoryItemSchema.safeParse(body);
  if (!parsed.success)
    return err("Некорректные данные", 400, parsed.error.flatten());
  const data = parsed.data;

  const coinsItem = await getOrCreateCoinsItem(owner);
  if (coinsItem.quantity < data.price) {
    return err(
      `Недостаточно монет. Нужно: ${data.price}, есть: ${coinsItem.quantity}`,
      400,
    );
  }
  await updateInventoryItem(coinsItem.id, {
    quantity: coinsItem.quantity - data.price,
  });
  const item = await createInventoryItem(data);
  return ok(item, 201);
}

export async function routeRequest(
  method: string,
  url: URL,
  body: unknown,
  ctx: ApiRequestContext,
): Promise<ApiResult> {
  // Invitation-based moves may be anonymous. Serialize them with the master's
  // writes/deletion, and re-check the table inside the lease before publishing.
  if (!ctx.offline && method === "POST" && url.pathname.replace(/\/+$/, "") === "/api/table/move") {
    const candidate = (body as { code?: unknown } | null)?.code;
    const code = normalizeTableCode(typeof candidate === "string" ? candidate : "");
    const table = isTableCode(code) ? await getTableDocument(code) : null;
    if (table) {
      try {
        return await withStateLock(table.userId, (assertLease, lease) => runDataRequest({
          owner: table.userId, authVersion: ctx.session?.authVersion, method, path: url.pathname,
          body, operationId: ctx.operationId, lease, beforeCommit: assertLease,
          account: { id: table.userId, matchAuthVersion: false }, publicTable: code,
        }, () => routeRequestUnlocked(method, url, body, ctx, assertLease)));
      } catch (error) {
        if (error instanceof StateBusyError) return err(error.message, 503);
        if (error instanceof DataStoreError) return err(error.message, error.status);
        throw error;
      }
    }
  }
  if (ctx.offline || !ctx.session) return routeRequestUnlocked(method, url, body, ctx);
  const request: DataRequest = { owner: ctx.session.userId, authVersion: ctx.session.authVersion,
    method, path: url.pathname.replace(/\/+$/, "") + url.search, body, operationId: ctx.operationId,
    account: { id: ctx.session.userId, authVersion: ctx.session.authVersion, matchAuthVersion: true,
      allowPending: method === "DELETE" && url.pathname.replace(/\/+$/, "") === "/api/auth/account" },
  };
  try {
    // Keep the lease until atomic publication, including staged chunk writes.
    if (method !== "GET" || url.pathname.replace(/\/+$/, "") === "/api/state") {
      return await withStateLock(ctx.session.userId, (assertLease, lease) =>
        runDataRequest({ ...request, lease, beforeCommit: assertLease },
          () => routeRequestUnlocked(method, url, body, ctx, assertLease)));
    }
    return await runDataRequest(request, () => routeRequestUnlocked(method, url, body, ctx));
  } catch (error) {
    if (error instanceof StateBusyError) return err(error.message, 503);
    if (error instanceof DataStoreError) return err(error.message, error.status);
    throw error;
  }
}

async function routeRequestUnlocked(
  method: string,
  url: URL,
  body: unknown,
  ctx: ApiRequestContext,
  assertLease: () => void = () => {},
): Promise<ApiResult> {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const params = url.searchParams;

  // --- Авторизация -----------------------------------------------------
  const authResult = await handleAuth(path, method, body, ctx);
  if (authResult) return authResult;

  // --- Здоровье ---------------------------------------------------------
  if (path === "/api/health") {
    const available = await isDatabaseAvailable();
    return ok({
      status: available ? "ok" : "unavailable",
      database:
        typeof window === "undefined"
          ? process.env.YDB_ENDPOINT
            ? "ydb"
            : "memory"
          : "localStorage",
      // Где лежат картинки карт: `s3` — бакет настроен, `ydb` — таблица базы.
      blobs: blobBackend(),
    }, available ? 200 : 503);
  }

  // Legacy single-character routes are private on the server as well.
  if (needsLogin(ctx) && (path.startsWith("/api/character") || path === "/api/search")) {
    return err("Не авторизован", 401);
  }

  // --- Активный персонаж ------------------------------------------------
  if (path === "/api/active-character") {
    const session = ctx.session;
    if (method === "GET") {
      if (!session) return ok({ character: null });
      const character = await getActiveCharacter(session.userId, ctx.offline);
      if (!character) return ok({ character: null });
      return ok({
        character: {
          id: character.id,
          name: character.name,
          heritage: character.heritage,
          characterClass: character.characterClass,
          level: character.level,
          skills: character.skills ?? null,
          gender: character.gender ?? null,
          versatileHeritage: character.versatileHeritage ?? null,
        },
      });
    }
    if (method === "PUT") {
      if (!session) return err("Не авторизован", 401);
      const data = body as { characterId?: unknown };
      const characterId =
        typeof data?.characterId === "string" ? data.characterId : "";
      if (!characterId) return err("Некорректные данные", 400);
      const character = await getCharacterById(characterId);
      if (!character || (!ctx.offline && character.userId !== session.userId)) {
        return err("Персонаж не найден", 404);
      }
      await setActiveCharacterId(session.userId, characterId);
      return ok({ success: true });
    }
    if (method === "DELETE") {
      if (!session) return err("Не авторизован", 401);
      await clearActiveCharacterId(session.userId);
      return ok({ success: true });
    }
  }

  // --- Список персонажей ------------------------------------------------
  if (path === "/api/characters") {
    const session = ctx.session;
    if (method === "GET") {
      // В офлайне список персонажей показывается и без входа: устройство своё.
      // На сервере без сессии список чужой — отказываем.
      if (!session) {
        return ctx.offline ? ok(mockCharacters) : err("Не авторизован", 401);
      }
      return ok(await getAllCharacters(ctx.offline ? undefined : session.userId));
    }
    if (method === "POST") {
      if (!session) return err("Не авторизован", 401);
      const existing = await getAllCharacters(ctx.offline ? undefined : session.userId);
      if (existing.length >= 5) {
        return err("Максимум 5 персонажей", 400);
      }
      const parsed = createCharacterSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const character = await createCharacter({
        name: parsed.data.name,
        heritage: parsed.data.race,
        versatileHeritage: parsed.data.heritage,
        gender: parsed.data.gender,
        characterClass: parsed.data.class,
        userId: session.userId,
      });
      return ok(character, 201);
    }
  }

  // --- Архив персонажей (восстановление/удаление) -----------------------
  const archiveMatch = path.match(/^\/api\/characters\/archive\/([^/]+)$/);
  if (archiveMatch) {
    const id = decodeURIComponent(archiveMatch[1]);
    const session = ctx.session;
    if (!session) return err("Не авторизован", 401);
    const archived = await getArchivedCharacterById(id);
    if (!archived) return err("Архивированный персонаж не найден", 404);
    if (!ctx.offline && archived.userId !== session.userId) {
      return err("Доступ запрещён", 403);
    }
    if (method === "POST") {
      const restored = await restoreCharacter(id);
      return ok(restored);
    }
    if (method === "DELETE") {
      await deleteCharacter(id);
      return ok({ success: true });
    }
  }

  // --- Персонаж по id ---------------------------------------------------
  const charByIdMatch = path.match(/^\/api\/characters\/([^/]+)$/);
  if (charByIdMatch && charByIdMatch[1] !== "archive") {
    const id = decodeURIComponent(charByIdMatch[1]);
    const character = await getCharacterById(id);
    if (method === "GET" || method === "PATCH") {
      if (!character) return err("Персонаж не найден", 404);
      const session = ctx.session;
      if (!session) return err("Не авторизован", 401);
      if (!ctx.offline && character.userId !== session.userId) {
        return err("Доступ запрещён", 403);
      }
      return ok(character);
    }
    if (method === "DELETE") {
      if (!character) return err("Персонаж не найден", 404);
      const session = ctx.session;
      if (!session) return err("Не авторизован", 401);
      if (!ctx.offline && character.userId !== session.userId) {
        return err("Доступ запрещён", 403);
      }
      await deleteCharacter(id);
      return ok({ success: true });
    }
  }

  // --- Лист персонажа ---------------------------------------------------
  if (path === "/api/character") {
    if (method === "GET" && !ctx.offline && !params.get("characterId")) {
      const active = ctx.session ? await getActiveCharacter(ctx.session.userId) : null;
      if (!active) return ok(null);
      return handleCharacterGet(active.id, ownerOf(ctx));
    }
    const denied = await characterAccess(ctx, params.get("characterId") || "default");
    if (denied) return denied;
    if (method === "GET") {
      return handleCharacterGet(params.get("characterId"), ownerOf(ctx));
    }
    if (method === "PUT") {
      return handleCharacterPut(
        params.get("characterId") || "default",
        body,
        ctx,
      );
    }
  }

  if (path === "/api/character/archive" && method === "POST") {
    const session = ctx.session;
    if (!session) return err("Не авторизован", 401);
    const data = body as { characterId?: unknown } | null;
    const characterId =
      typeof data?.characterId === "string" ? data.characterId : undefined;
    const denied = await characterAccess(ctx, characterId || "default");
    if (denied) return denied;
    if (characterId) {
      const current = await getCharacterById(characterId);
      if (!ctx.offline && current && current.userId !== session.userId) {
        return err("Доступ запрещён", 403);
      }
    }
    try {
      const archiveId = await archiveCurrentCharacter(characterId);
      await createCharacterChangeEntry({
        characterId: archiveId,
        timestamp: new Date().toISOString(),
        summary: "Персонаж архивирован",
        changes: [
          {
            field: "archived",
            label: "Архив",
            oldValue: "нет",
            newValue: "да",
          },
        ],
      });
      return ok({ archiveId });
    } catch {
      return err("Failed to archive character", 500);
    }
  }

  if (path === "/api/character/archived" && method === "GET") {
    const session = ctx.session;
    return ok(await getArchivedCharacters(ctx.offline ? undefined : session?.userId));
  }

  if (path === "/api/character/change-log") {
    if (method === "GET") {
      const characterId = params.get("characterId") || undefined;
      if (!ctx.offline && !characterId) return err("Параметр characterId обязателен", 400);
      const denied = await characterAccess(ctx, characterId || "default");
      if (denied) return denied;
      const entries = await getCharacterChangeLog(characterId);
      return ok(entries);
    }
    if (method === "POST") {
      const parsed = characterChangeEntrySchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const denied = await characterAccess(ctx, parsed.data.characterId || "default");
      if (denied) return denied;
      const entry = await createCharacterChangeEntry({
        characterId: parsed.data.characterId,
        timestamp: new Date().toISOString(),
        summary: parsed.data.summary,
        changes: parsed.data.changes,
      });
      return ok(entry, 201);
    }
  }

  if (path === "/api/character/reset" && method === "POST") {
    if (!ctx.offline) return err("Создайте нового героя в списке персонажей", 400);
    try {
      const blank = await resetToNewCharacter();
      await createCharacterChangeEntry({
        characterId: "default",
        timestamp: new Date().toISOString(),
        summary: "Создан новый персонаж",
        changes: [
          { field: "name", label: "Имя", oldValue: "—", newValue: blank.name },
        ],
      });
      return ok(blank);
    } catch {
      return err("Failed to reset character", 500);
    }
  }

  if (path === "/api/character/reset-levels" && method === "POST") {
    const denied = await characterAccess(ctx, params.get("characterId") || "default");
    if (denied) return denied;
    try {
      const characterId = params.get("characterId") || "default";
      const oldCharacter =
        characterId === "default"
          ? await getPf2eCharacter()
          : await getCharacterById(characterId);
      const oldLevel = oldCharacter?.level ?? 0;
      const reset = await resetCharacterLevels(characterId);
      await createCharacterChangeEntry({
        characterId,
        timestamp: new Date().toISOString(),
        summary: "Уровни персонажа сброшены до 0",
        changes: [
          {
            field: "level",
            label: "Уровень",
            oldValue: String(oldLevel),
            newValue: "0",
          },
        ],
      });
      return ok(reset);
    } catch {
      return err("Failed to reset levels", 500);
    }
  }

  // --- История персонажа ------------------------------------------------
  if (path === "/api/character-history") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    const owner = ownerOf(ctx);
    if (method === "GET") {
      const history = await getCharacterHistory(owner);
      return ok(history ?? null);
    }
    if (method === "PUT") {
      const parsed = characterHistorySchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const history = await upsertCharacterHistory({
        id: ownerKey(owner),
        ...parsed.data,
      });
      return ok(history);
    }
  }

  // --- Экипировка -------------------------------------------------------
  if (path === "/api/equipment") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    const owner = ownerOf(ctx);
    if (method === "GET") {
      const state = await getEquipmentState(owner);
      return ok(state ?? { ...EMPTY_EQUIPMENT, id: ownerKey(owner) });
    }
    if (method === "POST") {
      return handleEquipmentPost(body, owner);
    }
  }

  // --- Инвентарь --------------------------------------------------------
  if (path === "/api/inventory") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    const owner = ownerOf(ctx);
    if (method === "GET") {
      const items = await getAllInventoryItems(owner);
      return ok(items);
    }
    if (method === "POST") {
      const parsed = inventoryItemSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const item = await createInventoryItem({
        ...parsed.data,
        ...(owner ? { userId: owner } : {}),
      });
      return ok(item, 201);
    }
    if (method === "PUT") {
      const data = body as { id?: unknown } & Record<string, unknown>;
      const { id, ...rest } = data ?? {};
      if (!id || typeof id !== "string")
        return err("Параметр id обязателен", 400);
      const parsed = inventoryItemSchema.safeParse(rest);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const existing = await getInventoryItemById(id);
      if (!existing) return err("Предмет не найден", 404);
      if (owner && existing.userId !== owner) {
        return err("Доступ запрещён", 403);
      }
      const item = await updateInventoryItem(id, {
        ...parsed.data,
        ...(owner ? { userId: owner } : {}),
      });
      return ok(item);
    }
    if (method === "DELETE") {
      const id = params.get("id");
      if (!id) return err("Параметр id обязателен", 400);
      const existing = await getInventoryItemById(id);
      if (owner && existing && existing.userId !== owner) {
        return err("Доступ запрещён", 403);
      }
      await deleteInventoryItem(id);
      return ok({ success: true });
    }
  }

  if (path === "/api/inventory/sell" && method === "POST") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    return handleInventorySell(body, ownerOf(ctx));
  }

  // --- Заметки ----------------------------------------------------------
  if (path === "/api/notes") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    const owner = ownerOf(ctx);
    if (method === "GET") {
      const search = params.get("search")?.toLowerCase().trim() || "";
      let notes: Note[] = await getAllNotes(owner);
      if (search) {
        notes = notes.filter(
          (n) =>
            n.title.toLowerCase().includes(search) ||
            n.content.toLowerCase().includes(search),
        );
      }
      notes.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
      return ok(notes);
    }
    if (method === "POST") {
      const parsed = noteSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const note = await createNote({
        ...parsed.data,
        ...(owner ? { userId: owner } : {}),
      });
      return ok(note, 201);
    }
    if (method === "PUT") {
      const data = body as { id?: unknown } & Record<string, unknown>;
      const { id, ...rest } = data ?? {};
      if (!id || typeof id !== "string")
        return err("Параметр id обязателен", 400);
      const parsed = noteSchema.safeParse(rest);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const existingNote = await getNoteById(id);
      if (!existingNote) return err("Заметка не найдена", 404);
      if (owner && existingNote.userId !== owner) {
        return err("Доступ запрещён", 403);
      }
      const note = await updateNote(id, {
        ...parsed.data,
        ...(owner ? { userId: owner } : {}),
      });
      return ok(note);
    }
    if (method === "DELETE") {
      const id = params.get("id");
      if (!id) return err("Параметр id обязателен", 400);
      const existingNote = await getNoteById(id);
      if (owner && existingNote && existingNote.userId !== owner) {
        return err("Доступ запрещён", 403);
      }
      await deleteNote(id);
      return ok({ success: true });
    }
  }

  // --- Состояния устройств (синхронизация) ------------------------------
  if (path === "/api/state") {
    // Обмен состояниями возможен только на сервере и только для вошедшего:
    // в офлайне синхронизировать не с кем.
    if (ctx.offline) return err("Синхронизация недоступна в офлайне", 400);
    const session = ctx.session;
    if (!session) return err("Не авторизован", 401);

    if (method === "GET") {
      const keys = (params.get("keys") ?? "")
        .split(",")
        .map((k) => k.trim())
        .filter((k) => isSyncKey(k));
      if (keys.length === 0) return ok({ documents: [] });
      const documents = await getStateDocuments(session.userId, keys);
      // Персонажи, заметки, инвентарь, история и экипировка хранятся
      // записями, а не состоянием: собираем их в тот же вид на лету. В
      // документе-отметке лежит отпечаток последней известной сборки; если
      // записи с тех пор менялись — например с сайта, который пишет в них
      // напрямую, — версия поднимается, и приложения заметят правку обычным
      // путём, по версии.
      for (const key of PROJECTED_KEYS) {
        if (!(keys as readonly string[]).includes(key)) continue;
        const projected = await projectTable(key, session.userId);
        const marker = documents.find((d) => d.key === key);
        const print = fingerprint(projected.value);
        let version = marker?.version ?? 0;
        let updatedAt = marker?.updatedAt ?? projected.updatedAt;
        if (marker?.value !== print) {
          const bumped = await putStateDocument(
            session.userId,
            key,
            print,
            marker?.version ?? 0,
          );
          version = bumped.document.version;
          updatedAt = bumped.document.updatedAt;
        }
        const rest = documents.filter((d) => d.key !== key);
        rest.push({
          id: `${session.userId}:${key}`,
          userId: session.userId,
          key,
          value: projected.value,
          version,
          updatedAt:
            updatedAt > projected.updatedAt ? updatedAt : projected.updatedAt,
        });
        documents.length = 0;
        documents.push(...rest);
      }
      return ok({
        documents: documents.map((d) => ({
          key: d.key,
          value: d.value,
          version: d.version,
          updatedAt: d.updatedAt,
        })),
      });
    }

    if (method === "PUT") {
      const data = body as {
        key?: unknown;
        value?: unknown;
        baseVersion?: unknown;
      };
      const key = typeof data?.key === "string" ? data.key : "";
      const value = typeof data?.value === "string" ? data.value : null;
      const baseVersion =
        typeof data?.baseVersion === "number" ? data.baseVersion : 0;

      if (!isSyncKey(key)) return err("Неизвестное состояние", 400);
      if (value === null) return err("Нет значения", 400);
      if (!Number.isSafeInteger(baseVersion) || baseVersion < 0) {
        return err("Некорректная версия состояния", 400);
      }
      if (tooLarge(value)) {
        return err(
          `Состояние слишком велико: предел ${Math.round(MAX_DOCUMENT_BYTES / 1024)} КБ`,
          413,
        );
      }

      if (isProjectedKey(key)) {
        try { await validateTableUpdate(key, session.userId, value); } catch (error) {
          if (error instanceof ProjectionError) return err(error.message, error.status);
          throw error;
        }
      }
      assertLease();
      const result = await putStateDocument(
        session.userId,
        key,
        // У персонажей документ — только отметка: само значение живёт
        // записями. Отпечаток проставится ниже, по разложенным записям.
        isProjectedKey(key) ? "" : value,
        baseVersion,
      );
      if (result.ok && isProjectedKey(key)) {
        await applyTable(key, session.userId, value, assertLease);
        // Отпечаток берём с того, что получилось после раскладки, а не с
        // присланного: сервер переставляет владельца, и сравнение с присланным
        // расходилось бы на каждом обмене — приложение качало бы одно и то же.
        const projected = await projectTable(key, session.userId);
        assertLease();
        const stamped = await putStateDocument(
          session.userId,
          key,
          fingerprint(projected.value),
          result.document.version,
        );
        return ok({
          key,
          version: stamped.document.version,
          updatedAt: stamped.document.updatedAt,
        });
      }
      if (!result.ok) {
        // Кто-то опередил: отдаём серверное, клиент разберётся сам.
        return {
          status: 409,
          body: {
            error: "Состояние уже изменилось",
            document: {
              key: result.document.key,
              value: isProjectedKey(key)
                ? (await projectTable(key, session.userId)).value
                : result.document.value,
              version: result.document.version,
              updatedAt: result.document.updatedAt,
            },
          },
        };
      }
      return ok({
        key: result.document.key,
        version: result.document.version,
        updatedAt: result.document.updatedAt,
      });
    }
  }

  // --- Стол мастера -----------------------------------------------------
  //
  // Мастер выкладывает карту под кодом приглашения, игроки читают её по этому
  // коду со своих компьютеров. Чтение открытое: код и есть пропуск, а лезть
  // ради карты в чужую учётную запись игрокам незачем.
  if (path === "/api/table") {
    if (ctx.offline) {
      return err("Стол работает через сервер: привяжите приложение", 400);
    }

    if (method === "GET") {
      const code = normalizeTableCode(params.get("code") ?? "");
      if (!isTableCode(code)) return err("Неверный код стола", 400);
      const document = await getTableDocument(code);
      if (!document) return err("Стол не найден", 404);

      // Игроки опрашивают стол каждые три секунды, а карта между опросами чаще
      // всего не меняется. Если игрок говорит, какую версию он уже видел, и она
      // текущая, вместо всей карты уходит короткий ответ: на большой карте это
      // разница между сотнями килобайт в минуту и парой десятков байт.
      const since = Number(params.get("since"));
      if (Number.isFinite(since) && since === document.version) {
        return ok({
          code: document.id,
          version: document.version,
          updatedAt: document.updatedAt,
          unchanged: true,
        });
      }

      return ok({
        code: document.id,
        value: document.value,
        version: document.version,
        updatedAt: document.updatedAt,
      });
    }

    const session = ctx.session;
    if (!session) return err("Не авторизован", 401);

    if (method === "PUT") {
      const data = body as { code?: unknown; value?: unknown };
      const code = normalizeTableCode(
        typeof data?.code === "string" ? data.code : "",
      );
      const value = typeof data?.value === "string" ? data.value : null;
      if (!isTableCode(code)) return err("Неверный код стола", 400);
      if (!value) return err("Нет карты", 400);
      if (tooLarge(value)) {
        return err(
          `Карта слишком велика: предел ${Math.round(MAX_DOCUMENT_BYTES / 1024)} КБ`,
          413,
        );
      }
      const result = await putTableDocument(code, session.userId, value);
      if (!result.ok) return err("Этот код занят другим мастером", 409);
      return ok({
        code: result.document.id,
        version: result.document.version,
        updatedAt: result.document.updatedAt,
      });
    }

    if (method === "DELETE") {
      const code = normalizeTableCode(params.get("code") ?? "");
      if (!isTableCode(code)) return err("Неверный код стола", 400);
      const removed = await deleteTableDocument(code, session.userId);
      if (!removed) return err("Стол не найден", 404);
      return ok({ success: true });
    }
  }

  // --- Шаги игроков на столе --------------------------------------------
  //
  // Стол был односторонним: мастер выкладывает, игрок читает. За настоящим
  // столом фишку двигает тот, чей ход, поэтому здесь открывается узкая
  // обратная дорожка: игрок присылает три числа — какую фишку и в какую
  // клетку, — а мастер их подхватывает. Пропуск тот же, что и на чтение:
  // код стола. Ничего, кроме положения своей фишки, отсюда изменить нельзя,
  // и карта мастера остаётся только у мастера.
  if (path === "/api/table/move") {
    if (ctx.offline) {
      return err("Стол работает через сервер: привяжите приложение", 400);
    }

    if (method === "POST") {
      const data = (body ?? {}) as { code?: unknown };
      const code = normalizeTableCode(
        typeof data.code === "string" ? data.code : "",
      );
      if (!isTableCode(code)) return err("Неверный код стола", 400);

      const move = parseMove(body, new Date().toISOString());
      if (!move) return err("Непонятный шаг", 400);

      // Стол должен быть открыт: иначе шаги копились бы под любым кодом,
      // который кто-то придумал.
      const table = await getTableDocument(code);
      if (!table) return err("Стол не найден", 404);

      const document = await pushTableMove(code, move);
      return ok({ version: document.version, at: document.updatedAt });
    }

    if (method === "GET") {
      const code = normalizeTableCode(params.get("code") ?? "");
      if (!isTableCode(code)) return err("Неверный код стола", 400);
      if (!await getTableDocument(code)) return ok({ moves: [], version: 0 });
      const document = await getTableMovesDocument(code);
      if (!document) return ok({ moves: [], version: 0 });

      // Мастер спрашивает часто, а игроки ходят редко: почти каждый ответ —
      // это «ничего не менялось».
      const since = Number(params.get("since"));
      if (Number.isFinite(since) && since === document.version) {
        return ok({ version: document.version, unchanged: true });
      }
      return ok({ moves: document.moves, version: document.version });
    }
  }

  // --- Магазин ----------------------------------------------------------
  if (path === "/api/shop/purchase" && method === "POST") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    return handleShopPurchase(body, ownerOf(ctx));
  }

  // --- Сквозной поиск по контенту --------------------------------------
  if (path === "/api/search" && method === "GET") {
    const characterId = params.get("characterId");
    let character: Pf2eCharacter | null = null;
    if (characterId) {
      const denied = await characterAccess(ctx, characterId);
      if (denied) return denied;
      character = await getCharacterById(characterId);
    }
    if (!character && ctx.offline) {
      character = (await getPf2eCharacter()) ?? null;
    }

    let purse = 0;
    try {
      const coins = ctx.offline ? await getOrCreateCoinsItem(null)
        : (await getAllInventoryItems(ownerOf(ctx))).find(item => item.icon === "Coins");
      purse = coins?.quantity ?? 0;
    } catch {
      purse = 0;
    }

    const entries = buildSearchIndex(
      character
        ? {
            characterClass: character.characterClass,
            heritage: character.heritage,
            versatileHeritage: character.versatileHeritage,
            level: character.level,
          }
        : undefined,
    );

    return ok({ entries, purse });
  }

  // --- Картинки карт ----------------------------------------------------
  // Подложки и аватарки фишек лежат отдельно от самих карт: в карту помещается
  // только ссылка, поэтому карта пролезает в документ обмена и ездит между
  // устройствами вместе с картинками.
  if (path === "/api/blobs" && method === "POST") {
    if (needsLogin(ctx)) return err("Не авторизован", 401);
    const data = body as { dataUrl?: unknown };
    if (typeof data?.dataUrl !== "string") {
      return err("Ожидается картинка в виде data:URL", 400);
    }
    const parsed = parseDataUrl(data.dataUrl);
    if (!parsed) return err("Это не картинка", 400);
    if (base64Bytes(parsed.data) > MAX_BLOB_BYTES) {
      return err("Картинка слишком большая", 400);
    }
    const blob = await putBlob(parsed.contentType, parsed.data);
    return ok({ id: blob.id, ref: blobRef(blob.id), size: blob.size }, 201);
  }

  const blobMatch = path.match(/^\/api\/blobs\/([^/]+)$/);
  if (blobMatch && method === "GET") {
    const blob = await getBlob(blobMatch[1]);
    if (!blob) return err("Картинка не найдена", 404);
    return ok({ id: blob.id, dataUrl: toDataUrl(blob) });
  }

  // --- Демо-каталог услуг ----------------------------------------------
  if (path === "/api/services") {
    // This demo catalog is local-only and has no server ownership model.
    if (!ctx.offline) return err("Не найдено", 404);
    if (method === "GET") {
      return ok(await getAllServices());
    }
    if (method === "POST") {
      const data = body as Record<string, unknown>;
      if (!data?.name || !data?.status) {
        return err("Некорректные данные", 400);
      }
      const service = await createService({
        id: crypto.randomUUID(),
        name: String(data.name),
        description: String(data.description ?? ""),
        status: String(data.status),
        url: data.url ? String(data.url) : undefined,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);
      return ok(service, 201);
    }
    if (method === "PUT") {
      const data = body as { id?: unknown } & Record<string, unknown>;
      const { id, ...rest } = data ?? {};
      if (!id || typeof id !== "string")
        return err("Параметр id обязателен", 400);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const service = await updateService(id, rest as any);
      return ok(service);
    }
    if (method === "DELETE") {
      const id = params.get("id");
      if (!id) return err("Параметр id обязателен", 400);
      await deleteService(id);
      return ok({ success: true });
    }
  }

  return err("Не найдено", 404);
}

// ---------------------------------------------------------------------------
// Установка перехватчика fetch
// ---------------------------------------------------------------------------
