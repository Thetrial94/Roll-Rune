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

import type { BlobStoreConfig, StoredBlob } from "@/lib/blob-store";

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

export function objectKey(id: string): string {
  return `blobs/${id}`;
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
  const Key = objectKey(blob.id);

  try {
    await s3.send(new HeadObjectCommand({ Bucket: config.bucket, Key }));
    return;
  } catch {
    // Нет объекта — значит кладём. Другие отказы всплывут на записи ниже.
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
      new GetObjectCommand({ Bucket: config.bucket, Key: objectKey(id) }),
    );
    const body = result.Body;
    if (!body) return null;
    const bytes = await body.transformToByteArray();
    const data = Buffer.from(bytes).toString("base64");
    if (!data) return null;
    return {
      id,
      contentType: result.ContentType || "image/png",
      data,
      size: result.ContentLength ?? bytes.length,
      createdAt: (result.LastModified ?? new Date()).toISOString(),
    };
  } catch {
    // Картинки нет в бакете — вернём null, а вызывающий заглянет в таблицу:
    // до переезда всё лежало там, и старые карты должны открываться.
    return null;
  }
}
