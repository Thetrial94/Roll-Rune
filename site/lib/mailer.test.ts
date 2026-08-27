import { describe, it, expect, afterEach } from "vitest";
import {
  buildResetMessage,
  resetLink,
  readMailConfig,
  appUrl,
  sendMail,
} from "@/lib/mailer";

const saved = { ...process.env };

afterEach(() => {
  process.env = { ...saved };
});

describe("письмо о смене пароля", () => {
  it("содержит ссылку и в тексте, и в разметке", () => {
    const message = buildResetMessage("https://roll.example/reset-password?token=abc");
    expect(message.subject).toContain("Roll & Rune");
    expect(message.text).toContain("https://roll.example/reset-password?token=abc");
    expect(message.html).toContain('href="https://roll.example/reset-password?token=abc"');
  });

  it("предупреждает о сроке действия", () => {
    expect(buildResetMessage("https://x/y").text).toContain("час");
  });
});

describe("ссылка на смену пароля", () => {
  it("собирается из адреса приложения", () => {
    process.env.APP_URL = "https://roll.example/";
    expect(resetLink("abc")).toBe("https://roll.example/reset-password?token=abc");
  });

  it("без адреса приложения остаётся относительной", () => {
    delete process.env.APP_URL;
    expect(resetLink("abc")).toBe("/reset-password?token=abc");
  });

  it("токен экранируется", () => {
    delete process.env.APP_URL;
    expect(resetLink("a b/c")).toBe("/reset-password?token=a%20b%2Fc");
  });

  it("завершающие слэши в адресе не задваиваются", () => {
    process.env.APP_URL = "https://roll.example///";
    expect(appUrl()).toBe("https://roll.example");
  });
});

describe("настройка почты", () => {
  it("без ключей почта считается ненастроенной", () => {
    delete process.env.POSTBOX_ACCESS_KEY_ID;
    delete process.env.POSTBOX_SECRET_ACCESS_KEY;
    delete process.env.MAIL_FROM;
    expect(readMailConfig()).toBeNull();
  });

  it("с ключами возвращает адрес сервиса по умолчанию", () => {
    process.env.POSTBOX_ACCESS_KEY_ID = "key";
    process.env.POSTBOX_SECRET_ACCESS_KEY = "secret";
    process.env.MAIL_FROM = "no-reply@roll.example";
    const config = readMailConfig();
    expect(config?.endpoint).toBe("https://postbox.cloud.yandex.net");
    expect(config?.region).toBe("ru-central1");
  });

  it("ненастроенная почта не отправляет и говорит почему", async () => {
    delete process.env.MAIL_FROM;
    const result = await sendMail("a@b.c", buildResetMessage("https://x/y"));
    expect(result.sent).toBe(false);
    expect(result.reason).toBe("почта не настроена");
  });
});
