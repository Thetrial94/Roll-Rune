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
 * Хранилищ два, и снаружи разницы не видно. Если задан бакет (переменная
 * `S3_BUCKET`), картинки лежат в объектном хранилище — там нет предела на
 * размер строки и это дешевле. Если бакета нет, они лежат в таблице базы, как
 * было раньше; так же работают офлайновые сборки, где никакого облака нет.
 *
 * Чтение всегда идёт сначала в бакет, потом в таблицу. Это и есть переезд:
 * картинки, загруженные до настройки бакета, остались в таблице и должны
 * открываться, а переносить их вручную не нужно.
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
/* Куда класть: бакет или таблица                                      */
/* ------------------------------------------------------------------ */

export interface BlobStoreConfig {
  bucket: string;
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/**
 * Настройки объектного хранилища из переменных окружения.
 *
 * Ключ отдельный заводить не нужно: статический ключ сервисного аккаунта один
 * и тот же для базы и для хранилища, поэтому по умолчанию берутся `YDB_*`.
 * Переменные `S3_ACCESS_KEY_ID` и `S3_SECRET_ACCESS_KEY` оставлены на случай,
 * когда бакет живёт под отдельным аккаунтом.
 */
export function readBlobStoreConfig(): BlobStoreConfig | null {
  if (typeof window !== "undefined") return null;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId =
    process.env.S3_ACCESS_KEY_ID || process.env.YDB_ACCESS_KEY_ID;
  const secretAccessKey =
    process.env.S3_SECRET_ACCESS_KEY || process.env.YDB_SECRET_ACCESS_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    bucket,
    endpoint: process.env.S3_ENDPOINT || "https://storage.yandexcloud.net",
    region: process.env.S3_REGION || "ru-central1",
    accessKeyId,
    secretAccessKey,
  };
}

/** Что показывать в /api/health: где сейчас лежат картинки. */
export function blobBackend(): "s3" | "ydb" | "memory" | "localStorage" {
  if (typeof window !== "undefined") return "localStorage";
  if (readBlobStoreConfig()) return "s3";
  return process.env.YDB_ENDPOINT ? "ydb" : "memory";
}

/* ------------------------------------------------------------------ */
/* Чтение и запись                                                     */
/* ------------------------------------------------------------------ */

async function tablePut(blob: StoredBlob): Promise<void> {
  await docClient.send(
    new PutCommand({ TableName: TableName.BLOBS, Item: blob }),
  );
}

async function tableGet(id: string): Promise<StoredBlob | null> {
  const result = await docClient.send(
    new GetCommand({ TableName: TableName.BLOBS, Key: { id } }),
  );
  const item = result.Item as StoredBlob | undefined;
  return item?.data ? item : null;
}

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

  const config = readBlobStoreConfig();
  if (config) {
    try {
      const { putRemoteBlob } = await import("@/lib/blob-remote");
      await putRemoteBlob(config, blob);
      return blob;
    } catch (error) {
      // Хранилище недоступно или права не выданы. Ронять из-за этого карту не
      // стоит: кладём в таблицу, откуда чтение её всё равно достанет.
      console.warn("Object Storage недоступно, картинка легла в таблицу", error);
    }
  }

  await tablePut(blob);
  return blob;
}

export async function getBlob(id: string): Promise<StoredBlob | null> {
  const config = readBlobStoreConfig();
  if (config) {
    try {
      const { getRemoteBlob } = await import("@/lib/blob-remote");
      const remote = await getRemoteBlob(config, id);
      if (remote) return remote;
    } catch (error) {
      console.warn("Не удалось прочитать картинку из хранилища", error);
    }
  }

  return tableGet(id);
}
