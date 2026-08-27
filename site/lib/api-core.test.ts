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
