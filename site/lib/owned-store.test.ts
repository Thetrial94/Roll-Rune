import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { GetCommand, PutCommand, ScanCommand, DeleteCommand, UpdateCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, rawDocClient } from "@/lib/db";
import { type ScopedDataClient } from "@/lib/db-context";
import { OwnedUnitOfWork, OWNED_TABLES, ownerManifestId, stageChunkBundle } from "@/lib/owned-store";
import { executeDataRequest } from "@/lib/server-db-context";
import { routeRequest, type ApiRequestContext } from "@/lib/api-core";
import { getTableDocument } from "@/lib/models";
import { readAccountDeletionJob, resumeAccountDeletion } from "@/lib/account-deletion";
import * as mailer from "@/lib/mailer";

const rawSend = rawDocClient.send.bind(rawDocClient);
const original: ScopedDataClient = { send: rawSend };
const ownerId = () => `atomic-${randomUUID()}`;
const put = (table: string, row: Record<string, unknown>) => rawSend(new PutCommand({ TableName: table, Item: row }));
const get = (table: string, id: string) => rawSend(new GetCommand({ TableName: table, Key: { id } }));
async function unit(owner: string, raw: ScopedDataClient = original) {
  const u = new OwnedUnitOfWork(raw, owner);
  await u.initialize();
  return u;
}
const list = async (u: OwnedUnitOfWork, table: string) => (await u.send(new ScanCommand({ TableName: table }))).Items;
const request = (owner: string) => ({ owner, method: "POST", path: "/test", body: { value: 1 } });
function context(owner: string): ApiRequestContext {
  return { session: { userId: owner, email: `${owner}@example.invalid`, authVersion: "1" }, offline: false, setSession() {} };
}
const api = (owner: string, method: string, path: string, body: unknown = null) =>
  routeRequest(method, new URL(`http://test${path}`), body, context(owner));
afterEach(() => vi.restoreAllMocks());

describe("atomic owned repository", () => {
  it("emulates transactional rollback when a later condition fails", async () => {
    const owner = ownerId();
    await put("users", { id: owner, value: "before" });
    await expect(rawSend(new TransactWriteCommand({ TransactItems: [
      { Put: { TableName: "users", Item: { id: owner, value: "after" } } },
      { Put: { TableName: "states", Item: { id: owner }, ConditionExpression: "attribute_exists(id)" } },
    ] }))).rejects.toMatchObject({ name: "TransactionCanceledException" });
    expect((await get("users", owner)).Item.value).toBe("before");
  });

  it("pins complete old/new collections and sync markers for concurrent readers", async () => {
    const owner = ownerId();
    const seed = await unit(owner);
    await seed.send(new PutCommand({ TableName: "characters", Item: { id: owner + "c", userId: owner, name: "old" } }));
    await seed.send(new PutCommand({ TableName: "states", Item: { id: `${owner}:pfc-db:characters`, version: 1 } }));
    await seed.commit({}, "seed", "seed");
    const before = await unit(owner);
    const write = await unit(owner);
    await write.send(new PutCommand({ TableName: "characters", Item: { id: owner + "c", userId: owner, name: "new" } }));
    await write.send(new PutCommand({ TableName: "states", Item: { id: `${owner}:pfc-db:characters`, version: 2 } }));
    await write.commit({}, "update", "update");
    expect((await list(before, "characters"))[0].name).toBe("old");
    expect((await before.send(new GetCommand({ TableName: "states", Key: { id: `${owner}:pfc-db:characters` } }))).Item.version).toBe(1);
    const after = await unit(owner);
    expect((await list(after, "characters"))[0].name).toBe("new");
    expect((await after.send(new GetCommand({ TableName: "states", Key: { id: `${owner}:pfc-db:characters` } }))).Item.version).toBe(2);
  });

  it("shares concurrent first reads, preserving all Promise.all mutations", async () => {
    const owner = ownerId();
    const write = await unit(owner);
    await Promise.all(Array.from({ length: 60 }, (_, i) => write.send(new PutCommand({
      TableName: "notes", Item: { id: `${owner}-${i}`, userId: owner, content: "parallel" },
    }))));
    await write.commit({}, "parallel", "parallel");
    expect(await list(await unit(owner), "notes")).toHaveLength(60);
  });

  it("supports collections above the sync payload limit without legacy scans after migration", async () => {
    const owner = ownerId();
    const write = await unit(owner);
    await write.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner, content: "Ж".repeat(400_000) } }));
    await write.commit({}, "large", "large");
    const commands: unknown[] = [];
    const indexed = await unit(owner, { async send(command) {
      commands.push(command);
      if (command instanceof ScanCommand) throw new Error("must not scan migrated collection");
      return rawSend(command);
    } });
    expect((await list(indexed, "notes"))[0].content).toHaveLength(400_000);
    expect(commands.filter(c => c instanceof GetCommand).length).toBeGreaterThan(1);
  });

  it("bounds chunk concurrency to six and uploads only changed chunks in a 2 MiB collection", async () => {
    const owner = ownerId();
    const content = Array.from({ length: 20 }, (_, i) => String.fromCharCode(65 + i).repeat(100_000)).join("");
    let active = 0, maximum = 0, reads = 0, writes = 0;
    const measured: ScopedDataClient = { async send(command) {
      const id = command.input.Key?.id ?? command.input.Item?.id;
      const chunk = typeof id === "string" && id.startsWith("owned-chunk:");
      if (chunk) {
        active++; maximum = Math.max(maximum, active);
        if (command instanceof GetCommand) reads++;
        if (command instanceof PutCommand) writes++;
        await new Promise(resolve => setTimeout(resolve, 1));
      }
      try { return await rawSend(command); } finally { if (chunk) active--; }
    } };
    const seed = await unit(owner, measured);
    await seed.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner, title: "before", content } }));
    await seed.commit({}, "big-seed", "big-seed");
    expect(maximum).toBe(6);
    maximum = reads = writes = 0;
    const edit = await unit(owner, measured);
    await edit.send(new UpdateCommand({ TableName: "notes", Key: { id: owner }, UpdateExpression: "SET title = :title", ExpressionAttributeValues: { ":title": "after!" } }));
    const readCount = reads;
    expect(readCount).toBeGreaterThan(10);
    expect(maximum).toBe(6);
    await edit.commit({ edited: owner }, "big-edit", "big-edit");
    // One changed data chunk plus the response chunk, no re-Put/re-Get for
    // already verified unchanged chunks from the pinned old manifest.
    expect(writes).toBe(2);
    expect(reads).toBe(readCount);
    expect(active).toBe(0);
  });

  it("awaits all in-flight chunk writes before returning a staging failure", async () => {
    let active = 0, calls = 0;
    const failed: ScopedDataClient = { async send(command) {
      if (command instanceof PutCommand) {
        const index = ++calls;
        active++;
        try {
          await new Promise(resolve => setTimeout(resolve, index === 1 ? 1 : 8));
          if (index === 1) throw new Error("failed chunk");
          return await rawSend(command);
        } finally { active--; }
      }
      return rawSend(command);
    } };
    const content = Array.from({ length: 12 }, () => randomUUID().repeat(4000)).join("");
    await expect(stageChunkBundle(failed, content)).rejects.toThrow("failed chunk");
    expect(active).toBe(0);
    expect(calls).toBe(6);
  });

  it("keeps empty tombstones so legacy rows never resurrect", async () => {
    const owner = ownerId();
    await put("notes", { id: owner, userId: owner, content: "legacy" });
    const write = await unit(owner);
    await write.send(new DeleteCommand({ TableName: "notes", Key: { id: owner } }));
    await write.commit({}, "delete", "delete");
    expect((await get("notes", owner)).Item.content).toBe("legacy");
    expect(await list(await unit(owner), "notes")).toEqual([]);
    expect((await get("states", ownerManifestId(owner, "notes"))).Item.rowCount).toBe(0);
  });

  it("rejects stale read dependencies even when only another table is written", async () => {
    const owner = ownerId();
    const first = await unit(owner), second = await unit(owner);
    await list(first, "equipment");
    await first.send(new PutCommand({ TableName: "inventory", Item: { id: owner, userId: owner } }));
    await second.send(new PutCommand({ TableName: "equipment", Item: { id: owner, slots: {} } }));
    await second.commit({}, "second", "second");
    await expect(first.commit({}, "first", "first")).rejects.toMatchObject({ status: 409 });
    expect(await list(await unit(owner), "inventory")).toEqual([]);
  });

  it("does not publish after lease takeover", async () => {
    const owner = ownerId();
    const write = await unit(owner);
    await write.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner } }));
    await put("states", { id: `sync-lock:${owner}`, token: "new-worker" });
    await expect(write.commit({}, "lease", "lease", { id: `sync-lock:${owner}`, token: "old-worker" }))
      .rejects.toMatchObject({ status: 409 });
    expect(await list(await unit(owner), "notes")).toEqual([]);
  });

  it("preserves old snapshots at every locator, chunk and commit failure", async () => {
    // Two new IDs, three collection chunks and a result chunk, one publication.
    let successfulWrites = 0;
    async function run(owner: string, failAt?: number) {
      let writes = 0;
      const fault: ScopedDataClient = { async send(command) {
        if (command instanceof PutCommand || command instanceof TransactWriteCommand) {
          writes++;
          if (writes === failAt) throw new Error("injected outage");
        }
        return rawSend(command);
      } };
      const write = await unit(owner, fault);
      await write.send(new PutCommand({ TableName: "characters", Item: { id: owner + "c", userId: owner, name: "new" } }));
      await write.send(new PutCommand({ TableName: "inventory", Item: { id: owner + "i", userId: owner, note: owner.repeat(4000) } }));
      await write.commit({ ok: true, owner }, "op", "hash");
      return writes;
    }
    successfulWrites = await run(ownerId());
    expect(successfulWrites).toBeGreaterThanOrEqual(7);
    for (let failure = 1; failure <= successfulWrites; failure++) {
      const owner = ownerId();
      await expect(run(owner, failure)).rejects.toThrow();
      const observed = await unit(owner);
      expect(await list(observed, "characters")).toEqual([]);
      expect(await list(observed, "inventory")).toEqual([]);
    }
  });

  it("recovers a committed reply after response loss and replays after restart", async () => {
    const owner = ownerId();
    let publications = 0, executions = 0;
    const lostResponse: ScopedDataClient = { async send(command) {
      const result = await rawSend(command);
      if (command instanceof TransactWriteCommand) { publications++; throw new Error("connection lost after commit"); }
      return result;
    } };
    const work = async () => {
      executions++;
      await docClient.send(new PutCommand({ TableName: "inventory", Item: { id: owner, userId: owner, quantity: 42 } }));
      return { status: 200, body: { quantity: 42 } };
    };
    const first = await executeDataRequest(request(owner), work, { raw: lostResponse, operationId: "same-operation" });
    const restarted = await executeDataRequest(request(owner), work, { raw: original, operationId: "same-operation" });
    expect(first).toEqual(restarted);
    expect(publications).toBe(1);
    expect(executions).toBe(1);
  });

  it("reports ambiguity and never retries when receipt readback is unavailable", async () => {
    const owner = ownerId();
    let publications = 0;
    const fault: ScopedDataClient = { async send(command) {
      if (publications && command instanceof GetCommand && String(command.input.Key?.id).startsWith("owned-receipt:")) {
        throw new Error("readback also unavailable");
      }
      const result = await rawSend(command);
      if (command instanceof TransactWriteCommand) { publications++; throw new Error("lost response"); }
      return result;
    } };
    const work = async () => {
      await docClient.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner, content: "committed" } }));
      return { status: 200 };
    };
    await expect(executeDataRequest(request(owner), work, { raw: fault, operationId: "unknown" }))
      .rejects.toMatchObject({ status: 503, message: expect.stringContaining("неизвестен") });
    expect(publications).toBe(1);
    const shouldNotRun = vi.fn(work);
    expect(await executeDataRequest(request(owner), shouldNotRun, { raw: original, operationId: "unknown" })).toEqual({ status: 200 });
    expect(shouldNotRun).not.toHaveBeenCalled();
  });

  it("rejects reused operation IDs with different payloads", async () => {
    const owner = ownerId();
    await executeDataRequest(request(owner), async () => {
      await docClient.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner } }));
      return { status: 200 };
    }, { operationId: "id" });
    await expect(executeDataRequest({ ...request(owner), body: { value: 2 } }, async () => ({}), { operationId: "id" }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("discards all staged writes when a handler returns validation failure", async () => {
    const owner = ownerId();
    await executeDataRequest(request(owner), async () => {
      await docClient.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner } }));
      return { status: 400 };
    });
    expect(await list(await unit(owner), "notes")).toEqual([]);
  });

  it("combines marker reservations and updates without unused expression tokens", async () => {
    const owner = ownerId();
    await put("states", { id: owner, version: 1, value: "before" });
    let transaction: TransactWriteCommand | undefined;
    const write = await unit(owner, { async send(command) {
      if (command instanceof TransactWriteCommand) transaction = command;
      return rawSend(command);
    } });
    await write.send(new UpdateCommand({ TableName: "states", Key: { id: owner },
      UpdateExpression: "SET #v = :new, #x = :x", ConditionExpression: "#v = :old",
      ExpressionAttributeNames: { "#v": "version", "#x": "value" },
      ExpressionAttributeValues: { ":old": 1, ":new": 2, ":x": "intermediate" },
    }));
    await write.send(new UpdateCommand({ TableName: "states", Key: { id: owner },
      UpdateExpression: "SET #v = :v", ExpressionAttributeNames: { "#v": "version" }, ExpressionAttributeValues: { ":v": 3 },
    }));
    await write.commit({}, "update", "update");
    for (const action of transaction!.input.TransactItems!) {
      const operation = action.Put ?? action.Update ?? action.Delete ?? action.ConditionCheck!;
      const expressions = `${operation.ConditionExpression} ${action.Update?.UpdateExpression}`;
      for (const token of Object.keys(operation.ExpressionAttributeNames ?? {})) expect(expressions).toContain(token);
      for (const token of Object.keys(operation.ExpressionAttributeValues ?? {})) expect(expressions).toContain(token);
    }
    expect((await get("states", owner)).Item.version).toBe(3);
  });

  it("migrates without relying on an eventual index and leaves foreign rows untouched", async () => {
    const owner = ownerId(), foreign = ownerId();
    await put("characters", { id: owner, userId: owner, name: "ours" });
    await put("characters", { id: foreign, userId: foreign, name: "theirs" });
    const write = await unit(owner);
    expect(await write.migrate("characters")).toMatchObject({ rows: 1, alreadyMigrated: false });
    // A preview alone performs no publication.
    expect((await get("states", ownerManifestId(owner, "characters"))).Item).toBeUndefined();
    await write.commit({}, "migration", "migration");
    expect((await list(await unit(owner), "characters")).map((r: { id: string }) => r.id)).toEqual([owner]);
    expect((await get("characters", foreign)).Item.name).toBe("theirs");
  });
});

describe("API atomic business operations", () => {
  it("sends password-reset email only after its token has committed", async () => {
    const owner = ownerId(), email = `${owner}@example.invalid`;
    await put("users", { id: owner, authVersion: "1", email });
    const sent = vi.spyOn(mailer, "sendMail").mockImplementation(async (_to, message) => {
      const stored = (await get("users", owner)).Item.resetToken;
      expect(typeof stored).toBe("string");
      expect(message.text).toContain(stored);
      return { sent: true };
    });
    const failing = vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      if (command instanceof TransactWriteCommand) throw new Error("commit failure");
      return rawSend(command);
    });
    expect((await api(owner, "POST", "/api/auth/forgot-password", { email })).status).toBe(503);
    expect(sent).not.toHaveBeenCalled();
    expect((await get("users", owner)).Item.resetToken).toBeUndefined();
    failing.mockRestore();
    expect((await api(owner, "POST", "/api/auth/forgot-password", { email })).status).toBe(200);
    expect(sent).toHaveBeenCalledTimes(1);
  });
  it("keeps ordinary server GETs read-only before migration", async () => {
    const owner = ownerId();
    await put("users", { id: owner, authVersion: "1" });
    expect((await api(owner, "GET", "/api/search")).status).toBe(200);
    expect((await get("states", ownerManifestId(owner, "inventory"))).Item).toBeUndefined();
    expect(await list(await unit(owner), "inventory")).toEqual([]);
  });
  it("sells an equipped item with coins, inventory and equipment all or nothing", async () => {
    const owner = ownerId(), item = owner + "sword";
    await put("users", { id: owner, authVersion: "1" });
    await put("inventory", { id: item, userId: owner, name: "Sword", quantity: 1, price: 100 });
    await put("equipment", { id: owner, slots: { melee_1: item }, runes: { melee_1: null } });
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      if (command instanceof TransactWriteCommand) throw new Error("commit failure");
      return rawSend(command);
    });
    expect((await api(owner, "POST", "/api/inventory/sell", { id: item, quantity: 1 })).status).toBe(503);
    const before = await unit(owner);
    expect(await list(before, "inventory")).toHaveLength(1);
    expect((await list(before, "equipment"))[0].slots.melee_1).toBe(item);
    vi.restoreAllMocks();
    expect((await api(owner, "POST", "/api/inventory/sell", { id: item, quantity: 1 })).status).toBe(200);
    const after = await unit(owner);
    expect((await list(after, "inventory")).map((r: { quantity: number }) => r.quantity)).toEqual([80]);
    expect((await list(after, "equipment"))[0].slots.melee_1).toBeNull();
  });

  it("deletes character, change logs and active-character metadata in one commit", async () => {
    const owner = ownerId(), id = owner + "character";
    await put("users", { id: owner, authVersion: "1", activeCharacterId: id, email: "keep@example.invalid" });
    await put("characters", { id, userId: owner });
    await put("change_logs", { id: owner + "log", characterId: id });
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      if (command instanceof TransactWriteCommand) throw new Error("commit failure");
      return rawSend(command);
    });
    expect((await api(owner, "DELETE", `/api/characters/${id}`)).status).toBe(503);
    expect((await get("users", owner)).Item.activeCharacterId).toBe(id);
    expect(await list(await unit(owner), "characters")).toHaveLength(1);
    vi.restoreAllMocks();
    expect((await api(owner, "DELETE", `/api/characters/${id}`)).status).toBe(200);
    const after = await unit(owner);
    expect(await list(after, "characters")).toEqual([]);
    expect(await list(after, "change_logs")).toEqual([]);
    expect((await get("users", owner)).Item).toEqual({ id: owner, authVersion: "1", email: "keep@example.invalid" });
  });

  it("sync retries replay the committed version and publish projection plus marker together", async () => {
    const owner = ownerId(), id = owner + "character";
    await put("users", { id: owner, authVersion: "1" });
    const body = { key: "pfc-db:characters", value: JSON.stringify({ [id]: { id, name: "Mage" } }), baseVersion: 0 };
    const first = await api(owner, "PUT", "/api/state", body);
    expect(first.status).toBe(200);
    const second = await api(owner, "PUT", "/api/state", body);
    expect(second).toEqual(first);
    const snapshot = await api(owner, "GET", "/api/state?keys=pfc-db:characters");
    expect(snapshot.status).toBe(200);
    expect((snapshot.body as { documents: { value: string }[] }).documents[0].value).toContain("Mage");
  });

  it("deletes more than 25 owned rows across all six collections atomically", async () => {
    const owner = ownerId();
    await put("users", { id: owner, authVersion: "1" });
    const seed = await unit(owner);
    for (const table of OWNED_TABLES) {
      if (table === "equipment" || table === "character_history") {
        await seed.send(new PutCommand({ TableName: table, Item: { id: owner } }));
      } else {
        for (let i = 0; i < 30; i++) await seed.send(new PutCommand({ TableName: table,
          Item: { id: `${owner}-${table}-${i}`, userId: owner, characterId: `${owner}-characters-${i}` },
        }));
      }
    }
    await seed.commit({}, "seed-account", "seed-account");
    expect((await api(owner, "DELETE", "/api/auth/account")).status).toBe(200);
    const after = await unit(owner);
    for (const table of OWNED_TABLES) expect(await list(after, table)).toEqual([]);
    expect((await get("users", owner)).Item).toBeUndefined();
  });

  it("resumes physical deletion after a worker crash with over 25 direct rows", async () => {
    const owner = ownerId(), foreign = ownerId();
    await put("users", { id: owner, authVersion: "1" });
    await put("users", { id: foreign });
    await put("characters", { id: owner + "old", userId: owner });
    await put("change_logs", { id: owner + "oldlog", characterId: owner + "old" });
    await put("notes", { id: owner + "oldnote", userId: owner });
    await put("notes", { id: foreign, userId: foreign });
    for (let i = 0; i < 45; i++) await put("states", { id: `${owner}-state-${i}`, userId: owner, value: "GM state" });
    await put("tables", { id: "ABCDEF", userId: owner, value: "private map", version: 1 });
    await put("tables", { id: "ABCDEF#moves", moves: [{ id: "move" }] });
    // Hide legacy rows before deletion. Cleanup must still discover them.
    const old = await unit(owner);
    for (const table of ["characters", "notes"] as const) {
      for (const row of await list(old, table)) await old.send(new DeleteCommand({ TableName: table, Key: { id: row.id } }));
    }
    await old.commit({}, "hide-legacy", "hide-legacy");
    let cleanupTransactions = 0;
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      if (command instanceof TransactWriteCommand && command.input.TransactItems?.some(action => action.Delete)) {
        cleanupTransactions++;
        if (cleanupTransactions === 2) throw new Error("worker crashed before second cleanup batch");
      }
      return rawSend(command);
    });
    expect((await api(owner, "DELETE", "/api/auth/account")).status).toBe(503);
    const pending = (await get("users", owner)).Item.deletionPending;
    expect(typeof pending).toBe("string");
    expect((await readAccountDeletionJob(original, pending)).progress).toBe(22);
    expect(await getTableDocument("ABCDEF")).toBeNull();
    expect(await list(await unit(owner), "notes")).toEqual([]);
    vi.restoreAllMocks();
    // A new instance needs only the persisted job, without in-memory state.
    await resumeAccountDeletion(original, pending);
    expect((await readAccountDeletionJob(original, pending)).status).toBe("complete");
    expect((await get("users", owner)).Item).toBeUndefined();
    expect((await get("characters", owner + "old")).Item).toBeUndefined();
    expect((await get("change_logs", owner + "oldlog")).Item).toBeUndefined();
    expect((await get("notes", owner + "oldnote")).Item).toBeUndefined();
    expect((await get("notes", foreign)).Item).toBeTruthy();
    expect((await get("tables", "ABCDEF")).Item).toBeUndefined();
    expect((await get("tables", "ABCDEF#moves")).Item).toBeUndefined();
    for (let i = 0; i < 45; i++) expect((await get("states", `${owner}-state-${i}`)).Item).toBeUndefined();
    // Same deterministic account ID after re-registration sees no old state.
    await put("users", { id: owner, authVersion: "new-registration" });
    for (const table of OWNED_TABLES) expect(await list(await unit(owner), table)).toEqual([]);
    expect(await getTableDocument("ABCDEF")).toBeNull();
  });

  it("recovers lost cleanup/finalization responses through durable checkpoints", async () => {
    const owner = ownerId();
    await put("users", { id: owner, authVersion: "1" });
    for (let i = 0; i < 40; i++) await put("states", { id: `${owner}-${i}`, userId: owner });
    let lost = 0;
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      const response = await rawSend(command);
      if (command instanceof TransactWriteCommand && command.input.TransactItems?.some(action => action.Delete)) {
        lost++;
        throw new Error("lost cleanup response");
      }
      return response;
    });
    expect((await api(owner, "DELETE", "/api/auth/account")).status).toBe(200);
    expect(lost).toBeGreaterThan(2);
    expect((await get("users", owner)).Item).toBeUndefined();
  });

  it.each(["deleted", "recreated", "reset"])("rechecks account after the HTTP auth/lease gap: %s", async transition => {
    const owner = ownerId();
    await put("users", { id: owner, authVersion: "1", activeCharacterId: "old" });
    let injected = false;
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      if (!injected && command instanceof PutCommand && command.input.Item?.id === `sync-lock:${owner}`) {
        injected = true;
        await rawSend(new DeleteCommand({ TableName: "users", Key: { id: owner } }));
        if (transition !== "deleted") await put("users", { id: owner, authVersion: "2", activeCharacterId: "new" });
      }
      return rawSend(command);
    });
    expect((await api(owner, "DELETE", "/api/active-character")).status).toBe(401);
    const observed = (await get("users", owner)).Item;
    if (transition === "deleted") expect(observed).toBeUndefined();
    else expect(observed).toMatchObject({ authVersion: "2", activeCharacterId: "new" });
  });

  it.each(["deleted", "reset", "pending"])("fences account changes at publication: %s", async transition => {
    const owner = ownerId();
    await put("users", { id: owner, authVersion: "1", activeCharacterId: "old" });
    await expect(executeDataRequest({ ...request(owner), account: { id: owner, authVersion: "1", matchAuthVersion: true } }, async () => {
      await docClient.send(new UpdateCommand({ TableName: "users", Key: { id: owner }, UpdateExpression: "SET activeCharacterId = :id", ExpressionAttributeValues: { ":id": "stale" } }));
      await docClient.send(new PutCommand({ TableName: "notes", Item: { id: owner, userId: owner } }));
      if (transition === "deleted") await rawSend(new DeleteCommand({ TableName: "users", Key: { id: owner } }));
      else await put("users", { id: owner, authVersion: transition === "reset" ? "2" : "1", activeCharacterId: "old", ...(transition === "pending" ? { deletionPending: "job" } : {}) });
      return { status: 200 };
    })).rejects.toMatchObject({ status: 409 });
    expect(await list(await unit(owner), "notes")).toEqual([]);
    const observed = (await get("users", owner)).Item;
    if (transition === "deleted") expect(observed).toBeUndefined();
    else expect(observed.activeCharacterId).toBe("old");
  });

  it("fences missing legacy users instead of recreating an id-only account", async () => {
    const owner = ownerId();
    await put("users", { id: owner });
    await expect(executeDataRequest({ ...request(owner), account: { id: owner, matchAuthVersion: true } }, async () => {
      await docClient.send(new UpdateCommand({ TableName: "users", Key: { id: owner }, UpdateExpression: "REMOVE activeCharacterId" }));
      await rawSend(new DeleteCommand({ TableName: "users", Key: { id: owner } }));
      return { status: 200 };
    })).rejects.toMatchObject({ status: 409 });
    expect((await get("users", owner)).Item).toBeUndefined();
  });

  it("uses the master's fence for anonymous moves and hides pending public moves", async () => {
    const owner = ownerId(), code = "RRTT77";
    await put("users", { id: owner, authVersion: "master-version" });
    await put("tables", { id: code, userId: owner, version: 1, value: "{}" });
    const guest: ApiRequestContext = { session: null, offline: false, setSession() {} };
    const move = () => routeRequest("POST", new URL("http://test/api/table/move"), { code, token: "token", x: 1, y: 1 }, guest);
    await put("states", { id: `sync-lock:${owner}`, token: "deletion", expiresAt: Date.now() + 120_000 });
    expect((await move()).status).toBe(503);
    await rawSend(new DeleteCommand({ TableName: "states", Key: { id: `sync-lock:${owner}` } }));
    expect((await move()).status).toBe(200);
    expect((await get("tables", `${code}#moves`)).Item.moves).toHaveLength(1);
    await put("users", { id: owner, authVersion: "master-version", deletionPending: "job" });
    const hidden = await routeRequest("GET", new URL(`http://test/api/table/move?code=${code}`), null, guest);
    expect(hidden.body).toEqual({ moves: [], version: 0 });
    expect((await move()).status).toBe(404);
  });

  it.each(["owner-pending", "table-reassigned"])("fences public invitation validity at the same commit: %s", async transition => {
    const owner = ownerId(), code = "MMNN88";
    await put("users", { id: owner, authVersion: "master-version" });
    await put("tables", { id: code, userId: owner, version: 1, value: "{}" });
    let injected = false;
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      if (!injected && command instanceof TransactWriteCommand) {
        injected = true;
        if (transition === "owner-pending") await put("users", { id: owner, authVersion: "master-version", deletionPending: "job" });
        else await put("tables", { id: code, userId: "new-owner", version: 1, value: "{}" });
      }
      return rawSend(command);
    });
    const result = await routeRequest("POST", new URL("http://test/api/table/move"), { code, token: "token", x: 1, y: 1 }, { session: null, offline: false, setSession() {} });
    expect(result.status).toBe(409);
    expect((await get("tables", `${code}#moves`)).Item).toBeUndefined();
  });

  it("keeps invitation codes reserved across cleanup batch boundaries", async () => {
    const owner = ownerId(), nextOwner = ownerId(), code = "JJKK99";
    await put("users", { id: owner, authVersion: "1" });
    await put("users", { id: nextOwner, authVersion: "1" });
    for (let i = 0; i < 21; i++) await put("states", { id: `${owner}-${i}`, userId: owner });
    await put("tables", { id: code, userId: owner, version: 1, value: "old" });
    await put("tables", { id: `${code}#moves`, moves: [{ token: "old" }] });
    let attempted = false;
    vi.spyOn(rawDocClient, "send").mockImplementation(async command => {
      const result = await rawSend(command);
      if (!attempted && command instanceof TransactWriteCommand && command.input.TransactItems?.some(action => action.Delete)) {
        attempted = true;
        expect((await get("tables", `${code}#moves`)).Item).toBeUndefined();
        expect((await get("tables", code)).Item).toBeTruthy();
        expect((await api(nextOwner, "PUT", "/api/table", { code, value: "new" })).status).toBe(409);
      }
      return result;
    });
    expect((await api(owner, "DELETE", "/api/auth/account")).status).toBe(200);
    vi.restoreAllMocks();
    expect(attempted).toBe(true);
    expect((await api(nextOwner, "PUT", "/api/table", { code, value: "new" })).status).toBe(200);
    expect((await get("tables", `${code}#moves`)).Item).toBeUndefined();
  });
});
