/**
 * Заглушка объектного хранилища для офлайновых сборок.
 *
 * В настольной программе и в приложении на телефоне облака нет вовсе: картинки
 * лежат рядом с остальными данными в браузерном хранилище. Подставляется вместо
 * `lib/blob-remote.ts` на этапе сборки (см. next.config.ts), чтобы клиент S3 —
 * а это больше двухсот килобайт — не уезжал в APK, где его некому вызвать.
 */

import type { BlobStoreConfig, StoredBlob } from "@/lib/blob-store";

export function objectKey(id: string): string {
  return `blobs/${id}`;
}

export function resetBlobClient(): void {}

export async function putRemoteBlob(
  _config: BlobStoreConfig,
  _blob: StoredBlob,
): Promise<void> {
  throw new Error("Объектное хранилище недоступно в офлайновой сборке");
}

export async function getRemoteBlob(
  _config: BlobStoreConfig,
  _id: string,
): Promise<StoredBlob | null> {
  return null;
}
