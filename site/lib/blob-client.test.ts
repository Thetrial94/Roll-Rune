import { describe, it, expect } from "vitest";

import { packImages, unpackImages, type BlobTransport } from "./blob-client";
import { blobId, blobRef, parseDataUrl, base64Bytes } from "./blob-store";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ==";

/** Хранилище в памяти: то же поведение, что у сервера, без сети. */
function fakeTransport(): BlobTransport & { stored: Map<string, string>; uploads: number } {
  const stored = new Map<string, string>();
  const t = {
    stored,
    uploads: 0,
    async upload(dataUrl: string) {
      const parsed = parseDataUrl(dataUrl);
      if (!parsed) return null;
      t.uploads++;
      const id = blobId(parsed.contentType, parsed.data);
      stored.set(id, dataUrl);
      return blobRef(id);
    },
    async download(id: string) {
      return stored.get(id) ?? null;
    },
  };
  return t;
}

const mapsWith = (background: string | null, avatar: string | null) =>
  JSON.stringify({
    maps: [
      {
        id: "m1",
        background: background ? { url: background } : null,
        tokens: [{ id: "t1", avatar }],
      },
    ],
  });

describe("картинки карт ездят отдельно от карты", () => {
  it("картинки заменяются ссылками, карта остаётся целой", async () => {
    const transport = fakeTransport();
    const packed = await packImages(mapsWith(PNG, JPEG), transport);
    const data = JSON.parse(packed);
    expect(data.maps[0].background.url).toMatch(/^blob:/);
    expect(data.maps[0].tokens[0].avatar).toMatch(/^blob:/);
    expect(data.maps[0].id).toBe("m1");
  });

  it("ссылка весит несравнимо меньше картинки", async () => {
    const transport = fakeTransport();
    const before = mapsWith(PNG, JPEG);
    const after = await packImages(before, transport);
    expect(after.length).toBeLessThan(before.length);
  });

  it("одна и та же картинка отправляется один раз", async () => {
    // Адресация по содержимому: подложка на трёх картах — это одна запись.
    const transport = fakeTransport();
    const three = JSON.stringify({
      maps: [
        { id: "a", background: { url: PNG }, tokens: [] },
        { id: "b", background: { url: PNG }, tokens: [] },
        { id: "c", background: { url: PNG }, tokens: [] },
      ],
    });
    await packImages(three, transport);
    expect(transport.stored.size).toBe(1);
    expect(transport.uploads).toBe(1);
  });

  it("после обмена картинки возвращаются на место", async () => {
    const transport = fakeTransport();
    const packed = await packImages(mapsWith(PNG, JPEG), transport);
    const unpacked = await unpackImages(packed, transport);
    const data = JSON.parse(unpacked);
    expect(data.maps[0].background.url).toBe(PNG);
    expect(data.maps[0].tokens[0].avatar).toBe(JPEG);
  });

  it("не скачавшаяся картинка не ломает карту", async () => {
    const silent: BlobTransport = {
      async upload() {
        return null;
      },
      async download() {
        return null;
      },
    };
    const withRef = JSON.stringify({
      maps: [{ id: "m1", background: { url: "blob:deadbeef" }, tokens: [] }],
    });
    const unpacked = await unpackImages(withRef, silent);
    const data = JSON.parse(unpacked);
    // Ссылка осталась ссылкой; карта цела, следующий обмен попробует снова.
    expect(data.maps[0].background.url).toBe("blob:deadbeef");
    expect(data.maps[0].id).toBe("m1");
  });

  it("сорвавшаяся отправка не публикует карту без картинки", async () => {
    const silent: BlobTransport = {
      async upload() {
        return null;
      },
      async download() {
        return null;
      },
    };
    await expect(packImages(mapsWith(PNG, null), silent)).rejects.toThrow("изображение карты");
  });

  it("состояние без карт не трогается", async () => {
    const transport = fakeTransport();
    const other = JSON.stringify({ campaigns: [{ id: "c1" }] });
    expect(await packImages(other, transport)).toBe(other);
    expect(await unpackImages(other, transport)).toBe(other);
  });

  it("отправляет не больше четырёх изображений одновременно", async () => {
    let inFlight = 0;
    let peak = 0;
    let uploaded = 0;
    const transport: BlobTransport = {
      async upload() {
        inFlight++;
        peak = Math.max(peak, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 1));
        inFlight--;
        return `blob:${++uploaded}`;
      },
      async download() { return null; },
    };
    const value = JSON.stringify({ maps: Array.from({ length: 12 }, (_, id) => ({
      id, background: { url: `data:image/png;base64,${id}` },
    })) });
    await packImages(value, transport);
    expect(uploaded).toBe(12);
    expect(peak).toBeLessThanOrEqual(4);
  });

  it("испорченный JSON возвращается как есть", async () => {
    const transport = fakeTransport();
    expect(await packImages("не json", transport)).toBe("не json");
  });
});

describe("адресация по содержимому", () => {
  it("одинаковое содержимое даёт одинаковый ключ", () => {
    const a = parseDataUrl(PNG)!;
    expect(blobId(a.contentType, a.data)).toBe(blobId(a.contentType, a.data));
  });

  it("разное содержимое даёт разные ключи", () => {
    const a = parseDataUrl(PNG)!;
    const b = parseDataUrl(JPEG)!;
    expect(blobId(a.contentType, a.data)).not.toBe(blobId(b.contentType, b.data));
  });

  it("не картинку не принимаем", () => {
    expect(parseDataUrl("data:text/html;base64,PGI+")).toBeNull();
    expect(parseDataUrl("https://example.com/a.png")).toBeNull();
    expect(parseDataUrl("")).toBeNull();
  });

  it("размер считается по base64, без раскодирования", () => {
    const a = parseDataUrl(PNG)!;
    expect(base64Bytes(a.data)).toBeGreaterThan(60);
    expect(base64Bytes(a.data)).toBeLessThan(a.data.length);
  });
});
