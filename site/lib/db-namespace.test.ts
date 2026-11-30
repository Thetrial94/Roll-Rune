import { describe, expect, it } from "vitest";
import { createServer } from "node:http";
import { GetCommand, TransactGetCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { assertSerializedTableNamespace, ensureTables, getRemoteDocClient, prefixTableInput, validateTablePrefix } from "./db-remote";
import { TABLE_NAMES } from "./schema";

describe("isolated integration database namespace", () => {
  it("maps tables in normal and transactional commands without mutating caller data", () => {
    const input = { TransactItems: [{ Put: { TableName: "states", Item: { id: "one" } } }, { Get: { TableName: "notes", Key: { id: "two" } } }] };
    const mapped = prefixTableInput(input, "verify_123_");
    expect(mapped).toEqual({ TransactItems: [{ Put: { TableName: "verify_123_states", Item: { id: "one" } } }, { Get: { TableName: "verify_123_notes", Key: { id: "two" } } }] });
    expect(input.TransactItems[0].Put?.TableName).toBe("states");
    expect(prefixTableInput({ TableName: "users" }, "verify_123_")).toEqual({ TableName: "verify_123_users" });
  });
  it("rejects path-like or ambiguous namespaces", () => {
    for (const prefix of ["../", " space ", "x/", "x".repeat(61)]) expect(() => validateTablePrefix(prefix)).toThrow();
    expect(validateTablePrefix("")).toBe("");
  });
  it("rejects unknown, missing and malformed serialized table targets", () => {
    for (const input of [{}, { TableName: "states" }, { TableName: "verify_123_unknown" }, { TableName: "verify_123_verify_123_states" },
      { TransactItems: [] }, { TransactItems: [{ Unknown: { TableName: "verify_123_states" } }] },
      { TransactItems: [{ Get: { TableName: "verify_123_states" } }, { Delete: { TableName: "users" } }] }]) {
      expect(() => assertSerializedTableNamespace(JSON.stringify(input), "verify_123_")).toThrow("Refusing database request");
    }
    expect(() => assertSerializedTableNamespace("{", "verify_123_")).toThrow("Refusing database request");
    expect(() => assertSerializedTableNamespace(JSON.stringify({ TableName: "verify_123_states", Item: { TableName: { S: "user content is not a database target" } } }), "verify_123_")).not.toThrow();
  });
  it("applies the namespace once to both CreateTable and document operations over HTTP", async () => {
    const requests: { operation: string; table: string }[] = [];
    const bodies: Record<string, unknown>[] = [];
    const server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", chunk => chunks.push(chunk));
      request.on("end", () => {
        const input = JSON.parse(Buffer.concat(chunks).toString());
        const operation = String(request.headers["x-amz-target"]).split(".").at(-1)!;
        requests.push({ operation, table: input.TableName });
        bodies.push(input);
        response.writeHead(200, { "Content-Type": "application/x-amz-json-1.0" });
        response.end(JSON.stringify(operation === "GetItem" ? { Item: { id: { S: "one" } } }
          : operation === "TransactGetItems" ? { Responses: input.TransactItems.map(() => ({ Item: { id: { S: "one" } } })) } : {}));
      });
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as { port: number }).port;
    const config = { endpoint: `http://127.0.0.1:${port}`, accessKeyId: "test", secretAccessKey: "test", region: "us-east-1", tablePrefix: "verify_http_" };
    const client = getRemoteDocClient(config);
    try {
      await ensureTables(config);
      expect((await client.send(new GetCommand({ TableName: "states", Key: { id: "one" } }))).Item?.id).toBe("one");
      expect(requests.filter(request => request.operation === "CreateTable").map(request => request.table)).toEqual(TABLE_NAMES.map(name => `verify_http_${name}`));
      expect(requests.at(-1)).toEqual({ operation: "GetItem", table: "verify_http_states" });
      await client.send(new TransactGetCommand({ TransactItems: [{ Get: { TableName: "states", Key: { id: "one" } } }, { Get: { TableName: "users", Key: { id: "owner" } } }] }));
      expect(bodies.at(-1)).toMatchObject({ TransactItems: [{ Get: { TableName: "verify_http_states" } }, { Get: { TableName: "verify_http_users" } }] });
      await client.send(new TransactWriteCommand({ TransactItems: [{ Put: { TableName: "notes", Item: { id: "one" } } }, { ConditionCheck: { TableName: "users", Key: { id: "owner" }, ConditionExpression: "attribute_exists(id)" } }] }));
      expect(bodies.at(-1)).toMatchObject({ TransactItems: [{ Put: { TableName: "verify_http_notes" } }, { ConditionCheck: { TableName: "verify_http_users" } }] });
      const safeRequests = requests.length;
      // Input is already prefixed: the mapper would double-prefix it. The
      // independent wire fence rejects it before any HTTP request is sent.
      await expect(client.send(new GetCommand({ TableName: "verify_http_states", Key: { id: "one" } }))).rejects.toThrow("Refusing database request");
      client.middlewareStack.remove("rollAndRuneTableNamespace");
      // Simulate a broken input mapper: neither plain nor nested application
      // tables can escape through the actual AWS SDK HTTP transport.
      await expect(client.send(new GetCommand({ TableName: "states", Key: { id: "one" } }))).rejects.toThrow("Refusing database request");
      await expect(client.send(new TransactGetCommand({ TransactItems: [{ Get: { TableName: "verify_http_states", Key: { id: "one" } } }, { Get: { TableName: "users", Key: { id: "owner" } } }] }))).rejects.toThrow("Refusing database request");
      await expect(client.send(new TransactWriteCommand({ TransactItems: [{ Delete: { TableName: "verify_http_verify_http_users", Key: { id: "owner" } } }] }))).rejects.toThrow("Refusing database request");
      expect(requests).toHaveLength(safeRequests);
    } finally {
      client.destroy();
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
