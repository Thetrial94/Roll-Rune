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

import {
  DynamoDBClient,
  CreateTableCommand,
  ResourceInUseException,
} from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { TABLE_SCHEMAS, TABLE_NAMES } from "@/lib/schema";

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
  if (!endpoint && !accessKeyId && !secretAccessKey) return null;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Incomplete YDB configuration: endpoint and both credentials are required");
  }
  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    region: process.env.YDB_REGION || "ru-central1",
  };
}

let client: DynamoDBDocumentClient | null = null;
let base: DynamoDBClient | null = null;
let ready: Promise<void> | null = null;

/** Клиент создаётся один раз на процесс: соединения переиспользуются. */
export function getRemoteDocClient(
  config: RemoteConfig,
): DynamoDBDocumentClient {
  if (client) return client;
  base = new DynamoDBClient({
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

/**
 * Таблицы в YDB заводит само приложение при первом обращении.
 *
 * Схема описана в `lib/schema.ts` и одна на все режимы работы, поэтому
 * повторять её руками в консоли не нужно. Создание идемпотентно: если таблица
 * уже есть, сервис отвечает отказом «занято», и мы его молча пропускаем.
 */
export async function ensureTables(config: RemoteConfig): Promise<void> {
  if (ready) return ready;
  ready = (async () => {
    getRemoteDocClient(config);
    if (!base) return;
    for (const name of TABLE_NAMES) {
      const schema = TABLE_SCHEMAS[name];
      try {
        await base.send(
          new CreateTableCommand({
            TableName: schema.name,
            KeySchema: schema.keySchema,
            AttributeDefinitions: schema.attributeDefinitions,
            ...(schema.globalSecondaryIndexes
              ? { GlobalSecondaryIndexes: schema.globalSecondaryIndexes }
              : {}),
            BillingMode: "PAY_PER_REQUEST",
          }),
        );
        console.log("Создана таблица", schema.name);
      } catch (error) {
        // Таблица уже есть — обычное дело при каждом запуске.
        if (error instanceof ResourceInUseException) continue;
        const message = String((error as Error)?.message ?? error);
        if (/exists|занят/i.test(message)) continue;
        throw error;
      }
    }
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}
