/**
 * Картинки карт на стороне устройства.
 *
 * Подложка карты и аватарка фишки хранятся в самой карте как `data:URL`. Для
 * обмена это слишком тяжело, поэтому перед отправкой картинка уезжает на
 * сервер отдельно, а в карте остаётся ссылка `blob:<id>`. При получении чужой
 * карты ссылка разворачивается обратно в картинку.
 *
 * Скачанное складывается в местный склад: id — это хеш содержимого, поэтому
 * одна и та же подложка скачивается один раз на устройство, сколько бы карт
 * на неё ни ссылалось.
 */

import { blobRef, isBlobRef, blobIdFromRef } from "@/lib/blob-store";

const CACHE_PREFIX = "rnr-blob:";
const MAX_CACHE_CHARS = 256 * 1024;

/** Only disposable image-cache entries may be evicted, never map documents. */
export function clearBlobCache(): void {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    // Unavailable storage will be reported by the authoritative write.
  }
}

function cacheRead(id: string): string | null {
  try {
    return localStorage.getItem(CACHE_PREFIX + id);
  } catch {
    return null;
  }
}

function cacheWrite(id: string, dataUrl: string): void {
  try {
    // Large backgrounds already live in the document; caching a second copy
    // can consume the entire WebView localStorage quota.
    if (dataUrl.length > MAX_CACHE_CHARS) return;
    let chars = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX)) chars += localStorage.getItem(key)?.length ?? 0;
    }
    if (chars + dataUrl.length > MAX_CACHE_CHARS) clearBlobCache();
    localStorage.setItem(CACHE_PREFIX + id, dataUrl);
  } catch {
    // Склад переполнен — не беда: картинка просто скачается снова.
  }
}

export interface BlobTransport {
  upload(dataUrl: string): Promise<string | null>;
  download(id: string): Promise<string | null>;
}

/** Keep uploads bounded: maps may contain hundreds of repeated token portraits. */
async function runJobs(jobs: (() => Promise<void>)[]): Promise<void> {
  let next = 0;
  const results = await Promise.allSettled(Array.from({ length: Math.min(4, jobs.length) }, async () => {
    while (next < jobs.length) await jobs[next++]();
  }));
  const failure = results.find((result) => result.status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;
}

async function fetchBlob(url: string, init: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

/** Обмен с сервером. Ошибка — не исключение, а null: карта важнее картинки. */
export function httpTransport(
  baseUrl: string,
  headers: Record<string, string>,
): BlobTransport {
  return {
    async upload(dataUrl) {
      try {
        const data = await fetchBlob(`${baseUrl}/api/blobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify({ dataUrl }),
        }) as { ref?: string; id?: string } | null;
        if (!data) return null;
        return data.ref ?? (data.id ? blobRef(data.id) : null);
      } catch {
        return null;
      }
    },
    async download(id) {
      try {
        const data = await fetchBlob(`${baseUrl}/api/blobs/${encodeURIComponent(id)}`, {
          headers,
        }) as { dataUrl?: string } | null;
        if (!data) return null;
        return data.dataUrl ?? null;
      } catch {
        return null;
      }
    },
  };
}

type MapShape = {
  maps?: {
    background?: { url?: string | null } | null;
    tokens?: { avatar?: string | null }[];
  }[];
};

/** Все картинки карты: подложки и аватарки. */
function eachImage(
  data: MapShape,
  visit: (url: string, set: (next: string | null) => void) => void,
): void {
  for (const map of data.maps ?? []) {
    const background = map.background;
    if (background?.url) {
      visit(background.url, (next) => {
        if (background) background.url = next;
      });
    }
    for (const token of map.tokens ?? []) {
      if (token.avatar) {
        visit(token.avatar, (next) => {
          token.avatar = next;
        });
      }
    }
  }
}

/**
 * Перед отправкой: картинки уезжают на сервер, в карте остаются ссылки.
 * Если картинку отправить не удалось, весь документ остаётся неотправленным:
 * следующий обмен повторит попытку без удаления изображения на других устройствах.
 */
export async function packImages(
  value: string,
  transport: BlobTransport,
): Promise<string> {
  let data: MapShape;
  try {
    data = JSON.parse(value) as MapShape;
  } catch {
    return value;
  }
  if (!Array.isArray(data.maps)) return value;

  const jobs: (() => Promise<void>)[] = [];
  const uploads = new Map<string, Promise<string | null>>();
  eachImage(data, (url, set) => {
    if (!url.startsWith("data:")) return;
    jobs.push(async () => {
      let upload = uploads.get(url);
      if (!upload) {
        upload = transport.upload(url);
        uploads.set(url, upload);
      }
      const ref = await upload;
      if (!ref) throw new Error("Не удалось отправить изображение карты; обмен повторится");
      set(ref);
      cacheWrite(blobIdFromRef(ref), url);
    });
  });
  await runJobs(jobs);
  return JSON.stringify(data);
}

/**
 * После получения: ссылки разворачиваются обратно в картинки. Не скачавшаяся
 * картинка остаётся ссылкой — карта от этого не ломается, а следующий обмен
 * попробует снова.
 */
export async function unpackImages(
  value: string,
  transport: BlobTransport,
): Promise<string> {
  let data: MapShape;
  try {
    data = JSON.parse(value) as MapShape;
  } catch {
    return value;
  }
  if (!Array.isArray(data.maps)) return value;

  const jobs: (() => Promise<void>)[] = [];
  const downloads = new Map<string, Promise<string | null>>();
  eachImage(data, (url, set) => {
    if (!isBlobRef(url)) return;
    const id = blobIdFromRef(url);
    const cached = cacheRead(id);
    if (cached) {
      set(cached);
      return;
    }
    jobs.push(async () => {
      let download = downloads.get(id);
      if (!download) {
        download = transport.download(id);
        downloads.set(id, download);
      }
      const dataUrl = await download;
      if (dataUrl) {
        cacheWrite(id, dataUrl);
        set(dataUrl);
      }
    });
  });
  await runJobs(jobs);
  return JSON.stringify(data);
}
