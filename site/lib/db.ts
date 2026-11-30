/**
 * Доступ к данным. Один и тот же интерфейс — два хранилища.
 *
 * В браузере (настольная сборка, телефон, статический сайт) docClient
 * эмулирует DynamoDB DocumentClient поверх localStorage: база всегда под
 * рукой и работает без сети.
 *
 * На сервере, когда заданы переменные окружения YDB_*, тот же docClient
 * становится настоящим клиентом YDB в режиме документов (см. lib/db-remote.ts).
 * Клиент подгружается лениво, поэтому в браузерную сборку не попадает.
 * Если переменных нет — на сервере остаётся эмулятор, и статическая сборка
 * ведёт себя как раньше.
 */
import {
  GetCommand,
  PutCommand,
  DeleteCommand,
  ScanCommand,
  QueryCommand,
  UpdateCommand,
  TransactGetCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { getScopedDataClient } from "@/lib/db-context";

const STORAGE_PREFIX = "pfc-db:";

type Item = Record<string, unknown>;

function isBrowser(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

/**
 * На сервере без настроенной базы данные держатся в памяти процесса. Это режим
 * разработки и проверок: перезапуск всё обнуляет, но приложение полностью
 * работоспособно и не требует облака.
 */
const memoryTables = new Map<string, Record<string, Item>>();

function loadTable(table: string): Record<string, Item> {
  if (!isBrowser()) return memoryTables.get(table) ?? {};
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + table);
    return raw ? (JSON.parse(raw) as Record<string, Item>) : {};
  } catch {
    return {};
  }
}

/**
 * Таблицы, которые ездят между устройствами. Отметка времени правки нужна
 * обмену: по ней он решает, чья сторона свежее, когда менялось с обеих. Без
 * неё местная правка всегда выглядела бы «только что» и всегда побеждала.
 */
const SYNCED_TABLES = new Set([
  "characters",
  "inventory",
  "notes",
  "character_history",
  "equipment",
]);

function saveTable(table: string, data: Record<string, Item>): void {
  if (!isBrowser()) {
    memoryTables.set(table, data);
    return;
  }
  window.localStorage.setItem(STORAGE_PREFIX + table, JSON.stringify(data));
  if (SYNCED_TABLES.has(table)) markChanged(STORAGE_PREFIX + table);
}

/**
 * Отметка о местной правке. Обмен живёт в другом слое и импортировать его
 * сюда нельзя — вышло бы кольцо, — поэтому пишем в те же ключи напрямую:
 * это ровно то, что делает `touch` в lib/sync-client.ts.
 */
function markChanged(key: string): void {
  try {
    window.localStorage.setItem(`rnr-sync:${key}:at`, new Date().toISOString());
    window.dispatchEvent(new CustomEvent("rnr-sync-dirty", { detail: key }));
  } catch {
    // Обмену просто некому сообщить — на следующем проходе он увидит правку
    // по самому значению.
  }
}

function resolveName(
  name: string,
  names: Record<string, string> | undefined
): string {
  if (name.startsWith("#")) {
    return names?.[name] ?? name.slice(1);
  }
  return name;
}

/** Применяет простые UpdateExpression вида
 *  "set a = :v, #b = :w" и/или "remove x, #y". */
export function applyUpdateExpression(
  item: Item,
  expression: string,
  values: Record<string, unknown> | undefined,
  names: Record<string, string> | undefined
): Item {
  const result: Item = { ...item };
  const clauses = expression.match(
    /(set|remove)\s+[^]*?(?=(?:\s+(?:set|remove)\s+)|$)/gi
  );
  for (const clause of clauses ?? []) {
    const trimmed = clause.trim();
    if (/^set\s/i.test(trimmed)) {
      const body = trimmed.replace(/^set\s+/i, "");
      for (const part of body.split(",")) {
        const [lhs, rhs] = part.split("=").map((s) => s.trim());
        if (!lhs || !rhs) continue;
        const attr = resolveName(lhs, names);
        result[attr] = values?.[rhs];
      }
    } else if (/^remove\s/i.test(trimmed)) {
      const body = trimmed.replace(/^remove\s+/i, "");
      for (const part of body.split(",")) {
        const attr = resolveName(part.trim(), names);
        delete result[attr];
      }
    }
  }
  return result;
}

/** Разбирает выражения вида "attr = :val" (Filter/KeyCondition). */
export function matchesCondition(
  item: Item,
  expression: string,
  values: Record<string, unknown> | undefined,
  names: Record<string, string> | undefined
): boolean {
  for (const part of expression.split(/\s+and\s+/i)) {
    const [lhs, rhs] = part.split("=").map((s) => s.trim());
    if (!lhs || !rhs) continue;
    const attr = resolveName(lhs, names);
    if (item[attr] !== values?.[rhs]) return false;
  }
  return true;
}

/** The emulator must enforce the same write preconditions as DynamoDB. */
export function assertWriteCondition(
  existing: Item | undefined,
  expression: string | undefined,
  values: Record<string, unknown> | undefined,
  names: Record<string, string> | undefined,
): void {
  if (!expression) return;
  const satisfied = expression.split(/\s+OR\s+/i).some((alternative) =>
    alternative.split(/\s+AND\s+/i).every((part) => {
      const absent = /^attribute_not_exists\(([^)]+)\)$/.exec(part.trim());
      if (absent) return existing?.[resolveName(absent[1], names)] === undefined;
      const present = /^attribute_exists\(([^)]+)\)$/.exec(part.trim());
      if (present) return existing?.[resolveName(present[1], names)] !== undefined;
      const equal = /^([#\w]+)\s*=\s*(:\w+)$/.exec(part.trim());
      const less = /^([#\w]+)\s*<\s*(:\w+)$/.exec(part.trim());
      if (less) return Number(existing?.[resolveName(less[1], names)]) < Number(values?.[less[2]]);
      if (!equal) throw new Error(`Unsupported write condition: ${part}`);
      return existing?.[resolveName(equal[1], names)] === values?.[equal[2]];
    }),
  );
  if (!satisfied) {
    const error = new Error("Conditional write rejected");
    error.name = "ConditionalCheckFailedException";
    throw error;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
interface SendResult {
  Item?: any;
  Items?: any[];
  Attributes?: any;
  Responses?: { Item?: any }[];
}

class LocalDocClient {
   
  async send(command: any): Promise<SendResult> {
    if (command instanceof TransactGetCommand) {
      return { Responses: (command.input.TransactItems ?? []).map(({ Get }) => ({
        Item: Get ? structuredClone(loadTable(String(Get.TableName))[String(Get.Key?.id)]) : undefined,
      })) };
    }
    if (command instanceof TransactWriteCommand) {
      if (isBrowser()) throw new Error("Transactions are only used by the server repository");
      const actions = command.input.TransactItems ?? [];
      if (actions.length > 25) throw new Error("Document API transaction exceeds 25 actions");
      const staged = new Map<string, Record<string, Item>>();
      const seen = new Set<string>();
      for (const action of actions) {
        const operation = action.Put ?? action.Delete ?? action.Update ?? action.ConditionCheck;
        if (!operation) throw new Error("Empty transaction action");
        const name = String(operation.TableName);
        const id = String(action.Put?.Item?.id ?? (operation as { Key?: Item }).Key?.id);
        const key = `${name}:${id}`;
        if (seen.has(key)) throw new Error("Duplicate item in transaction");
        seen.add(key);
        const table = staged.get(name) ?? structuredClone(loadTable(name));
        staged.set(name, table);
        try {
          assertWriteCondition(table[id], operation.ConditionExpression,
            operation.ExpressionAttributeValues, operation.ExpressionAttributeNames);
        } catch (error) {
          if (error instanceof Error && error.name === "ConditionalCheckFailedException") {
            error.name = "TransactionCanceledException";
          }
          throw error;
        }
        if (action.Put) table[id] = structuredClone(action.Put.Item) as Item;
        if (action.Delete) delete table[id];
        if (action.Update) table[id] = applyUpdateExpression(table[id] ?? { id },
          action.Update.UpdateExpression ?? "", action.Update.ExpressionAttributeValues, action.Update.ExpressionAttributeNames);
      }
      // No await: other in-memory requests can see only the complete transaction.
      for (const [name, table] of staged) saveTable(name, table);
      return {};
    }
    if (command instanceof GetCommand) {
      const { TableName, Key } = command.input;
      const table = loadTable(String(TableName));
      const id = String((Key as Item).id);
      return { Item: table[id] };
    }

    if (command instanceof PutCommand) {
      const { TableName, Item: newItem } = command.input;
      const table = loadTable(String(TableName));
      const id = String((newItem as Item).id);
      assertWriteCondition(table[id], command.input.ConditionExpression,
        command.input.ExpressionAttributeValues, command.input.ExpressionAttributeNames);
      table[id] = newItem as Item;
      saveTable(String(TableName), table);
      return {};
    }

    if (command instanceof DeleteCommand) {
      const { TableName, Key } = command.input;
      const table = loadTable(String(TableName));
      assertWriteCondition(table[String((Key as Item).id)], command.input.ConditionExpression,
        command.input.ExpressionAttributeValues, command.input.ExpressionAttributeNames);
      delete table[String((Key as Item).id)];
      saveTable(String(TableName), table);
      return {};
    }

    if (command instanceof ScanCommand) {
      const { TableName, FilterExpression, ExpressionAttributeValues } =
        command.input;
      const table = loadTable(String(TableName));
      let items = Object.values(table);
      if (FilterExpression) {
        items = items.filter((item) =>
          matchesCondition(
            item,
            FilterExpression,
            ExpressionAttributeValues,
            command.input.ExpressionAttributeNames
          )
        );
      }
      return { Items: items };
    }

    if (command instanceof QueryCommand) {
      const {
        TableName,
        KeyConditionExpression,
        ExpressionAttributeValues,
        ExpressionAttributeNames,
      } = command.input;
      const table = loadTable(String(TableName));
      let items = Object.values(table);
      if (KeyConditionExpression) {
        items = items.filter((item) =>
          matchesCondition(
            item,
            KeyConditionExpression,
            ExpressionAttributeValues,
            ExpressionAttributeNames
          )
        );
      }
      return { Items: items };
    }

    if (command instanceof UpdateCommand) {
      const {
        TableName,
        Key,
        UpdateExpression,
        ExpressionAttributeValues,
        ExpressionAttributeNames,
      } = command.input;
      const table = loadTable(String(TableName));
      const id = String((Key as Item).id);
      const existing = table[id] ?? { id };
      assertWriteCondition(table[id], command.input.ConditionExpression,
        command.input.ExpressionAttributeValues, command.input.ExpressionAttributeNames);
      const updated = applyUpdateExpression(
        existing,
        UpdateExpression ?? "",
        ExpressionAttributeValues,
        ExpressionAttributeNames
      );
      table[id] = updated;
      saveTable(String(TableName), table);
      return { Attributes: updated };
    }

    // Прочие команды (ListTables и т.п.) в офлайн-режиме не нужны.
    return {};
  }
}

const localClient = new LocalDocClient();

/** Настоящая база нужна только на сервере и только при заданных переменных. */
function remoteEnabled(): boolean {
  return typeof window === "undefined" && !!process.env.YDB_ENDPOINT;
}

 
let remote: { send(command: any): Promise<any> } | null = null;

async function resolveRemote(): Promise<{
   
  send(command: any): Promise<any>;
} | null> {
  if (remote) return remote;
  if (!remoteEnabled()) {
    if (typeof window === "undefined" && process.env.NODE_ENV === "production" &&
        process.env.ALLOW_IN_MEMORY_DB !== "1") {
      throw new Error("YDB_ENDPOINT must be configured for the production server");
    }
    return null;
  }
  const { readRemoteConfig, getRemoteDocClient, ensureTables } = await import(
    "@/lib/db-remote"
  );
  const config = readRemoteConfig();
  if (!config) throw new Error("Missing database configuration");
  // Таблицы заводятся при первом обращении и только один раз на процесс.
  await ensureTables(config);
  remote = getRemoteDocClient(config);
  return remote;
}

/**
 * Единая точка входа: сначала пробуем настоящую базу, иначе работаем с
 * localStorage. Решение принимается на каждом запросе, но клиент создаётся
 * один раз.
 */
export const rawDocClient = {
   
  async send(command: any): Promise<any> {
    const client = await resolveRemote();
    if (client) return client.send(command);
    return localClient.send(command);
  },
};

export const docClient = {
  async send(command: any): Promise<any> {
    return (getScopedDataClient() ?? rawDocClient).send(command);
  },
};

export async function isDatabaseAvailable(): Promise<boolean> {
  try {
    const client = await resolveRemote();
    if (client) await client.send(new GetCommand({ TableName: "users", Key: { id: "__health__" } }));
    return true;
  } catch {
    return false;
  }
}

export function resetDbAvailableCache(): void {
  remote = null;
}
