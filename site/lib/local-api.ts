/**
 * Офлайн-API: перехватывает fetch("/api/...") в браузере и выполняет
 * ту же логику, что серверные маршруты, но поверх localStorage
 * (см. lib/db.ts — эмулятор DynamoDB).
 *
 * Подключается импортом в клиентском компоненте корневого layout.
 */
import { applyRunes } from "@/lib/item-runes";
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
  createNote,
  updateNote,
  deleteNote,
  getCharacterHistory,
  upsertCharacterHistory,
  getCharacterChangeLog,
  createCharacterChangeEntry,
  getUserByEmail,
  getUserById,
  createUser,
  deleteUser,
  setActiveCharacterId,
  clearActiveCharacterId,
  getActiveCharacter,
  updateUserPassword,
  updateUserResetToken,
  deleteUserCharacters,
  deleteAllInventory,
  deleteAllNotes,
  deleteAllChangeLogs,
  getAllServices,
  createService,
  updateService,
  deleteService,
  getSlotForEquipType,
  getEquipmentState,
  upsertEquipmentState,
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

// ---------------------------------------------------------------------------
// Сессия (офлайн, один пользователь на устройство)
// ---------------------------------------------------------------------------

const SESSION_KEY = "pfc-session";
const DEFAULT_EMAIL = "player@local";
const DEFAULT_PASSWORD = "rollandrune";

interface Session {
  userId: string;
  email: string;
}

function getSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function setSession(session: Session | null): void {
  if (session) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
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

/**
 * Убирает демонстрационного персонажа «default» и связанные с ним данные,
 * если они остались от прежних версий. Приложение стартует с пустым списком
 * персонажей — игрок создаёт своего сам.
 */
async function removeDemoCharacter(): Promise<void> {
  try {
    const demo = await getCharacterById("default");
    if (demo) {
      await deleteCharacter("default").catch(() => {});
    }
    // Если демо-персонаж был выбран активным — сбрасываем выбор.
    const activeRaw = window.localStorage.getItem("pf2e_active_character");
    if (activeRaw) {
      try {
        if (JSON.parse(activeRaw)?.id === "default") {
          window.localStorage.removeItem("pf2e_active_character");
        }
      } catch {
        //
      }
    }
  } catch {
    //
  }
}

/**
 * Первый запуск: создаём локального игрока и входим. Демо-персонаж больше не
 * создаётся — хранилище стартует пустым, персонажа заводит сам игрок.
 */
async function ensureSeeded(): Promise<void> {
  try {
    // Разовая чистка: удалить демо-персонажа, оставшегося от прежних сборок.
    await removeDemoCharacter();

    if (window.localStorage.getItem("pfc-seeded")) return;

    const existing = await getUserByEmail(DEFAULT_EMAIL);
    if (!existing) {
      const user = await createUser({
        email: DEFAULT_EMAIL,
        passwordHash: DEFAULT_PASSWORD,
      });
      if (!getSession()) {
        setSession({ userId: user.id, email: user.email });
      }
    }
    window.localStorage.setItem("pfc-seeded", "1");
  } catch (error) {
    console.error("Не удалось инициализировать офлайн-хранилище:", error);
  }
}

// ---------------------------------------------------------------------------
// Вспомогательные структуры
// ---------------------------------------------------------------------------

interface ApiResult {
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

function getDefaultEquipmentState(): EquipmentState {
  return {
    id: "default",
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
): Promise<ApiResult | null> {
  if (path === "/api/auth/me" && method === "GET") {
    const session = getSession();
    if (!session) return { status: 401, body: { user: null } };
    return ok({ user: { id: session.userId, email: session.email } });
  }

  if (path === "/api/auth/login" && method === "POST") {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success)
      return err("Некорректные данные", 400, parsed.error.flatten());
    const user = await getUserByEmail(parsed.data.email);
    if (!user || user.passwordHash !== parsed.data.password) {
      return err("Неверный email или пароль", 401);
    }
    setSession({ userId: user.id, email: user.email });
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
    const user = await createUser({
      email: parsed.data.email,
      passwordHash: parsed.data.password,
    });
    setSession({ userId: user.id, email: user.email });
    return ok({ user: { id: user.id, email: user.email } }, 201);
  }

  if (path === "/api/auth/logout" && method === "POST") {
    setSession(null);
    return ok({ success: true });
  }

  if (path === "/api/auth/change-password" && method === "POST") {
    const session = getSession();
    if (!session) return err("Не авторизован", 401);
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success)
      return err("Некорректные данные", 400, parsed.error.flatten());
    const user = await getUserById(session.userId);
    if (!user) return err("Пользователь не найден", 404);
    if (user.passwordHash !== parsed.data.currentPassword) {
      return err("Неверный текущий пароль", 400);
    }
    await updateUserPassword(session.userId, parsed.data.newPassword);
    return ok({ success: true });
  }

  if (path === "/api/auth/forgot-password" && method === "POST") {
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success)
      return err("Некорректные данные", 400, parsed.error.flatten());
    const user = await getUserByEmail(parsed.data.email);
    if (!user) return err("Пользователь с таким email не найден", 404);
    const resetToken = crypto.randomUUID();
    const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await updateUserResetToken(user.id, resetToken, expiry);
    return ok({
      success: true,
      message:
        "Если аккаунт с таким email существует, ссылка для сброса пароля будет отправлена",
      resetToken,
    });
  }

  if (path === "/api/auth/reset-password" && method === "POST") {
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success)
      return err("Некорректные данные", 400, parsed.error.flatten());
    const { token, password } = parsed.data;
    const session = getSession();
    // В офлайн-режиме токен хранится у единственного пользователя.
    let userId: string | null = null;
    if (session) {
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
    if (user.resetTokenExpiry && new Date(user.resetTokenExpiry) < new Date()) {
      return err("Срок действия ссылки истёк", 400);
    }
    await updateUserPassword(userId, password);
    return ok({ success: true });
  }

  if (path === "/api/auth/account" && method === "DELETE") {
    const session = getSession();
    if (!session) return err("Не авторизован", 401);
    await Promise.all([
      deleteUserCharacters(session.userId),
      deleteAllInventory(),
      deleteAllNotes(),
      deleteAllChangeLogs(),
    ]);
    await deleteUser(session.userId);
    setSession(null);
    window.localStorage.removeItem("pfc-seeded");
    return ok({ success: true });
  }

  return null;
}

async function handleCharacterGet(
  characterId: string | null,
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
    getEquipmentState(),
    getAllInventoryItems(),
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
): Promise<ApiResult> {
  const parsed = pf2eCharacterSchema.safeParse(body);
  if (!parsed.success)
    return err("Некорректные данные", 400, parsed.error.flatten());

  let oldCharacter: Pf2eCharacter | null;
  if (characterId === "default") {
    oldCharacter = await getPf2eCharacter();
  } else {
    oldCharacter = await getCharacterById(characterId);
    const session = getSession();
    if (!session) return err("Не авторизован", 401);
    if (oldCharacter?.userId && oldCharacter.userId !== session.userId) {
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
      }).catch(() => {});
    }
  }

  return ok(newCharacter);
}

async function handleEquipmentPost(body: unknown): Promise<ApiResult> {
  const parsed = equipActionSchema.safeParse(body);
  if (!parsed.success)
    return err("Некорректные данные", 400, parsed.error.flatten());

  const { action, itemId, slot, runes } = parsed.data;
  const existing = await getEquipmentState();
  const state = existing ?? getDefaultEquipmentState();

  if (action === "equip") {
    if (!itemId) return err("Параметр itemId обязателен", 400);
    const items = await getAllInventoryItems();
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
        await updateInventoryItem(equippedId, applyRunes(item, selection));
      }
    }
    state.runes[slot] = selection;
  }

  const updated = await upsertEquipmentState(state);
  return ok(updated);
}

async function handleInventorySell(body: unknown): Promise<ApiResult> {
  const data = body as { id?: unknown; quantity?: unknown };
  const id = typeof data?.id === "string" ? data.id : "";
  const quantity =
    typeof data?.quantity === "number" && Number.isInteger(data.quantity)
      ? data.quantity
      : 0;
  if (!id || quantity <= 0) return err("Некорректные данные", 400);

  const item = await getInventoryItemById(id);
  if (!item) return err("Предмет не найден", 404);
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
    (await getEquipmentState()) ?? getDefaultEquipmentState();
  for (const slot of Object.keys(equipmentState.slots) as EquipmentSlot[]) {
    if (equipmentState.slots[slot] === id) {
      equippedSlot = slot;
      break;
    }
  }

  const totalPrice = Math.floor((item.price + runeValue) * quantity * 0.8);
  const coinsItem = await getOrCreateCoinsItem();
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

async function handleShopPurchase(body: unknown): Promise<ApiResult> {
  const parsed = inventoryItemSchema.safeParse(body);
  if (!parsed.success)
    return err("Некорректные данные", 400, parsed.error.flatten());
  const data = parsed.data;

  const coinsItem = await getOrCreateCoinsItem();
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

async function routeRequest(
  method: string,
  url: URL,
  body: unknown,
): Promise<ApiResult> {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const params = url.searchParams;

  await ensureSeeded();

  // --- Авторизация -----------------------------------------------------
  const authResult = await handleAuth(path, method, body);
  if (authResult) return authResult;

  // --- Здоровье ---------------------------------------------------------
  if (path === "/api/health") {
    return ok({ status: "ok", database: "localStorage" });
  }

  // --- Активный персонаж ------------------------------------------------
  if (path === "/api/active-character") {
    const session = getSession();
    if (method === "GET") {
      if (!session) return ok({ character: null });
      const character = await getActiveCharacter(session.userId);
      if (!character) return ok({ character: null });
      return ok({
        character: {
          id: character.id,
          name: character.name,
          heritage: character.heritage,
          characterClass: character.characterClass,
          level: character.level,
          skills: character.skills ?? null,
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
      if (!character || character.userId !== session.userId) {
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
    const session = getSession();
    if (method === "GET") {
      if (!session) return ok(mockCharacters);
      return ok(await getAllCharacters(session.userId));
    }
    if (method === "POST") {
      if (!session) return err("Не авторизован", 401);
      const existing = await getAllCharacters(session.userId);
      if (existing.length >= 5) {
        return err("Максимум 5 персонажей", 400);
      }
      const parsed = createCharacterSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const character = await createCharacter({
        name: parsed.data.name,
        heritage: parsed.data.race,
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
    const session = getSession();
    if (!session) return err("Не авторизован", 401);
    const archived = await getArchivedCharacterById(id);
    if (!archived) return err("Архивированный персонаж не найден", 404);
    if (archived.userId && archived.userId !== session.userId) {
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
      const session = getSession();
      if (!session) return err("Не авторизован", 401);
      if (character.userId && character.userId !== session.userId) {
        return err("Доступ запрещён", 403);
      }
      return ok(character);
    }
    if (method === "DELETE") {
      if (!character) return err("Персонаж не найден", 404);
      const session = getSession();
      if (!session) return err("Не авторизован", 401);
      if (character.userId && character.userId !== session.userId) {
        return err("Доступ запрещён", 403);
      }
      await deleteCharacter(id);
      const user = await getUserById(session.userId);
      if (user?.activeCharacterId === id) {
        await clearActiveCharacterId(session.userId).catch(() => {});
      }
      return ok({ success: true });
    }
  }

  // --- Лист персонажа ---------------------------------------------------
  if (path === "/api/character") {
    if (method === "GET") {
      return handleCharacterGet(params.get("characterId"));
    }
    if (method === "PUT") {
      return handleCharacterPut(params.get("characterId") || "default", body);
    }
  }

  if (path === "/api/character/archive" && method === "POST") {
    const session = getSession();
    if (!session) return err("Не авторизован", 401);
    const data = body as { characterId?: unknown } | null;
    const characterId =
      typeof data?.characterId === "string" ? data.characterId : undefined;
    if (characterId) {
      const current = await getCharacterById(characterId);
      if (current && current.userId && current.userId !== session.userId) {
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
    const session = getSession();
    return ok(await getArchivedCharacters(session?.userId));
  }

  if (path === "/api/character/change-log") {
    if (method === "GET") {
      const characterId = params.get("characterId") || undefined;
      const entries = await getCharacterChangeLog(characterId);
      return ok(entries);
    }
    if (method === "POST") {
      const parsed = characterChangeEntrySchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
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
      }).catch(() => {});
      return ok(reset);
    } catch {
      return err("Failed to reset levels", 500);
    }
  }

  // --- История персонажа ------------------------------------------------
  if (path === "/api/character-history") {
    if (method === "GET") {
      const history = await getCharacterHistory();
      return ok(history ?? null);
    }
    if (method === "PUT") {
      const parsed = characterHistorySchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const history = await upsertCharacterHistory({
        id: "default",
        ...parsed.data,
      });
      return ok(history);
    }
  }

  // --- Экипировка -------------------------------------------------------
  if (path === "/api/equipment") {
    if (method === "GET") {
      const state = await getEquipmentState();
      return ok(state ?? EMPTY_EQUIPMENT);
    }
    if (method === "POST") {
      return handleEquipmentPost(body);
    }
  }

  // --- Инвентарь --------------------------------------------------------
  if (path === "/api/inventory") {
    if (method === "GET") {
      const items = await getAllInventoryItems();
      return ok(items);
    }
    if (method === "POST") {
      const parsed = inventoryItemSchema.safeParse(body);
      if (!parsed.success)
        return err("Некорректные данные", 400, parsed.error.flatten());
      const item = await createInventoryItem(parsed.data);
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
      const item = await updateInventoryItem(id, parsed.data);
      return ok(item);
    }
    if (method === "DELETE") {
      const id = params.get("id");
      if (!id) return err("Параметр id обязателен", 400);
      await deleteInventoryItem(id);
      return ok({ success: true });
    }
  }

  if (path === "/api/inventory/sell" && method === "POST") {
    return handleInventorySell(body);
  }

  // --- Заметки ----------------------------------------------------------
  if (path === "/api/notes") {
    if (method === "GET") {
      const search = params.get("search")?.toLowerCase().trim() || "";
      let notes: Note[] = await getAllNotes();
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
      const note = await createNote(parsed.data);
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
      const note = await updateNote(id, parsed.data);
      return ok(note);
    }
    if (method === "DELETE") {
      const id = params.get("id");
      if (!id) return err("Параметр id обязателен", 400);
      await deleteNote(id);
      return ok({ success: true });
    }
  }

  // --- Магазин ----------------------------------------------------------
  if (path === "/api/shop/purchase" && method === "POST") {
    return handleShopPurchase(body);
  }

  // --- Сквозной поиск по контенту --------------------------------------
  if (path === "/api/search" && method === "GET") {
    const characterId = params.get("characterId");
    let character: Pf2eCharacter | null = null;
    if (characterId) {
      character = await getCharacterById(characterId);
    }
    if (!character) {
      character = (await getPf2eCharacter()) ?? null;
    }

    let purse = 0;
    try {
      const coins = await getOrCreateCoinsItem();
      purse = coins.quantity ?? 0;
    } catch {
      purse = 0;
    }

    const entries = buildSearchIndex(
      character
        ? {
            characterClass: character.characterClass,
            heritage: character.heritage,
            level: character.level,
          }
        : undefined,
    );

    return ok({ entries, purse });
  }

  // --- Демо-каталог услуг ----------------------------------------------
  if (path === "/api/services") {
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

function install(): void {
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    let urlString: string;
    let method = init?.method ?? "GET";
    let bodyText: string | null = null;

    if (typeof input === "string") {
      urlString = input;
    } else if (input instanceof URL) {
      urlString = input.toString();
    } else {
      urlString = input.url;
      method = init?.method ?? input.method ?? "GET";
    }

    const url = new URL(urlString, window.location.origin);

    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith("/api/")
    ) {
      return originalFetch(input, init);
    }

    if (init?.body != null) {
      bodyText = typeof init.body === "string" ? init.body : String(init.body);
    } else if (input instanceof Request) {
      try {
        bodyText = await input.clone().text();
      } catch {
        bodyText = null;
      }
    }

    let parsedBody: unknown = null;
    if (bodyText) {
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        parsedBody = null;
      }
    }

    try {
      const result = await routeRequest(method.toUpperCase(), url, parsedBody);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Ошибка офлайн-API:", url.pathname, error);
      return new Response(
        JSON.stringify({ error: "Внутренняя ошибка офлайн-хранилища" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  };
}

if (typeof window !== "undefined") {
  install();
}

export {};
