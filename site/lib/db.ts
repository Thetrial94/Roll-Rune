/**
 * Офлайн-режим: docClient эмулирует DynamoDB DocumentClient поверх
 * localStorage браузера. На сервере (во время статической сборки)
 * база считается недоступной, и API-логика не вызывается.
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

function loadTable(table: string): Record<string, Item> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + table);
    return raw ? (JSON.parse(raw) as Record<string, Item>) : {};
  } catch {
    return {};
  }
}

function saveTable(table: string, data: Record<string, Item>): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_PREFIX + table, JSON.stringify(data));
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

export const docClient = new LocalDocClient();

export async function isDatabaseAvailable(): Promise<boolean> {
  // В браузере данные хранятся в localStorage — «база» всегда доступна.
  // Во время статической сборки (на сервере) база недоступна.
  return isBrowser();
}

export function resetDbAvailableCache(): void {
  // Кэш недоступности не используется в офлайн-режиме.
}
