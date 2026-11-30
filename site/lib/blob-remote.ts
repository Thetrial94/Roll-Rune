/**
 * Объектное хранилище для картинок карт: Yandex Object Storage по протоколу S3.
 *
 * Модуль подключается только на сервере и только когда задан бакет — офлайновые
 * сборки его не грузят вовсе, поэтому клиент S3 в браузерный пакет не попадает.
 * Точно так же устроен доступ к базе в `lib/db-remote.ts`.
 *
 * Ключ объекта — `blobs/<id>`, а `id` считается по содержимому. Значит, одна и
 * та же подложка, добавленная на трёх картах, лежит в бакете один раз, и
 * повторная отправка уже известной картинки ничего не перезаписывает.
 *
 * В бакете лежат настоящие картинки, а не base64: их видно в консоли облака
 * глазами. Перевод в base64 и обратно происходит здесь, на границе.
 */

import {
  S3Client,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";

import { MAX_BLOB_BYTES, blobDigest, type BlobStoreConfig, type StoredBlob } from "@/lib/blob-store";

let client: S3Client | null = null;

/** Клиент создаётся один раз на процесс: соединения переиспользуются. */
function getClient(config: BlobStoreConfig): S3Client {
  if (client) return client;
  client = new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    // Yandex Object Storage адресует бакет путём, а не поддоменом.
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return client;
}

export function objectKey(id: string, prefix = "blobs/"): string {
  return `${prefix}${id}`;
}

function missingObject(error: unknown): boolean {
  const failure = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return failure?.$metadata?.httpStatusCode === 404 || failure?.name === "NoSuchKey" || failure?.name === "NotFound";
}

/** Только для проверок: следующий вызов создаст клиента заново. */
export function resetBlobClient(): void {
  client = null;
}

/**
 * Кладёт картинку в бакет. Если объект с таким ключом уже есть, содержимое не
 * перезаписывается: id считается по содержимому, значит там ровно то же самое.
 */
export async function putRemoteBlob(
  config: BlobStoreConfig,
  blob: StoredBlob,
): Promise<void> {
  const s3 = getClient(config);
  const Key = objectKey(blob.id, config.keyPrefix);

  try {
    await s3.send(new HeadObjectCommand({ Bucket: config.bucket, Key }));
    return;
  } catch (error) {
    // Permission/network errors do not establish that the object is missing.
    if (!missingObject(error)) throw error;
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key,
      Body: Buffer.from(blob.data, "base64"),
      ContentType: blob.contentType,
    }),
  );
}

export async function getRemoteBlob(
  config: BlobStoreConfig,
  id: string,
): Promise<StoredBlob | null> {
  const s3 = getClient(config);
  try {
    const result = await s3.send(
      new GetObjectCommand({ Bucket: config.bucket, Key: objectKey(id, config.keyPrefix) }),
    );
    const body = result.Body;
    if (!body) return null;
    const reader = body.transformToWebStream().getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      if ((result.ContentLength ?? 0) > MAX_BLOB_BYTES) {
        await reader.cancel();
        throw new Error("Картинка превышает допустимый размер");
      }
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > MAX_BLOB_BYTES) {
          await reader.cancel();
          throw new Error("Картинка превышает допустимый размер");
        }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const bytes = Buffer.concat(chunks);
    if (result.ContentLength !== undefined && result.ContentLength !== bytes.length) throw new Error("Картинка получена не полностью");
    const data = Buffer.from(bytes).toString("base64");
    if (!data) return null;
    const contentType = result.ContentType || "image/png";
    if (/^[a-f0-9]{64}$/.test(id) && await blobDigest(contentType, data) !== id) {
      throw new Error("Повреждено содержимое картинки");
    }
    return {
      id,
      contentType,
      data,
      size: result.ContentLength ?? bytes.length,
      createdAt: (result.LastModified ?? new Date()).toISOString(),
    };
  } catch (error) {
    // Картинки нет в бакете — вернём null, а вызывающий заглянет в таблицу:
    // до переезда всё лежало там, и старые карты должны открываться.
    if (missingObject(error)) return null;
    throw error;
  }
}
