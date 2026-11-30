import { describe, it, expect, beforeEach } from "vitest";
import {
  routeRequest,
  type ApiRequestContext,
  type ApiSession,
} from "@/lib/api-core";
import { resetDbAvailableCache } from "@/lib/db";
import { getCharacterById, upsertPf2eCharacter } from "@/lib/models";

/**
 * Ядро API одно на офлайн и на сервер, поэтому проверяем его напрямую:
 * подставляем контекст запроса и смотрим, что вернулось. База при этом —
 * та же память процесса, что и у сервера без настроенного YDB.
 */
function context(session: ApiSession | null = null, offline = false) {
  const changes: (ApiSession | null)[] = [];
  const ctx: ApiRequestContext = {
    session,
    setSession(next) {
      changes.push(next);
      ctx.session = next;
    },
    offline,
  };
  return { ctx, changes };
}

const call = (
  method: string,
  path: string,
  body: unknown,
  ctx: ApiRequestContext,
) => routeRequest(method, new URL(`http://test${path}`), body, ctx);

let counter = 0;
function email(): string {
  counter += 1;
  return `player${counter}@test.local`;
}

beforeEach(() => {
  resetDbAvailableCache();
});

describe("учётные записи", () => {
  it("регистрация заводит пользователя и открывает сессию", async () => {
    const { ctx, changes } = context();
    const result = await call(
      "POST",
      "/api/auth/register",
      { email: email(), password: "parol12345" },
      ctx,
    );
    expect(result.status).toBe(201);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.userId).toBeTruthy();
  });

  it("повторная регистрация того же адреса отклоняется", async () => {
    const address = email();
    const { ctx } = context();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, ctx);
    const again = await call(
      "POST",
      "/api/auth/register",
      { email: address, password: "parol12345" },
      context().ctx,
    );
    expect(again.status).toBe(409);
  });

  it("короткий пароль не проходит проверку", async () => {
    const result = await call(
      "POST",
      "/api/auth/register",
      { email: email(), password: "123" },
      context().ctx,
    );
    expect(result.status).toBe(400);
  });

  it("вход по верному паролю открывает сессию", async () => {
    const address = email();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, context().ctx);

    const { ctx, changes } = context();
    const result = await call(
      "POST",
      "/api/auth/login",
      { email: address, password: "parol12345" },
      ctx,
    );
    expect(result.status).toBe(200);
    expect(changes[0]?.email).toBe(address);
  });

  it("вход с неверным паролем отклоняется", async () => {
    const address = email();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, context().ctx);
    const result = await call(
      "POST",
      "/api/auth/login",
      { email: address, password: "неверный" },
      context().ctx,
    );
    expect(result.status).toBe(401);
  });

  it("пароль в хранилище не совпадает с введённым", async () => {
    const address = email();
    const { ctx } = context();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, ctx);
    const { getUserByEmail } = await import("@/lib/models");
    const user = await getUserByEmail(address);
    expect(user?.passwordHash).not.toBe("parol12345");
    expect(user?.passwordHash?.startsWith("$2")).toBe(true);
  });

  it("выход снимает сессию", async () => {
    const { ctx, changes } = context({ userId: "u1", email: "u1@test" });
    const result = await call("POST", "/api/auth/logout", null, ctx);
    expect(result.status).toBe(200);
    expect(changes[0]).toBeNull();
  });

  it("без сессии «кто я» отвечает отказом", async () => {
    const result = await call("GET", "/api/auth/me", null, context().ctx);
    expect(result.status).toBe(401);
  });
});

describe("персонажи и доступ", () => {
  async function withUser() {
    const { ctx } = context();
    await call(
      "POST",
      "/api/auth/register",
      { email: email(), password: "parol12345" },
      ctx,
    );
    return ctx;
  }

  it("персонаж создаётся и привязывается к владельцу", async () => {
    const ctx = await withUser();
    const created = await call(
      "POST",
      "/api/characters",
      { name: "Мираэль", race: "Эльф", class: "Следопыт" },
      ctx,
    );
    expect(created.status).toBe(201);
    const character = created.body as { userId: string; name: string };
    expect(character.name).toBe("Мираэль");
    expect(character.userId).toBe(ctx.session?.userId);
  });

  it("в списке видно только своих персонажей", async () => {
    const first = await withUser();
    await call("POST", "/api/characters", { name: "Свой", race: "Эльф", class: "Следопыт" }, first);

    const second = await withUser();
    await call("POST", "/api/characters", { name: "Чужой", race: "Гном", class: "Воин" }, second);

    const list = (await call("GET", "/api/characters", null, first)).body as {
      name: string;
    }[];
    expect(list.map((c) => c.name)).toEqual(["Свой"]);
  });

  it("на сервере без входа список персонажей закрыт", async () => {
    const result = await call("GET", "/api/characters", null, context(null, false).ctx);
    expect(result.status).toBe(401);
  });

  it("в офлайне список персонажей открыт и без входа", async () => {
    const result = await call("GET", "/api/characters", null, context(null, true).ctx);
    expect(result.status).toBe(200);
  });

  it("неизвестный маршрут отвечает 404", async () => {
    const result = await call("GET", "/api/чего-то-нет", null, context().ctx);
    expect(result.status).toBe(404);
  });

  it("проверка здоровья отвечает всегда", async () => {
    const result = await call("GET", "/api/health", null, context().ctx);
    expect(result.status).toBe(200);
    expect((result.body as { status: string }).status).toBe("ok");
  });
});

describe("восстановление пароля", () => {
  it("в офлайне ссылка возвращается на месте", async () => {
    const address = email();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, context().ctx);
    const result = await call(
      "POST",
      "/api/auth/forgot-password",
      { email: address },
      context(null, true).ctx,
    );
    expect(result.status).toBe(200);
    expect((result.body as { resetToken?: string }).resetToken).toBeTruthy();
  });

  it("на сервере токен наружу не отдаётся", async () => {
    const address = email();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, context().ctx);
    const result = await call(
      "POST",
      "/api/auth/forgot-password",
      { email: address },
      context(null, false).ctx,
    );
    expect(result.status).toBe(200);
    expect((result.body as { resetToken?: string }).resetToken).toBeUndefined();
  });

  it("по токену пароль меняется и старый перестаёт работать", async () => {
    const address = email();
    await call("POST", "/api/auth/register", { email: address, password: "parol12345" }, context().ctx);

    const forgot = await call(
      "POST",
      "/api/auth/forgot-password",
      { email: address },
      context(null, true).ctx,
    );
    const token = (forgot.body as { resetToken: string }).resetToken;

    const reset = await call(
      "POST",
      "/api/auth/reset-password",
      { token, password: "novyparol1" },
      context(null, true).ctx,
    );
    expect(reset.status).toBe(200);

    const oldLogin = await call(
      "POST",
      "/api/auth/login",
      { email: address, password: "parol12345" },
      context().ctx,
    );
    expect(oldLogin.status).toBe(401);

    const newLogin = await call(
      "POST",
      "/api/auth/login",
      { email: address, password: "novyparol1" },
      context().ctx,
    );
    expect(newLogin.status).toBe(200);
  });

  it("неизвестный адрес не заводит сброс", async () => {
    const result = await call(
      "POST",
      "/api/auth/forgot-password",
      { email: "no-such@test.local" },
      context().ctx,
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ success: true });
  });
});

describe("способы входа", () => {
  it("в офлайне вход через Яндекс не предлагается", async () => {
    const result = await call("GET", "/api/auth/providers", null, context(null, true).ctx);
    expect(result.body).toEqual({ password: true, yandex: false });
  });

  it("на ненастроенном сервере тоже не предлагается", async () => {
    const result = await call("GET", "/api/auth/providers", null, context(null, false).ctx);
    expect((result.body as { yandex: boolean }).yandex).toBe(false);
  });
});

describe("разделение данных по владельцам", () => {
  async function user() {
    const { ctx } = context();
    await call(
      "POST",
      "/api/auth/register",
      { email: email(), password: "parol12345" },
      ctx,
    );
    return ctx;
  }

  it("предмет виден только своему владельцу", async () => {
    const first = await user();
    await call(
      "POST",
      "/api/inventory",
      { name: "Меч Мираэль", quantity: 1, weight: 1, price: 10, description: "", category: "weapon", icon: "Sword", equipSlot: null },
      first,
    );

    const second = await user();
    const mine = (await call("GET", "/api/inventory", null, first)).body as {
      name: string;
    }[];
    const theirs = (await call("GET", "/api/inventory", null, second))
      .body as { name: string }[];

    expect(mine.some((i) => i.name === "Меч Мираэль")).toBe(true);
    expect(theirs.some((i) => i.name === "Меч Мираэль")).toBe(false);
  });

  it("чужой предмет нельзя изменить", async () => {
    const first = await user();
    const created = (
      await call(
        "POST",
        "/api/inventory",
        { name: "Щит", quantity: 1, weight: 1, price: 10, description: "", category: "armor", icon: "Shield", equipSlot: null },
        first,
      )
    ).body as { id: string };

    const second = await user();
    const result = await call(
      "PUT",
      "/api/inventory",
      { id: created.id, name: "Щит", quantity: 99, weight: 1, price: 10, description: "", category: "armor", icon: "Shield", equipSlot: null },
      second,
    );
    expect(result.status).toBe(403);
  });

  it("чужой предмет нельзя удалить", async () => {
    const first = await user();
    const created = (
      await call(
        "POST",
        "/api/inventory",
        { name: "Верёвка", quantity: 1, weight: 1, price: 1, description: "", category: "other", icon: "Package", equipSlot: null },
        first,
      )
    ).body as { id: string };

    const second = await user();
    const result = await call(
      "DELETE",
      `/api/inventory?id=${created.id}`,
      null,
      second,
    );
    expect(result.status).toBe(403);
  });

  it("заметки тоже делятся по владельцам", async () => {
    const first = await user();
    await call(
      "POST",
      "/api/notes",
      { title: "Тайна склепа", content: "…", tags: [], pinned: false },
      first,
    );
    const second = await user();
    const theirs = (await call("GET", "/api/notes", null, second)).body as {
      title: string;
    }[];
    expect(theirs).toEqual([]);
  });

  it("экипировка у каждого своя", async () => {
    const first = await user();
    const second = await user();
    const a = (await call("GET", "/api/equipment", null, first)).body as {
      id: string;
    };
    const b = (await call("GET", "/api/equipment", null, second)).body as {
      id: string;
    };
    expect(a.id).not.toBe(b.id);
  });

  it("история персонажа у каждого своя", async () => {
    const first = await user();
    await call(
      "PUT",
      "/api/character-history",
      { biography: "Мой путь", past: "", plans: "", quests: "" },
      first,
    );
    const second = await user();
    const theirs = (await call("GET", "/api/character-history", null, second))
      .body as { biography?: string } | null;
    expect(theirs?.biography ?? "").not.toBe("Мой путь");
  });

  it("без входа сервер инвентарь не отдаёт", async () => {
    const result = await call("GET", "/api/inventory", null, context(null, false).ctx);
    expect(result.status).toBe(401);
  });

  it("без входа сервер заметки не отдаёт", async () => {
    const result = await call("GET", "/api/notes", null, context(null, false).ctx);
    expect(result.status).toBe(401);
  });

  it("в офлайне инвентарь открыт без входа", async () => {
    const result = await call("GET", "/api/inventory", null, context(null, true).ctx);
    expect(result.status).toBe(200);
  });
});

describe("стол мастера", () => {
  const map = (name: string) =>
    JSON.stringify({
      map: {
        id: "m1",
        name,
        cols: 10,
        rows: 8,
        levels: [{ name: "Этаж 1", terrain: {}, baseTerrain: "floor", walls: {}, props: [], fog: "" }],
        level: 0,
        tokens: [],
      },
      at: "2026-08-10T12:00:00.000Z",
    });

  it("мастер выкладывает карту, а игрок читает её по коду без входа", async () => {
    const { ctx } = context({ userId: "gm-1", email: "gm1@test.local" });
    const put = await call("PUT", "/api/table", { code: "K7QX2M", value: map("Склеп") }, ctx);
    expect(put.status).toBe(200);

    // Игрок приходит со своей сессией — и даже без неё.
    const { ctx: guest } = context(null);
    const got = await call("GET", "/api/table?code=K7QX2M", null, guest);
    expect(got.status).toBe(200);
    expect(JSON.parse((got.body as { value: string }).value).map.name).toBe("Склеп");
  });

  it("код читается как продиктован: регистр и пробелы не мешают", async () => {
    const { ctx } = context({ userId: "gm-2", email: "gm2@test.local" });
    await call("PUT", "/api/table", { code: "ABCD23", value: map("Двор") }, ctx);
    const { ctx: guest } = context(null);
    const got = await call("GET", "/api/table?code=" + encodeURIComponent("abcd 23"), null, guest);
    expect(got.status).toBe(200);
  });

  it("каждая выкладка поднимает версию: по ней игрок видит, что карта менялась", async () => {
    const { ctx } = context({ userId: "gm-3", email: "gm3@test.local" });
    const first = await call("PUT", "/api/table", { code: "QQWW22", value: map("Раз") }, ctx);
    const second = await call("PUT", "/api/table", { code: "QQWW22", value: map("Два") }, ctx);
    expect((second.body as { version: number }).version).toBeGreaterThan(
      (first.body as { version: number }).version,
    );
  });

  it("чужой стол своим не перебить", async () => {
    const { ctx: first } = context({ userId: "gm-4", email: "gm4@test.local" });
    await call("PUT", "/api/table", { code: "ZZXX33", value: map("Наш") }, first);
    const { ctx: other } = context({ userId: "gm-5", email: "gm5@test.local" });
    const put = await call("PUT", "/api/table", { code: "ZZXX33", value: map("Чужой") }, other);
    expect(put.status).toBe(409);
  });

  it("без входа карту не выложить", async () => {
    const { ctx } = context(null);
    const put = await call("PUT", "/api/table", { code: "MMNN44", value: map("Склеп") }, ctx);
    expect(put.status).toBe(401);
  });

  it("несуществующий стол отвечает понятно, а не пустой картой", async () => {
    const { ctx } = context(null);
    const got = await call("GET", "/api/table?code=NOSUCH", null, ctx);
    expect(got.status).toBe(400); // «O» не из алфавита кодов
    expect((await call("GET", "/api/table?code=PPQQ55", null, ctx)).status).toBe(404);
  });

  it("мастер закрывает стол, и карта пропадает", async () => {
    const { ctx } = context({ userId: "gm-6", email: "gm6@test.local" });
    await call("PUT", "/api/table", { code: "HHJJ66", value: map("Склеп") }, ctx);
    expect((await call("DELETE", "/api/table?code=HHJJ66", null, ctx)).status).toBe(200);
    const { ctx: guest } = context(null);
    expect((await call("GET", "/api/table?code=HHJJ66", null, guest)).status).toBe(404);
  });

  it("чужой стол не закрыть", async () => {
    const { ctx: mine } = context({ userId: "gm-7", email: "gm7@test.local" });
    await call("PUT", "/api/table", { code: "KKNN77", value: map("Склеп") }, mine);
    const { ctx: other } = context({ userId: "gm-8", email: "gm8@test.local" });
    expect((await call("DELETE", "/api/table?code=KKNN77", null, other)).status).toBe(404);
  });

  it("в офлайне стола нет: показывать некому", async () => {
    const { ctx } = context(null, true);
    const put = await call("PUT", "/api/table", { code: "RRSS88", value: map("Склеп") }, ctx);
    expect(put.status).toBe(400);
  });

  /*
   * Обратная дорожка: игрок двигает свою фишку, мастер её подхватывает.
   * Пропуск тот же, что и на чтение, — код стола.
   */
  it("игрок присылает шаг, мастер забирает его", async () => {
    const { ctx } = context({ userId: "gm-9", email: "gm9@test.local" });
    await call("PUT", "/api/table", { code: "TTUU99", value: map("Склеп") }, ctx);

    const { ctx: guest } = context(null);
    const sent = await call(
      "POST",
      "/api/table/move",
      { code: "TTUU99", token: "t1", x: 4, y: 6, by: "Мираэль" },
      guest,
    );
    expect(sent.status).toBe(200);

    const got = await call("GET", "/api/table/move?code=TTUU99", null, ctx);
    expect(got.status).toBe(200);
    expect((got.body as { moves: { token: string; x: number; y: number }[] }).moves).toMatchObject([
      { token: "t1", x: 4, y: 6 },
    ]);
  });

  it("следующий шаг той же фишки затирает прежний", async () => {
    const { ctx } = context({ userId: "gm-10", email: "gm10@test.local" });
    await call("PUT", "/api/table", { code: "VVWW22", value: map("Склеп") }, ctx);
    const { ctx: guest } = context(null);
    await call("POST", "/api/table/move", { code: "VVWW22", token: "t1", x: 1, y: 1 }, guest);
    await call("POST", "/api/table/move", { code: "VVWW22", token: "t1", x: 9, y: 9 }, guest);

    const got = await call("GET", "/api/table/move?code=VVWW22", null, ctx);
    const moves = (got.body as { moves: { x: number }[] }).moves;
    expect(moves).toHaveLength(1);
    expect(moves[0].x).toBe(9);
  });

  it("шаг в несуществующий стол не принимается", async () => {
    const { ctx: guest } = context(null);
    const sent = await call(
      "POST",
      "/api/table/move",
      { code: "XXYY33", token: "t1", x: 1, y: 1 },
      guest,
    );
    expect(sent.status).toBe(404);
  });

  it("непонятный шаг отклоняется до записи", async () => {
    const { ctx } = context({ userId: "gm-11", email: "gm11@test.local" });
    await call("PUT", "/api/table", { code: "YYZZ44", value: map("Склеп") }, ctx);
    const { ctx: guest } = context(null);
    const sent = await call(
      "POST",
      "/api/table/move",
      { code: "YYZZ44", token: "", x: -5, y: 1 },
      guest,
    );
    expect(sent.status).toBe(400);
  });

  it("пока никто не ходил, ответ короткий", async () => {
    const { ctx } = context({ userId: "gm-12", email: "gm12@test.local" });
    await call("PUT", "/api/table", { code: "ZZAA55", value: map("Склеп") }, ctx);
    const { ctx: guest } = context(null);
    await call("POST", "/api/table/move", { code: "ZZAA55", token: "t1", x: 2, y: 2 }, guest);
    const first = await call("GET", "/api/table/move?code=ZZAA55", null, ctx);
    const version = (first.body as { version: number }).version;
    const again = await call("GET", `/api/table/move?code=ZZAA55&since=${version}`, null, ctx);
    expect((again.body as { unchanged?: boolean }).unchanged).toBe(true);
  });

  it("метка «сюда» едет тем же каналом и не затирает шаг", async () => {
    const { ctx } = context({ userId: "gm-14", email: "gm14@test.local" });
    await call("PUT", "/api/table", { code: "BBCC77", value: map("Склеп") }, ctx);
    const { ctx: guest } = context(null);
    await call("POST", "/api/table/move", { code: "BBCC77", token: "t1", x: 1, y: 1, by: "Гром" }, guest);
    await call(
      "POST",
      "/api/table/move",
      { code: "BBCC77", token: "ping", x: 8, y: 3, by: "Гром", kind: "ping" },
      guest,
    );

    const got = await call("GET", "/api/table/move?code=BBCC77", null, ctx);
    const moves = (got.body as { moves: { token: string; kind?: string; x: number }[] }).moves;
    expect(moves).toHaveLength(2);
    expect(moves.find((m) => m.kind === "ping")?.x).toBe(8);
    // Шаг остался на месте: метка ничего не двигает.
    expect(moves.find((m) => m.token === "t1")?.kind).toBeUndefined();
  });

  it("закрытый стол уносит с собой и шаги игроков", async () => {
    const { ctx } = context({ userId: "gm-13", email: "gm13@test.local" });
    await call("PUT", "/api/table", { code: "AABB66", value: map("Склеп") }, ctx);
    const { ctx: guest } = context(null);
    await call("POST", "/api/table/move", { code: "AABB66", token: "t1", x: 2, y: 2 }, guest);
    await call("DELETE", "/api/table?code=AABB66", null, ctx);
    const got = await call("GET", "/api/table/move?code=AABB66", null, ctx);
    expect((got.body as { moves: unknown[] }).moves).toEqual([]);
  });
});

describe("портрет персонажа", () => {
  /** Минимальный персонаж: схема требует боевые числа. */
  const sheet = (patch: Record<string, unknown> = {}) => ({
    name: "Мираэль",
    playerName: "Игрок",
    heritage: "Эльф",
    characterClass: "Плут",
    level: 3,
    strength: 10,
    dexterity: 16,
    constitution: 12,
    intelligence: 12,
    wisdom: 10,
    charisma: 14,
    classDc: 17,
    ac: 18,
    acBase: 10,
    acArmor: 2,
    acShield: 0,
    acBonus: 0,
    armorCheckPenalty: 0,
    armorType: "Кожаный",
    shield: "",
    fortitude: 7,
    fortitudeBase: 3,
    fortitudeAbility: 1,
    fortitudeItem: 0,
    fortitudeTemp: 0,
    reflex: 10,
    reflexBase: 3,
    reflexAbility: 3,
    reflexItem: 0,
    reflexTemp: 0,
    will: 6,
    willBase: 3,
    willAbility: 0,
    willItem: 0,
    willTemp: 0,
    hpMax: 30,
    hpCurrent: 30,
    hpTemp: 0,
    dying: 0,
    wounded: 0,
    speed: 30,
    meleeAttacks: [],
    rangedAttacks: [],
    skills: [],
    ...patch,
  });

  it("ключ портрета сохраняется и возвращается — значит, доедет до второго устройства", async () => {
    const { ctx } = context(null, true);
    const put = await call("PUT", "/api/character", sheet({ portrait: "folk-elf-rogue" }), ctx);
    expect(put.status, JSON.stringify(put.body)).toBe(200);

    const got = await call("GET", "/api/character", null, ctx);
    expect((got.body as { portrait?: string }).portrait).toBe("folk-elf-rogue");
  });

  it("своя картинка тоже сохраняется", async () => {
    const { ctx } = context(null, true);
    const image = "data:image/webp;base64," + "A".repeat(2000);
    await call("PUT", "/api/character", sheet({ portrait: image }), ctx);
    const got = await call("GET", "/api/character", null, ctx);
    expect((got.body as { portrait?: string }).portrait).toBe(image);
  });

  it("без портрета персонаж сохраняется как раньше", async () => {
    const { ctx } = context(null, true);
    const put = await call("PUT", "/api/character", sheet(), ctx);
    expect(put.status).toBe(200);
  });
});

describe("персонажи ездят между устройствами", () => {
  const CHARACTERS = "pfc-db:characters";

  function rows(list: { id: string; name: string; updatedAt: string }[]) {
    const out: Record<string, unknown> = {};
    for (const row of list) out[row.id] = { ...row, playerName: "", level: 1 };
    return JSON.stringify(out);
  }

  async function session() {
    const { ctx } = context();
    const registered = await call(
      "POST",
      "/api/auth/register",
      { email: email(), password: "parol12345" },
      ctx,
    );
    expect(registered.status).toBe(201);
    return ctx;
  }

  it("отправленное с устройства становится записями и возвращается", async () => {
    const ctx = await session();

    const pushed = await call(
      "PUT",
      "/api/state",
      {
        key: CHARACTERS,
        value: rows([{ id: "c1", name: "Гром", updatedAt: "2026-01-01T00:00:00.000Z" }]),
        baseVersion: 0,
      },
      ctx,
    );
    expect(pushed.status).toBe(200);

    // Персонаж виден обычным маршрутом — тем самым, которым живёт сайт.
    const list = await call("GET", "/api/characters", null, ctx);
    expect(list.status).toBe(200);
    expect((list.body as { name: string }[]).map((c) => c.name)).toEqual(["Гром"]);

    const pulled = await call("GET", `/api/state?keys=${CHARACTERS}`, null, ctx);
    const doc = (pulled.body as { documents: { key: string; value: string; version: number }[] })
      .documents[0];
    expect(doc.key).toBe(CHARACTERS);
    expect(JSON.parse(doc.value).c1.name).toBe("Гром");
  });

  it("повторное чтение не поднимает версию — иначе обмен ходил бы кругами", async () => {
    const ctx = await session();
    await call(
      "PUT",
      "/api/state",
      {
        key: CHARACTERS,
        value: rows([{ id: "sync-repeat-c1", name: "Гром", updatedAt: "2026-01-01T00:00:00.000Z" }]),
        baseVersion: 0,
      },
      ctx,
    );
    const first = await call("GET", `/api/state?keys=${CHARACTERS}`, null, ctx);
    const second = await call("GET", `/api/state?keys=${CHARACTERS}`, null, ctx);
    const version = (r: typeof first) =>
      (r.body as { documents: { version: number }[] }).documents[0].version;
    expect(version(second)).toBe(version(first));
  });

  it("правка мимо обмена — с сайта — поднимает версию", async () => {
    const ctx = await session();
    await call(
      "PUT",
      "/api/state",
      {
        key: CHARACTERS,
        value: rows([{ id: "sync-edited-c1", name: "Гром", updatedAt: "2026-01-01T00:00:00.000Z" }]),
        baseVersion: 0,
      },
      ctx,
    );
    const before = await call("GET", `/api/state?keys=${CHARACTERS}`, null, ctx);
    const beforeVersion = (before.body as { documents: { version: number }[] }).documents[0]
      .version;

    // Сайт правит запись напрямую, ничего не зная про обмен: он так и живёт.
    const existing = await getCharacterById("sync-edited-c1");
    expect(existing).toBeTruthy();
    await upsertPf2eCharacter({ ...existing!, name: "Гроза" });

    const after = await call("GET", `/api/state?keys=${CHARACTERS}`, null, ctx);
    const doc = (after.body as { documents: { value: string; version: number }[] }).documents[0];
    expect(doc.version).toBeGreaterThan(beforeVersion);
    expect(JSON.parse(doc.value)["sync-edited-c1"].name).toBe("Гроза");
  });

  it("чужие персонажи в состояние не попадают", async () => {
    const mine = await session();
    const theirs = await session();
    await call(
      "PUT",
      "/api/state",
      {
        key: CHARACTERS,
        value: rows([{ id: "sync-owned-c1", name: "Мой", updatedAt: "2026-01-01T00:00:00.000Z" }]),
        baseVersion: 0,
      },
      mine,
    );
    await call(
      "PUT",
      "/api/state",
      {
        key: CHARACTERS,
        value: rows([{ id: "sync-other-c2", name: "Чужой", updatedAt: "2026-01-01T00:00:00.000Z" }]),
        baseVersion: 0,
      },
      theirs,
    );
    const pulled = await call("GET", `/api/state?keys=${CHARACTERS}`, null, mine);
    const value = (pulled.body as { documents: { value: string }[] }).documents[0].value;
    expect(Object.keys(JSON.parse(value))).toEqual(["sync-owned-c1"]);
  });
});
