import { describe, it, expect } from "vitest";
import {
  authorizeUrl,
  parseProfile,
  exchangeCode,
  fetchProfile,
  AUTHORIZE_URL,
  type YandexConfig,
} from "@/lib/oauth-yandex";

const config: YandexConfig = {
  clientId: "client-123",
  clientSecret: "secret-456",
  redirectUri: "https://roll.example/api/auth/yandex/callback",
};

describe("адрес страницы согласия", () => {
  it("содержит все нужные параметры", () => {
    const url = new URL(authorizeUrl(config, "state-789"));
    expect(`${url.origin}${url.pathname}`).toBe(AUTHORIZE_URL);
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("client_id")).toBe("client-123");
    expect(url.searchParams.get("redirect_uri")).toBe(config.redirectUri);
    expect(url.searchParams.get("state")).toBe("state-789");
  });

  it("секрет в адрес не попадает", () => {
    expect(authorizeUrl(config, "state")).not.toContain("secret-456");
  });
});

describe("разбор ответа о пользователе", () => {
  it("берёт основной адрес почты", () => {
    const profile = parseProfile({
      id: "42",
      default_email: "Player@Yandex.RU",
      real_name: "Александр",
    });
    expect(profile).toEqual({
      id: "42",
      email: "player@yandex.ru",
      displayName: "Александр",
    });
  });

  it("если основного адреса нет, берёт первый из списка", () => {
    const profile = parseProfile({ id: "7", emails: ["a@ya.ru", "b@ya.ru"] });
    expect(profile?.email).toBe("a@ya.ru");
  });

  it("имя подставляется из логина, если настоящего нет", () => {
    const profile = parseProfile({ id: "7", default_email: "a@ya.ru", login: "gm" });
    expect(profile?.displayName).toBe("gm");
  });

  it("без почты профиль не принимается", () => {
    expect(parseProfile({ id: "7" })).toBeNull();
  });

  it("без идентификатора профиль не принимается", () => {
    expect(parseProfile({ default_email: "a@ya.ru" })).toBeNull();
  });

  it("мусор не ломает разбор", () => {
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile("строка")).toBeNull();
  });
});

describe("обмен кода на токен", () => {
  it("отправляет код и возвращает токен", async () => {
    let sentBody = "";
    const fetcher = (async (_url: string, init?: RequestInit) => {
      sentBody = String(init?.body ?? "");
      return {
        ok: true,
        json: async () => ({ access_token: "token-1" }),
      } as Response;
    }) as unknown as typeof fetch;

    const token = await exchangeCode(config, "code-1", fetcher);
    expect(token).toBe("token-1");
    expect(sentBody).toContain("code=code-1");
    expect(sentBody).toContain("client_id=client-123");
  });

  it("ошибка обмена возвращает пусто", async () => {
    const fetcher = (async () => ({ ok: false }) as Response) as unknown as typeof fetch;
    expect(await exchangeCode(config, "code-1", fetcher)).toBeNull();
  });

  it("ответ без токена возвращает пусто", async () => {
    const fetcher = (async () =>
      ({ ok: true, json: async () => ({}) }) as Response) as unknown as typeof fetch;
    expect(await exchangeCode(config, "code-1", fetcher)).toBeNull();
  });
});

describe("запрос профиля", () => {
  it("токен уходит в заголовке", async () => {
    let auth = "";
    const fetcher = (async (_url: string, init?: RequestInit) => {
      auth = String(
        (init?.headers as Record<string, string> | undefined)?.Authorization,
      );
      return {
        ok: true,
        json: async () => ({ id: "1", default_email: "a@ya.ru" }),
      } as Response;
    }) as unknown as typeof fetch;

    const profile = await fetchProfile("token-1", fetcher);
    expect(auth).toBe("OAuth token-1");
    expect(profile?.email).toBe("a@ya.ru");
  });

  it("отказ Яндекса возвращает пусто", async () => {
    const fetcher = (async () => ({ ok: false }) as Response) as unknown as typeof fetch;
    expect(await fetchProfile("token-1", fetcher)).toBeNull();
  });
});
