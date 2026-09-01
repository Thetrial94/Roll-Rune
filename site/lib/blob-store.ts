/**
 * Хранилище картинок карт: подложек и аватарок фишек.
 *
 * Карты ездят между устройствами, а картинки на них — нет: подложка весит
 * сотни килобайт, аватарка — десятки, и в документ обмена они не пролезают ни
 * при каком разумном пределе. Поэтому картинка кладётся сюда отдельно, а в
 * карте остаётся ссылка вида `blob:<id>` — двадцать байт вместо четырёхсот
 * килобайт.
 *
 * Адресация по содержимому: id — это хеш самой картинки. Одна и та же подложка,
 * добавленная на трёх картах, хранится один раз, а повторная отправка уже
 * известной картинки ничего не пишет.
 *
 * Хранятся картинки в отдельной таблице базы. Объектное хранилище было бы
 * дешевле и не знало бы предела на размер строки, но картинки и так ужимаются
 * при загрузке (подложка до 400 КБ, аватарка до 60 КБ), так что таблица с ними
 * справляется, а настраивать бакет и раздавать ключи не нужно.
 *
 * Переезд в Object Storage, если понадобится, меняет только две функции ниже:
 * снаружи адресация по `blob:<id>` останется прежней, и ни карты, ни обмен,
 * ни устройства об этом не узнают.
 */

import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

import { docClient } from "@/lib/db";
import { TableName } from "@/lib/schema";

/** Больше этого сервер не примет: картинки ужимаются ещё при загрузке. */
export const MAX_BLOB_BYTES = 600 * 1024;

export interface StoredBlob {
  id: string;
  contentType: string;
  /** Содержимое в base64, без префикса data:. */
  data: string;
  size: number;
  createdAt: string;
}

/** Ссылка на картинку в карте: `blob:<id>`. */
export const BLOB_PREFIX = "blob:";

export function isBlobRef(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(BLOB_PREFIX);
}

export function blobRef(id: string): string {
  return `${BLOB_PREFIX}${id}`;
}

export function blobIdFromRef(ref: string): string {
  return ref.startsWith(BLOB_PREFIX) ? ref.slice(BLOB_PREFIX.length) : ref;
}

/**
 * Разбирает `data:image/png;base64,AAAA` на тип и содержимое.
 * Возвращает null, если это не data:URL с base64 — другого мы не храним.
 */
export function parseDataUrl(
  value: string,
): { contentType: string; data: string } | null {
  const match = /^data:([^;,]+);base64,([\s\S]+)$/.exec(value ?? "");
  if (!match) return null;
  const contentType = match[1].trim().toLowerCase();
  if (!contentType.startsWith("image/")) return null;
  return { contentType, data: match[2] };
}

export function toDataUrl(blob: Pick<StoredBlob, "contentType" | "data">): string {
  return `data:${blob.contentType};base64,${blob.data}`;
}

/** Размер содержимого в байтах по длине base64 — без раскодирования. */
export function base64Bytes(data: string): number {
  const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((data.length * 3) / 4) - padding);
}

/**
 * Идентификатор по содержимому: FNV-1a от типа и данных.
 *
 * Криптографической стойкости здесь не нужно — картинки не секрет и лежат под
 * своим владельцем. Нужна дешевизна и одинаковый результат на сервере и на
 * устройстве, а `crypto.subtle` в офлайне доступен не везде.
 */
export function blobId(contentType: string, data: string): string {
  const source = `${contentType}:${data}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${hash.toString(16)}${source.length.toString(16)}`;
}

/* ------------------------------------------------------------------ */
/* Чтение и запись                                                     */
/* ------------------------------------------------------------------ */

export async function putBlob(
  contentType: string,
  data: string,
): Promise<StoredBlob> {
  const id = blobId(contentType, data);
  const blob: StoredBlob = {
    id,
    contentType,
    data,
    size: base64Bytes(data),
    createdAt: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({ TableName: TableName.BLOBS, Item: blob }),
  );
  return blob;
}

export async function getBlob(id: string): Promise<StoredBlob | null> {
  const result = await docClient.send(
    new GetCommand({ TableName: TableName.BLOBS, Key: { id } }),
  );
  const item = result.Item as StoredBlob | undefined;
  return item?.data ? item : null;
}
