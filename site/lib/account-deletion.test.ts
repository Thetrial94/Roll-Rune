import { afterEach, describe, expect, it, vi } from "vitest";
import { GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { routeRequest, type ApiRequestContext } from "@/lib/api-core";
import { docClient } from "@/lib/db";
import { createUser, deleteAccountData } from "@/lib/models";
import { TableName } from "@/lib/schema";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

async function user() {
  vi.stubEnv("YDB_ENDPOINT", "");
  const u = await createUser({ email: `${crypto.randomUUID()}@test.local`, passwordHash: "test-only" });
  const ctx: ApiRequestContext = {
    session: { userId: u.id, email: u.email }, offline: false,
    setSession(next) { ctx.session = next; },
  };
  return { id: u.id, ctx };
}
const read = async (table: TableName, id: string) =>
  (await docClient.send(new GetCommand({ TableName: table, Key: { id } }))).Item;

describe("удаление аккаунта", () => {
  it("удаляет только данные владельца, включая архив, историю, экипировку и стол", async () => {
    const a = await user(), b = await user();
    const rows: { table: TableName; row: Record<string, unknown>; owner: string }[] = [];
    for (const u of [a, b]) {
      const char = `${u.id}-char`, archived = `${u.id}-archive`, code = `${u.id}-table`;
      for (const [table, row] of [
        [TableName.CHARACTERS, { id: char, userId: u.id }],
        [TableName.CHARACTERS, { id: archived, userId: u.id, archived: true }],
        [TableName.INVENTORY, { id: `${u.id}-item`, userId: u.id }],
        [TableName.NOTES, { id: `${u.id}-note`, userId: u.id }],
        [TableName.CHANGE_LOGS, { id: `${u.id}-log`, characterId: char }],
        [TableName.CHANGE_LOGS, { id: `${u.id}-old-log`, characterId: archived }],
        [TableName.EQUIPMENT, { id: u.id }],
        [TableName.CHARACTER_HISTORY, { id: u.id }],
        [TableName.STATES, { id: `${u.id}:state`, userId: u.id }],
        [TableName.TABLES, { id: code, userId: u.id }],
        [TableName.TABLES, { id: `${code}#moves`, moves: [] }],
      ] as [TableName, Record<string, unknown>][]) {
        await docClient.send(new PutCommand({ TableName: table, Item: row }));
        rows.push({ table, row, owner: u.id });
      }
    }
    const result = await routeRequest("DELETE", new URL("http://test/api/auth/account"), null, a.ctx);
    expect(result.status).toBe(200);
    expect(a.ctx.session).toBeNull();
    expect(await read(TableName.USERS, a.id)).toBeUndefined();
    expect(await read(TableName.USERS, b.id)).toBeTruthy();
    for (const { table, row, owner } of rows) {
      const remaining = await read(table, String(row.id));
      if (owner === a.id) expect(remaining, `${table}:${row.id}`).toBeUndefined();
      else expect(remaining).toEqual(row);
    }
  });

  it("без входа и в офлайне не удаляет данные", async () => {
    const { id, ctx } = await user();
    ctx.offline = true;
    const url = new URL("http://test/api/auth/account");
    expect((await routeRequest("DELETE", url, null, ctx)).status).toBe(400);
    expect(await read(TableName.USERS, id)).toBeTruthy();
    ctx.session = null;
    expect((await routeRequest("DELETE", url, null, ctx)).status).toBe(401);
  });

  it("обрабатывает все страницы выборки владельца, даже пустую страницу", async () => {
    const removed: string[] = [];
    const send = vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof ScanCommand) {
        if (command.input.TableName === TableName.CHARACTERS) {
          expect(command.input.ExpressionAttributeValues).toEqual({ ":owner": "page-owner" });
          if (!command.input.ExclusiveStartKey) return { Items: [], LastEvaluatedKey: { id: "cursor" } };
          expect(command.input.ExclusiveStartKey).toEqual({ id: "cursor" });
          return { Items: [{ id: "second-page-char", userId: "page-owner" }] };
        }
        return { Items: [] };
      }
      if (command.input.TableName === TableName.CHARACTERS) removed.push(command.input.Key.id);
      return {};
    });
    await deleteAccountData("page-owner");
    expect(removed).toEqual(["second-page-char"]);
    expect(send).toHaveBeenCalled();
  });
});
