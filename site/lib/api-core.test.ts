import { describe, it, expect, beforeEach } from "vitest";
import {
  routeRequest,
  type ApiRequestContext,
  type ApiSession,
} from "@/lib/api-core";
import { resetDbAvailableCache } from "@/lib/db";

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
    expect(result.status).toBe(404);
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
