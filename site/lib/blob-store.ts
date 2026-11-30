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
  try { return { contentType, data: normalizeImageBase64(match[2]) }; }
  catch { return null; }
}

/** Hash and persist the same canonical bytes that S3 returns on download. */
export function normalizeImageBase64(value: string): string {
  const compact = value.replace(/\s+/g, "");
  if (!compact || compact.length > Math.ceil(MAX_BLOB_BYTES / 3) * 4 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(compact) || compact.length % 4 === 1) {
    throw new Error("Некорректное содержимое картинки");
  }
  try { return btoa(atob(compact)); }
  catch { throw new Error("Некорректное содержимое картинки"); }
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
 * Прежний идентификатор: FNV-1a от типа и данных. Сохраняется для старых
 * офлайн-клиентов; новые серверные загрузки используют SHA-256.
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
  keyPrefix?: string;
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
  const keyPrefix = process.env.S3_KEY_PREFIX;
  if (keyPrefix && (!/^[a-zA-Z0-9_/-]{1,120}\/$/.test(keyPrefix) || keyPrefix.startsWith("/"))) {
    throw new Error("Invalid S3_KEY_PREFIX");
  }
  return {
    bucket,
    endpoint: process.env.S3_ENDPOINT || "https://storage.yandexcloud.net",
    region: process.env.S3_REGION || "ru-central1",
    accessKeyId,
    secretAccessKey,
    ...(keyPrefix ? { keyPrefix } : {}),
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

// Base64 увеличивает картинку на треть: 600 KiB не помещаются в DynamoDB item.
// Части неизменяемы и становятся видимыми только после записи манифеста.
const TABLE_CHUNK_CHARS = 180 * 1024;
interface ChunkedBlob extends Omit<StoredBlob, "data"> {
  format: "chunks-v1";
  parts: string[];
  digest: string;
}

export async function blobDigest(contentType: string, data: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${contentType}:${data}`));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function tablePut(blob: StoredBlob): Promise<void> {
  if (typeof window === "undefined" && blob.data.length > TABLE_CHUNK_CHARS) {
    const digest = await blobDigest(blob.contentType, blob.data);
    const parts: string[] = [];
    for (let start = 0; start < blob.data.length; start += TABLE_CHUNK_CHARS) {
      const id = `blob-part:${digest}:${parts.length}`;
      await docClient.send(new PutCommand({
        TableName: TableName.BLOBS,
        Item: { id, data: blob.data.slice(start, start + TABLE_CHUNK_CHARS), format: "part-v1" },
      }));
      parts.push(id);
    }
    const metadata = { id: blob.id, contentType: blob.contentType, size: blob.size, createdAt: blob.createdAt };
    await docClient.send(new PutCommand({
      TableName: TableName.BLOBS,
      Item: { ...metadata, format: "chunks-v1", digest, parts } satisfies ChunkedBlob,
    }));
    return;
  }
  await docClient.send(
    new PutCommand({ TableName: TableName.BLOBS, Item: blob }),
  );
}

async function tableGet(id: string): Promise<StoredBlob | null> {
  const result = await docClient.send(
    new GetCommand({ TableName: TableName.BLOBS, Key: { id }, ConsistentRead: true }),
  );
  const item = result.Item as (StoredBlob & Partial<ChunkedBlob>) | undefined;
  if (item?.format === "chunks-v1") {
    if (!Array.isArray(item.parts) || item.parts.length === 0 || item.parts.length > 5 ||
      typeof item.digest !== "string" || !/^[a-f0-9]{64}$/.test(item.digest) ||
      item.parts.some((part, index) => part !== `blob-part:${item.digest}:${index}`)) {
      throw new Error("Повреждён манифест картинки");
    }
    const parts = await Promise.all(item.parts.map(async part => {
      const chunk = await docClient.send(new GetCommand({
        TableName: TableName.BLOBS, Key: { id: part }, ConsistentRead: true,
      }));
      if (chunk.Item?.format !== "part-v1" || typeof chunk.Item.data !== "string" ||
        chunk.Item.data.length > TABLE_CHUNK_CHARS) throw new Error("Не удалось прочитать часть картинки");
      return chunk.Item.data;
    }));
    const data = parts.join("");
    if (base64Bytes(data) !== item.size || item.size > MAX_BLOB_BYTES ||
      await blobDigest(item.contentType, data) !== item.digest) throw new Error("Повреждено содержимое картинки");
    return { id: item.id, contentType: item.contentType, data, size: item.size, createdAt: item.createdAt };
  }
  // Part IDs are implementation details, never independently readable images.
  if (result.Item?.format === "part-v1") return null;
  return item?.data ? item : null;
}

export async function putBlob(
  contentType: string,
  data: string,
): Promise<StoredBlob> {
  data = normalizeImageBase64(data);
  if (base64Bytes(data) > MAX_BLOB_BYTES) throw new Error("Картинка слишком большая");
  const id = typeof window === "undefined" ? await blobDigest(contentType, data) : blobId(contentType, data);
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
    } catch {
      // Хранилище недоступно или права не выданы. Ронять из-за этого карту не
      // стоит: кладём в таблицу, откуда чтение её всё равно достанет.
      console.warn("Object Storage недоступно, сохраняем картинку в таблице");
    }
  }

  await tablePut(blob);
  return blob;
}

export async function getBlob(id: string): Promise<StoredBlob | null> {
  const config = readBlobStoreConfig();
  let remoteFailure: unknown;
  if (config) {
    try {
      const { getRemoteBlob } = await import("@/lib/blob-remote");
      const remote = await getRemoteBlob(config, id);
      if (remote) return remote;
    } catch (error) {
      remoteFailure = error;
    }
  }

  const local = await tableGet(id);
  if (!local && remoteFailure) throw new Error("Хранилище картинок временно недоступно");
  return local;
}
