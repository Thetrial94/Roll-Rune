/**
 * Персонажи как состояние обмена.
 *
 * Единый аккаунт упирался в то, что у сайта и у офлайновых сборок разные
 * хранилища: сайт читает записи в базе, а настольная программа и телефон —
 * свою местную копию. Синхронизация умела возить только целые состояния
 * (кампании, карты, бои), и персонажи в неё не попадали: они лежат записями,
 * а не одним куском.
 *
 * Здесь эта пропасть и закрывается. Для обмена персонажи выглядят как одно
 * состояние — тот же вид, в котором их держит местная копия: объект «ключ
 * записи → запись». Но это не отдельное хранилище, а проекция: на чтение
 * записи собираются в объект, на запись — раскладываются обратно. Значит
 * второго места правды не заводится, и сайт, который пишет в записи напрямую,
 * остаётся первым среди равных: его правка видна обмену сразу.
 *
 * Владелец записи при этом всегда переставляется на того, кто пришёл: у
 * офлайновой сборки свой местный игрок, и его идентификатор на сервере не
 * значит ничего.
 */

import { ScanCommand, PutCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/db";
import { TableName } from "@/lib/schema";
import type { Pf2eCharacter } from "@/lib/models";

/** Ключ состояния, за которым стоят записи персонажей. */
export const CHARACTERS_KEY = "pfc-db:characters";

type Row = Record<string, unknown> & { id?: unknown; updatedAt?: unknown };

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
  const out: Record<string, Row> = {};
  for (const row of rows) out[String(row.id)] = row;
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

async function ownedCharacters(userId: string): Promise<Pf2eCharacter[]> {
  const result = await docClient.send(
    new ScanCommand({
      TableName: TableName.CHARACTERS,
      FilterExpression: "userId = :userId",
      ExpressionAttributeValues: { ":userId": userId },
    }),
  );
  return (result.Items as Pf2eCharacter[]) ?? [];
}

/**
 * Состояние персонажей владельца и время последней правки. Время берётся
 * самое позднее из записей: по нему обмен решает, чья сторона свежее.
 */
export async function projectCharacters(
  userId: string,
): Promise<{ value: string; updatedAt: string }> {
  const rows = await ownedCharacters(userId);
  const latest = rows
    .map((row) => String(row.updatedAt ?? ""))
    .filter(Boolean)
    .sort()
    .pop();
  return {
    value: packRows(rows as unknown as Row[]),
    updatedAt: latest ?? new Date(0).toISOString(),
  };
}

/**
 * Разложить пришедшее состояние по записям. Записи, которых в нём нет,
 * удаляются: игрок стёр персонажа на одном устройстве — он исчезает и на
 * остальных. Чужие записи при этом не трогаются: удаляем только своё.
 */
export async function applyCharacters(
  userId: string,
  value: string,
): Promise<void> {
  const incoming = parseRows(value);
  const keep = new Set(incoming.map((row) => String(row.id)));

  for (const row of incoming) {
    await docClient.send(
      new PutCommand({
        TableName: TableName.CHARACTERS,
        Item: { ...row, userId },
      }),
    );
  }

  const existing = await ownedCharacters(userId);
  for (const row of existing) {
    if (!keep.has(String(row.id))) {
      await docClient.send(
        new DeleteCommand({
          TableName: TableName.CHARACTERS,
          Key: { id: row.id },
        }),
      );
    }
  }
}
