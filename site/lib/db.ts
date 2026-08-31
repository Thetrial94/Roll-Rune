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
} from "@aws-sdk/lib-dynamodb";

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
function applyUpdateExpression(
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
function matchesCondition(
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

/* eslint-disable @typescript-eslint/no-explicit-any */
interface SendResult {
  Item?: any;
  Items?: any[];
  Attributes?: any;
}

class LocalDocClient {
   
  async send(command: any): Promise<SendResult> {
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
      table[id] = newItem as Item;
      saveTable(String(TableName), table);
      return {};
    }

    if (command instanceof DeleteCommand) {
      const { TableName, Key } = command.input;
      const table = loadTable(String(TableName));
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
  if (!remoteEnabled()) return null;
  const { readRemoteConfig, getRemoteDocClient, ensureTables } = await import(
    "@/lib/db-remote"
  );
  const config = readRemoteConfig();
  if (!config) return null;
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
export const docClient = {
   
  async send(command: any): Promise<any> {
    const client = await resolveRemote();
    if (client) return client.send(command);
    return localClient.send(command);
  },
};

export async function isDatabaseAvailable(): Promise<boolean> {
  // В браузере — localStorage, на сервере — YDB либо память процесса.
  return true;
}

export function resetDbAvailableCache(): void {
  remote = null;
}
