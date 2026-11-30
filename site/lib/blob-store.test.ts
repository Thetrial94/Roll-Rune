import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

import {
  blobBackend,
  blobDigest,
  getBlob,
  putBlob,
  readBlobStoreConfig,
} from "./blob-store";
import { objectKey } from "./blob-remote";

const KEYS = [
  "S3_BUCKET",
  "S3_ENDPOINT",
  "S3_REGION",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "YDB_ENDPOINT",
  "YDB_ACCESS_KEY_ID",
  "YDB_SECRET_ACCESS_KEY",
] as const;

const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  KEYS.forEach((k) => {
    saved[k] = process.env[k];
    delete process.env[k];
  });
});

afterEach(() => {
  KEYS.forEach((k) => {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  });
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("выбор хранилища картинок", () => {
  it("без бакета настроек нет", () => {
    expect(readBlobStoreConfig()).toBeNull();
  });

  it("без ключей одного бакета мало", () => {
    process.env.S3_BUCKET = "roll-and-rune-blobs";
    expect(readBlobStoreConfig()).toBeNull();
  });

  it("берёт ключ от базы: он же работает и с хранилищем", () => {
    process.env.S3_BUCKET = "roll-and-rune-blobs";
    process.env.YDB_ACCESS_KEY_ID = "id";
    process.env.YDB_SECRET_ACCESS_KEY = "secret";
    expect(readBlobStoreConfig()).toEqual({
      bucket: "roll-and-rune-blobs",
      endpoint: "https://storage.yandexcloud.net",
      region: "ru-central1",
      accessKeyId: "id",
      secretAccessKey: "secret",
    });
  });

  it("отдельный ключ бакета важнее ключа базы", () => {
    process.env.S3_BUCKET = "b";
    process.env.YDB_ACCESS_KEY_ID = "ydb";
    process.env.YDB_SECRET_ACCESS_KEY = "ydb-secret";
    process.env.S3_ACCESS_KEY_ID = "s3";
    process.env.S3_SECRET_ACCESS_KEY = "s3-secret";
    const config = readBlobStoreConfig();
    expect(config?.accessKeyId).toBe("s3");
    expect(config?.secretAccessKey).toBe("s3-secret");
  });

  it("health показывает, где лежат картинки", () => {
    expect(blobBackend()).toBe("memory");
    process.env.YDB_ENDPOINT = "https://docapi";
    expect(blobBackend()).toBe("ydb");
    process.env.S3_BUCKET = "b";
    process.env.YDB_ACCESS_KEY_ID = "id";
    process.env.YDB_SECRET_ACCESS_KEY = "secret";
    expect(blobBackend()).toBe("s3");
  });

  it("ключ объекта складывается из имени и хеша содержимого", () => {
    expect(objectKey("abc123")).toBe("blobs/abc123");
  });
});

describe("запись и чтение без бакета", () => {
  it("картинка ложится в таблицу и читается оттуда", async () => {
    const stored = await putBlob("image/png", "QUJD");
    expect(stored.id).toBe(await blobDigest("image/png", "QUJD"));
    expect(stored.size).toBe(3);

    const back = await getBlob(stored.id);
    expect(back?.data).toBe("QUJD");
  });

  it("неизвестной картинки нет", async () => {
    expect(await getBlob("нет-такой")).toBeNull();
  });
});

describe("запись и чтение с бакетом", () => {
  beforeEach(() => {
    process.env.S3_BUCKET = "roll-and-rune-blobs";
    process.env.YDB_ACCESS_KEY_ID = "id";
    process.env.YDB_SECRET_ACCESS_KEY = "secret";
  });

  it("картинка уходит в хранилище и оттуда же читается", async () => {
    const bucket = new Map<string, { contentType: string; data: string }>();
    vi.doMock("./blob-remote", () => ({
      objectKey: (id: string) => `blobs/${id}`,
      resetBlobClient: () => {},
      putRemoteBlob: async (
        _c: unknown,
        blob: { id: string; contentType: string; data: string },
      ) => {
        bucket.set(blob.id, { contentType: blob.contentType, data: blob.data });
      },
      getRemoteBlob: async (_c: unknown, id: string) => {
        const item = bucket.get(id);
        return item
          ? { id, ...item, size: 3, createdAt: "2026-09-02T00:00:00.000Z" }
          : null;
      },
    }));

    const store = await import("./blob-store");
    const stored = await store.putBlob("image/png", "REVG");
    expect(bucket.has(stored.id)).toBe(true);

    const back = await store.getBlob(stored.id);
    expect(back?.data).toBe("REVG");
  });

  it("старые картинки читаются из таблицы: бакет о них не знает", async () => {
    vi.doMock("./blob-remote", () => ({
      objectKey: (id: string) => `blobs/${id}`,
      resetBlobClient: () => {},
      putRemoteBlob: async () => {},
      getRemoteBlob: async () => null,
    }));

    // Кладём мимо хранилища — так выглядят картинки, загруженные до переезда.
    const { putBlob: put } = await import("./blob-store");
    delete process.env.S3_BUCKET;
    const old = await put("image/png", "R0hJ");
    process.env.S3_BUCKET = "roll-and-rune-blobs";

    const { getBlob: get } = await import("./blob-store");
    expect((await get(old.id))?.data).toBe("R0hJ");
  });

  it("если хранилище отказало, картинка не теряется", async () => {
    vi.doMock("./blob-remote", () => ({
      objectKey: (id: string) => `blobs/${id}`,
      resetBlobClient: () => {},
      putRemoteBlob: async () => {
        throw new Error("AccessDenied");
      },
      getRemoteBlob: async () => null,
    }));
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const store = await import("./blob-store");
    const stored = await store.putBlob("image/png", "S0xN");
    expect((await store.getBlob(stored.id))?.data).toBe("S0xN");
  });
});
