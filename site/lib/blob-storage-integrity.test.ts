import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { DeleteCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "./db";
import { blobDigest, getBlob, MAX_BLOB_BYTES, parseDataUrl, putBlob } from "./blob-store";

beforeEach(() => {
  for (const name of ["YDB_ENDPOINT", "YDB_ACCESS_KEY_ID", "YDB_SECRET_ACCESS_KEY", "S3_BUCKET"]) vi.stubEnv(name, "");
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe("chunked image fallback", () => {
  it("canonicalizes whitespace and missing padding, rejecting non-base64 before writing", async () => {
    const stored = await putBlob("image/png", " Q Q\n");
    expect(stored.data).toBe("QQ==");
    expect(stored.id).toBe(await blobDigest("image/png", "QQ=="));
    expect(parseDataUrl("data:image/png;base64,QQ")).toEqual({ contentType: "image/png", data: "QQ==" });
    const send = vi.spyOn(docClient, "send");
    for (const data of ["💥".repeat(200000), "QQ===", "a", "QU%JD", ""]) {
      await expect(putBlob("image/png", data)).rejects.toThrow();
      expect(parseDataUrl(`data:image/png;base64,${data}`)).toBeNull();
    }
    expect(send).not.toHaveBeenCalled();
  });
  it("round-trips the largest allowed image without oversized database items", async () => {
    const data = Buffer.alloc(MAX_BLOB_BYTES, 147).toString("base64");
    const send = vi.spyOn(docClient, "send");
    const stored = await putBlob("image/png", data);
    expect(stored.id).toMatch(/^[a-f0-9]{64}$/);
    const writes = send.mock.calls.map(([command]) => command).filter(command => command instanceof PutCommand);
    expect(writes.length).toBeGreaterThan(1);
    expect(writes.every(command => Buffer.byteLength(JSON.stringify(command.input.Item)) < 300 * 1024)).toBe(true);
    expect(writes.at(-1)?.input.Item?.format).toBe("chunks-v1");
    expect(await getBlob(stored.id)).toEqual(stored);
  });

  it("never publishes a partially written image and can retry the failed upload", async () => {
    const data = Buffer.alloc(MAX_BLOB_BYTES, 148).toString("base64");
    const id = await blobDigest("image/png", data);
    const original = docClient.send.bind(docClient);
    let parts = 0;
    const send = vi.spyOn(docClient, "send").mockImplementation(async command => {
      if (command instanceof PutCommand && command.input.Item?.format === "part-v1" && ++parts === 2) throw new Error("injected write failure");
      return original(command);
    });
    await expect(putBlob("image/png", data)).rejects.toThrow("injected");
    expect(await getBlob(id)).toBeNull();
    send.mockRestore();
    await putBlob("image/png", data);
    expect((await getBlob(id))?.data).toBe(data);
  });

  it("reports missing or corrupted parts rather than returning a truncated image", async () => {
    const data = Buffer.alloc(MAX_BLOB_BYTES, 149).toString("base64");
    const stored = await putBlob("image/png", data);
    const partId = `blob-part:${stored.id}:0`;
    await docClient.send(new PutCommand({ TableName: "blobs", Item: { id: partId, format: "part-v1", data: "AAAA" } }));
    await expect(getBlob(stored.id)).rejects.toThrow("Повреждено");
    await docClient.send(new DeleteCommand({ TableName: "blobs", Key: { id: partId } }));
    await expect(getBlob(stored.id)).rejects.toThrow("часть");
  });

  it("retains readable legacy references and does not expose internal parts", async () => {
    await docClient.send(new PutCommand({ TableName: "blobs", Item: {
      id: "legacy-image", contentType: "image/png", data: "QUJD", size: 3, createdAt: "2026-01-01",
    } }));
    expect((await getBlob("legacy-image"))?.data).toBe("QUJD");
    await docClient.send(new PutCommand({ TableName: "blobs", Item: { id: "blob-part:internal:0", format: "part-v1", data: "QUJD" } }));
    expect(await getBlob("blob-part:internal:0")).toBeNull();
  });
});
