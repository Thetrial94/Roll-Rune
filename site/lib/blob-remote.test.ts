import http from "node:http";
import type { AddressInfo } from "node:net";

import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";

import {
  getRemoteBlob,
  objectKey,
  putRemoteBlob,
  resetBlobClient,
} from "./blob-remote";
import { blobDigest, MAX_BLOB_BYTES, type BlobStoreConfig, type StoredBlob } from "./blob-store";

/**
 * Крошечный сервер вместо Object Storage: принимает PUT, отдаёт GET и HEAD.
 *
 * Настоящий бакет здесь недоступен, но проверить нужно именно то, что ломается
 * молча: адресация путём (иначе клиент пойдёт на поддомен вида
 * `bucket.storage.…` и промахнётся), тип содержимого и то, что картинка
 * возвращается байт в байт, а не в чужой кодировке.
 */
const objects = new Map<string, { body: Buffer; type: string }>();
let requests: string[] = [];
let server: http.Server;
let config: BlobStoreConfig;
let denied = false;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const key = new URL(req.url ?? "/", "http://x").pathname;
    requests.push(`${req.method} ${key}`);
    if (denied) {
      res.writeHead(403).end("<Error><Code>AccessDenied</Code></Error>");
      return;
    }

    if (req.method === "PUT") {
      const chunks: Buffer[] = [];
      req.on("data", (c: Buffer) => chunks.push(c));
      req.on("end", () => {
        objects.set(key, {
          body: Buffer.concat(chunks),
          type: String(req.headers["content-type"] ?? ""),
        });
        res.writeHead(200, { ETag: '"x"' }).end();
      });
      return;
    }

    const item = objects.get(key);
    if (!item) {
      res.writeHead(404).end("<Error><Code>NoSuchKey</Code></Error>");
      return;
    }
    res.writeHead(200, {
      "Content-Type": item.type,
      "Content-Length": String(item.body.length),
    });
    res.end(req.method === "HEAD" ? undefined : item.body);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  config = {
    bucket: "roll-and-rune-blobs",
    endpoint: `http://127.0.0.1:${port}`,
    region: "ru-central1",
    accessKeyId: "id",
    secretAccessKey: "secret",
  };
});

afterAll(() => {
  server.close();
});

beforeEach(() => {
  objects.clear();
  requests = [];
  denied = false;
  resetBlobClient();
});

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function blob(): StoredBlob {
  return {
    id: "a1b2c3",
    contentType: "image/png",
    data: PNG_BYTES.toString("base64"),
    size: PNG_BYTES.length,
    createdAt: "2026-09-02T00:00:00.000Z",
  };
}

describe("объектное хранилище", () => {
  it("картинка возвращается такой же, какой уехала", async () => {
    await putRemoteBlob(config, blob());
    const back = await getRemoteBlob(config, "a1b2c3");
    expect(back?.data).toBe(PNG_BYTES.toString("base64"));
    expect(back?.contentType).toBe("image/png");
    expect(back?.size).toBe(PNG_BYTES.length);
  });

  it("бакет адресуется путём, а не поддоменом", async () => {
    await putRemoteBlob(config, blob());
    expect(requests).toContain(
      `PUT /roll-and-rune-blobs/${objectKey("a1b2c3")}`,
    );
  });

  it("в бакет уезжают байты картинки, а не base64", async () => {
    await putRemoteBlob(config, blob());
    const stored = objects.get(`/roll-and-rune-blobs/blobs/a1b2c3`);
    expect(stored?.body.equals(PNG_BYTES)).toBe(true);
  });

  it("уже известная картинка не перезаписывается", async () => {
    await putRemoteBlob(config, blob());
    await putRemoteBlob(config, blob());
    expect(requests.filter((r) => r.startsWith("PUT"))).toHaveLength(1);
    expect(requests.filter((r) => r.startsWith("HEAD"))).toHaveLength(2);
  });

  it("неизвестной картинки нет, и это не исключение", async () => {
    expect(await getRemoteBlob(config, "нет-такой")).toBeNull();
  });

  it("permission failures are not treated as missing images or permission to overwrite", async () => {
    denied = true;
    await expect(getRemoteBlob(config, "a1b2c3")).rejects.toThrow();
    await expect(putRemoteBlob(config, blob())).rejects.toThrow();
    expect(requests.some(request => request.startsWith("PUT"))).toBe(false);
  });

  it("rejects oversized objects and corrupted content-addressed images", async () => {
    objects.set("/roll-and-rune-blobs/blobs/large", { body: Buffer.alloc(MAX_BLOB_BYTES + 1), type: "image/png" });
    await expect(getRemoteBlob(config, "large")).rejects.toThrow("размер");
    const id = await blobDigest("image/png", PNG_BYTES.toString("base64"));
    objects.set(`/roll-and-rune-blobs/blobs/${id}`, { body: Buffer.from("wrong image"), type: "image/png" });
    await expect(getRemoteBlob(config, id)).rejects.toThrow("Повреждено");
  });
});
