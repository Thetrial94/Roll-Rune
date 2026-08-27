/**
 * Настоящая база: YDB в режиме документов, совместимая с Amazon DynamoDB.
 *
 * Модуль подключается только на сервере и только когда заданы переменные
 * окружения. Офлайновые сборки его не грузят вовсе — эмулятор поверх
 * localStorage живёт в `lib/db.ts`.
 *
 * Переменные:
 *   YDB_ENDPOINT           — адрес Document API базы;
 *   YDB_ACCESS_KEY_ID      — идентификатор статического ключа сервисного аккаунта;
 *   YDB_SECRET_ACCESS_KEY  — секрет этого ключа;
 *   YDB_REGION             — регион, по умолчанию ru-central1.
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

export interface RemoteConfig {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}

export function readRemoteConfig(): RemoteConfig | null {
  const endpoint = process.env.YDB_ENDPOINT;
  const accessKeyId = process.env.YDB_ACCESS_KEY_ID;
  const secretAccessKey = process.env.YDB_SECRET_ACCESS_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    region: process.env.YDB_REGION || "ru-central1",
  };
}

let client: DynamoDBDocumentClient | null = null;

/** Клиент создаётся один раз на процесс: соединения переиспользуются. */
export function getRemoteDocClient(
  config: RemoteConfig,
): DynamoDBDocumentClient {
  if (client) return client;
  const base = new DynamoDBClient({
    endpoint: config.endpoint,
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  client = DynamoDBDocumentClient.from(base, {
    marshallOptions: {
      // Пустые строки в листе персонажа — обычное дело, терять их нельзя.
      convertEmptyValues: false,
      removeUndefinedValues: true,
    },
  });
  return client;
}
