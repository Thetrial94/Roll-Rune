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
  tablePrefix?: string;
}

/** An isolated namespace lets integration tests share an endpoint without touching app tables. */
export function validateTablePrefix(prefix: string): string {
  if (prefix && !/^[a-zA-Z0-9_-]{1,60}$/.test(prefix)) throw new Error("Invalid YDB_TABLE_PREFIX");
  return prefix;
}

export function prefixTableInput(input: Record<string, unknown>, prefix: string): Record<string, unknown> {
  if (!prefix) return input;
  validateTablePrefix(prefix);
  const mapped = { ...input };
  if (typeof input.TableName === "string") mapped.TableName = prefix + input.TableName;
  if (Array.isArray(input.TransactItems)) {
    mapped.TransactItems = input.TransactItems.map(item => Object.fromEntries(
      Object.entries(item as Record<string, Record<string, unknown>>).map(([operation, params]) =>
        [operation, prefixTableInput(params, prefix)]),
    ));
  }
  return mapped;
}

/** Independent, post-serialization fence. Even a broken/removed input mapper
 * must not send a request to an application table during an isolated test. */
export function assertSerializedTableNamespace(body: unknown, prefix: string): void {
  if (!prefix) return;
  validateTablePrefix(prefix);
  const allowed = new Set(TABLE_NAMES.map(name => prefix + name));
  const rejected = () => new Error("Refusing database request outside the isolated table namespace");
  let input: Record<string, unknown>;
  try {
    const text = typeof body === "string" ? body : body instanceof Uint8Array ? new TextDecoder().decode(body) : undefined;
    if (text === undefined) throw rejected();
    input = JSON.parse(text);
  } catch { throw rejected(); }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw rejected();
  if (Object.hasOwn(input, "TransactItems")) {
    if (Object.hasOwn(input, "TableName") || !Array.isArray(input.TransactItems) || !input.TransactItems.length) throw rejected();
    for (const item of input.TransactItems) {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw rejected();
      const entries = Object.entries(item);
      if (entries.length !== 1 || !["Get", "Put", "Update", "Delete", "ConditionCheck"].includes(entries[0][0])) throw rejected();
      const value = entries[0][1] as Record<string, unknown> | null;
      if (!value || typeof value !== "object" || typeof value.TableName !== "string" || !allowed.has(value.TableName) || Object.hasOwn(value, "TransactItems")) throw rejected();
    }
  } else if (typeof input.TableName !== "string" || !allowed.has(input.TableName)) throw rejected();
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
    tablePrefix: validateTablePrefix(process.env.YDB_TABLE_PREFIX || ""),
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
  if (config.tablePrefix) {
    const prefix = validateTablePrefix(config.tablePrefix);
    client.middlewareStack.add(next => async args => next({
      ...args, input: prefixTableInput(args.input as Record<string, unknown>, prefix),
    }), { step: "initialize", name: "rollAndRuneTableNamespace" });
    client.middlewareStack.add(next => async args => {
      assertSerializedTableNamespace((args.request as { body?: unknown } | undefined)?.body, prefix);
      return next(args);
    }, { step: "build", priority: "high", name: "rollAndRuneSerializedNamespaceFence" });
  }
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
            // DocumentClient shares base.middlewareStack: it applies the namespace here too.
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
