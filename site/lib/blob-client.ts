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

function cacheRead(id: string): string | null {
  try {
    return localStorage.getItem(CACHE_PREFIX + id);
  } catch {
    return null;
  }
}

function cacheWrite(id: string, dataUrl: string): void {
  try {
    localStorage.setItem(CACHE_PREFIX + id, dataUrl);
  } catch {
    // Склад переполнен — не беда: картинка просто скачается снова.
  }
}

export interface BlobTransport {
  upload(dataUrl: string): Promise<string | null>;
  download(id: string): Promise<string | null>;
}

/** Обмен с сервером. Ошибка — не исключение, а null: карта важнее картинки. */
export function httpTransport(
  baseUrl: string,
  headers: Record<string, string>,
): BlobTransport {
  return {
    async upload(dataUrl) {
      try {
        const res = await fetch(`${baseUrl}/api/blobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify({ dataUrl }),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { ref?: string; id?: string };
        return data.ref ?? (data.id ? blobRef(data.id) : null);
      } catch {
        return null;
      }
    },
    async download(id) {
      try {
        const res = await fetch(`${baseUrl}/api/blobs/${encodeURIComponent(id)}`, {
          headers,
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { dataUrl?: string };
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
 * Картинка, которую отправить не вышло, снимается из отправляемой копии — как
 * и раньше: лучше карта без подложки, чем непролезающий документ.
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

  const jobs: Promise<void>[] = [];
  eachImage(data, (url, set) => {
    if (!url.startsWith("data:")) return;
    jobs.push(
      transport.upload(url).then((ref) => {
        set(ref);
        if (ref) cacheWrite(blobIdFromRef(ref), url);
      }),
    );
  });
  await Promise.all(jobs);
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

  const jobs: Promise<void>[] = [];
  eachImage(data, (url, set) => {
    if (!isBlobRef(url)) return;
    const id = blobIdFromRef(url);
    const cached = cacheRead(id);
    if (cached) {
      set(cached);
      return;
    }
    jobs.push(
      transport.download(id).then((dataUrl) => {
        if (dataUrl) {
          cacheWrite(id, dataUrl);
          set(dataUrl);
        }
      }),
    );
  });
  await Promise.all(jobs);
  return JSON.stringify(data);
}
