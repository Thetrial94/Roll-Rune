/**
 * Письма: восстановление пароля.
 *
 * Отправка идёт через Yandex Cloud Postbox — сервис с API, совместимым с
 * Amazon SES. Настраивается переменными окружения; без них письма не уходят, а
 * приложение продолжает работать: в офлайне ссылка показывается прямо на
 * экране, на ненастроенном сервере — пишется в журнал.
 *
 * Переменные:
 *   POSTBOX_ACCESS_KEY_ID, POSTBOX_SECRET_ACCESS_KEY — статический ключ
 *     сервисного аккаунта с ролью postbox.sender;
 *   MAIL_FROM      — адрес отправителя на подтверждённом домене;
 *   APP_URL        — адрес приложения, из него собирается ссылка в письме;
 *   POSTBOX_REGION — регион, по умолчанию ru-central1.
 */

export interface MailConfig {
  accessKeyId: string;
  secretAccessKey: string;
  from: string;
  region: string;
  endpoint: string;
}

export function readMailConfig(): MailConfig | null {
  const accessKeyId = process.env.POSTBOX_ACCESS_KEY_ID;
  const secretAccessKey = process.env.POSTBOX_SECRET_ACCESS_KEY;
  const from = process.env.MAIL_FROM;
  if (!accessKeyId || !secretAccessKey || !from) return null;
  return {
    accessKeyId,
    secretAccessKey,
    from,
    region: process.env.POSTBOX_REGION || "ru-central1",
    endpoint: process.env.POSTBOX_ENDPOINT || "https://postbox.cloud.yandex.net",
  };
}

/** Адрес приложения без завершающего слэша — из него собираются ссылки. */
export function appUrl(): string {
  return (process.env.APP_URL || "").replace(/\/+$/, "");
}

export function resetLink(token: string): string {
  const base = appUrl();
  const path = `/reset-password?token=${encodeURIComponent(token)}`;
  return base ? `${base}${path}` : path;
}

export interface MailMessage {
  subject: string;
  text: string;
  html: string;
}

/** Текст письма собирается отдельно от отправки — так его можно проверить. */
export function buildResetMessage(link: string): MailMessage {
  const subject = "Roll & Rune: восстановление пароля";
  const text = [
    "Вы запросили смену пароля в Roll & Rune.",
    "",
    `Перейдите по ссылке, чтобы задать новый пароль: ${link}`,
    "",
    "Ссылка действует час. Если вы ничего не запрашивали, просто удалите это письмо —",
    "пароль останется прежним.",
  ].join("\n");
  const html = [
    "<p>Вы запросили смену пароля в Roll &amp; Rune.</p>",
    `<p><a href="${link}">Задать новый пароль</a></p>`,
    "<p>Ссылка действует час. Если вы ничего не запрашивали, просто удалите это письмо —",
    "пароль останется прежним.</p>",
  ].join("\n");
  return { subject, text, html };
}

export interface SendResult {
  sent: boolean;
  /** Почему не отправили — для журнала, наружу не отдаётся. */
  reason?: string;
}

/**
 * Отправка письма. Клиент подгружается лениво: в браузерную сборку он не
 * попадает, а на ненастроенном сервере даже не создаётся.
 */
export async function sendMail(
  to: string,
  message: MailMessage,
): Promise<SendResult> {
  if (typeof window !== "undefined") {
    return { sent: false, reason: "офлайн-режим" };
  }
  const config = readMailConfig();
  if (!config) return { sent: false, reason: "почта не настроена" };

  try {
    const { SESv2Client, SendEmailCommand } = await import(
      "@aws-sdk/client-sesv2"
    );
    const client = new SESv2Client({
      region: config.region,
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    await client.send(
      new SendEmailCommand({
        FromEmailAddress: config.from,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: message.subject, Charset: "UTF-8" },
            Body: {
              Text: { Data: message.text, Charset: "UTF-8" },
              Html: { Data: message.html, Charset: "UTF-8" },
            },
          },
        },
      }),
    );
    return { sent: true };
  } catch (error) {
    console.error("Не удалось отправить письмо:", error);
    return { sent: false, reason: "ошибка отправки" };
  }
}
