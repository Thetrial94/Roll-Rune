/**
 * Записи базы как состояния обмена.
 *
 * Единый аккаунт упирался в то, что у сайта и у офлайновых сборок разные
 * хранилища: сайт читает записи в базе, а настольная программа и телефон —
 * свою местную копию. Синхронизация умела возить только целые состояния
 * (кампании, карты, бои), и персонажи с заметками в неё не попадали: они
 * лежат записями, а не одним куском.
 *
 * Здесь эта пропасть и закрывается. Для обмена таблица выглядит как одно
 * состояние — тот же вид, в котором её держит местная копия: объект «ключ
 * записи → запись». Но это не отдельное хранилище, а проекция: на чтение
 * записи собираются в объект, на запись — раскладываются обратно. Значит
 * второго места правды не заводится, и сайт, который пишет в записи напрямую,
 * остаётся первым среди равных: его правка видна обмену сразу.
 *
 * Таблицы бывают двух устройств. В одних запись на каждую вещь, и владелец
 * записан в ней самой — предметы, заметки, персонажи. В других запись одна на
 * владельца, и его идентификатор служит ключом — история и экипировка; у
 * офлайновой сборки владельца нет, и ключ там всегда `default`. Разница
 * спрятана здесь, наружу обе выглядят одинаково.
 */

import { ScanCommand, GetCommand, PutCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/db";
import { readAllPages } from "@/lib/db-pages";
import { TableName } from "@/lib/schema";

/** Ключ обмена — имя местной таблицы: обмену нечего перекладывать. */
const PREFIX = "pfc-db:";

/** Ключ записи в офлайновой сборке, где владелец один и безымянный. */
const LOCAL_OWNER = "default";

interface Projected {
  table: string;
  /** Запись одна на владельца: ключ записи — он сам. */
  singleton?: boolean;
}

/**
 * Что ездит. Порядок неважен, важно совпадение с именами таблиц: ключ обмена
 * складывается из приставки и имени, а местная копия лежит ровно под ним.
 */
const PROJECTED: Record<string, Projected> = {
  [`${PREFIX}${TableName.CHARACTERS}`]: { table: TableName.CHARACTERS },
  [`${PREFIX}${TableName.INVENTORY}`]: { table: TableName.INVENTORY },
  [`${PREFIX}${TableName.NOTES}`]: { table: TableName.NOTES },
  [`${PREFIX}${TableName.CHARACTER_HISTORY}`]: {
    table: TableName.CHARACTER_HISTORY,
    singleton: true,
  },
  [`${PREFIX}${TableName.EQUIPMENT}`]: {
    table: TableName.EQUIPMENT,
    singleton: true,
  },
};

/** Ключи, за которыми стоят записи, а не состояние. */
export const PROJECTED_KEYS = Object.keys(PROJECTED);

/** Персонажи — первый и самый заметный из них. */
export const CHARACTERS_KEY = `${PREFIX}${TableName.CHARACTERS}`;

export function isProjectedKey(key: string): boolean {
  return Object.hasOwn(PROJECTED, key);
}

type Row = Record<string, unknown> & { id?: unknown };

function isRow(value: unknown): value is Row {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Разбор состояния: объект «ключ → запись». Мусор молча отбрасывается. */
export function parseRows(value: string): Row[] {
  try {
    const data = JSON.parse(value) as unknown;
    if (!isRow(data)) return [];
    return Object.values(data).filter(
      (row): row is Row => isRow(row) && typeof row.id === "string",
    );
  } catch {
    return [];
  }
}

/** Сборка состояния из записей — в том же виде, что у местной копии. */
export function packRows(rows: Row[]): string {
  const out: Record<string, Row> = Object.create(null);
  for (const row of [...rows].sort((a, b) => String(a.id).localeCompare(String(b.id)))) {
    out[String(row.id)] = row;
  }
  return JSON.stringify(out);
}

/**
 * Отпечаток состояния. В документе-отметке лежит не значение, а его отпечаток:
 * значение живёт записями, и держать копию значило бы завести второе место
 * правды. Отпечатка достаточно, чтобы заметить правку, сделанную мимо обмена —
 * например с сайта, который пишет в записи напрямую.
 *
 * Хеш простой (FNV-1a): криптографии тут не нужно, нужна одинаковость на
 * сервере и предсказуемость в тестах.
 */
export function fingerprint(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${hash.toString(16)}:${value.length}`;
}

async function ownedRows(spec: Projected, userId: string): Promise<Row[]> {
  if (spec.singleton) {
    const result = await docClient.send(
      new GetCommand({ TableName: spec.table, Key: { id: userId } }),
    );
    const item = result.Item as Row | undefined;
    // Наружу отдаём под местным ключом: у офлайновой сборки владельца нет.
    return item ? [{ ...item, id: LOCAL_OWNER }] : [];
  }
  const result = await readAllPages(
    new ScanCommand({
      TableName: spec.table,
      FilterExpression: "userId = :userId",
      ExpressionAttributeValues: { ":userId": userId },
    }),
  );
  return (result.Items as Row[]) ?? [];
}

/**
 * Состояние владельца и время последней правки. Время берётся самое позднее
 * из записей: по нему обмен решает, чья сторона свежее.
 */
export async function projectTable(
  key: string,
  userId: string,
): Promise<{ value: string; updatedAt: string }> {
  const spec = PROJECTED[key];
  if (!spec) return { value: "{}", updatedAt: new Date(0).toISOString() };

  const rows = await ownedRows(spec, userId);
  const latest = rows
    .map((row) => String(row.updatedAt ?? ""))
    .filter(Boolean)
    .sort()
    .pop();
  return {
    value: packRows(rows),
    updatedAt: latest ?? new Date(0).toISOString(),
  };
}

/**
 * Разложить пришедшее состояние по записям. Записи, которых в нём нет,
 * удаляются: игрок стёр заметку на одном устройстве — она исчезает и на
 * остальных. Чужое при этом не трогается: удаляем только своё.
 */
export class ProjectionError extends Error {
  constructor(message: string, readonly status: 400 | 409) { super(message); }
}

/** Validate the entire replacement before it can remove or overwrite any rows. */
export async function validateTableUpdate(key: string, userId: string, value: string): Promise<Row[]> {
  let data: unknown;
  try { data = JSON.parse(value); } catch {
    throw new ProjectionError("Некорректный JSON состояния", 400);
  }
  if (!isRow(data) || Object.entries(data).some(([id, row]) =>
    !isRow(row) || typeof row.id !== "string" || !row.id || row.id !== id)) {
    throw new ProjectionError("Некорректные записи состояния", 400);
  }
  const incoming = Object.values(data) as Row[];
  const spec = PROJECTED[key];
  if (!spec) throw new ProjectionError("Неизвестное состояние", 400);
  if (spec.singleton) {
    if (incoming.length > 1) throw new ProjectionError("Ожидается одна запись состояния", 400);
    return incoming;
  }
  for (const row of incoming) {
    const existing = await docClient.send(new GetCommand({
      TableName: spec.table, Key: { id: row.id }, ConsistentRead: true,
    }));
    if (existing.Item && existing.Item.userId !== userId) {
      throw new ProjectionError("Идентификатор записи уже занят", 409);
    }
  }
  return incoming;
}

export async function applyTable(
  key: string,
  userId: string,
  value: string,
  assertLease: () => void = () => {},
): Promise<void> {
  const spec = PROJECTED[key];
  if (!spec) return;

  const incoming = await validateTableUpdate(key, userId, value);

  if (spec.singleton) {
    assertLease();
    const row = incoming[0];
    if (!row) {
      await docClient.send(
        new DeleteCommand({ TableName: spec.table, Key: { id: userId } }),
      );
      return;
    }
    await docClient.send(
      new PutCommand({
        TableName: spec.table,
        Item: { ...row, id: userId, userId },
      }),
    );
    return;
  }

  const keep = new Set(incoming.map((row) => String(row.id)));
  for (const row of incoming) {
    assertLease();
    await docClient.send(
      new PutCommand({
        TableName: spec.table, Item: { ...row, userId },
        ConditionExpression: "attribute_not_exists(id) OR userId = :owner",
        ExpressionAttributeValues: { ":owner": userId },
      }),
    );
  }

  const existing = await ownedRows(spec, userId);
  for (const row of existing) {
    if (!keep.has(String(row.id))) {
      assertLease();
      await docClient.send(
        new DeleteCommand({
          TableName: spec.table, Key: { id: row.id },
          ConditionExpression: "userId = :owner",
          ExpressionAttributeValues: { ":owner": userId },
        }),
      );
    }
  }
}

/* Прежние имена: персонажи поехали первыми, и на них уже есть ссылки. */

export const projectCharacters = (userId: string) =>
  projectTable(CHARACTERS_KEY, userId);

export const applyCharacters = (userId: string, value: string) =>
  applyTable(CHARACTERS_KEY, userId, value);
