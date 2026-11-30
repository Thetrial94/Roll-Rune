import { afterEach, describe, expect, it, vi } from "vitest";
import { GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { routeRequest, type ApiRequestContext } from "@/lib/api-core";
import { createCharacter, getCharacterById, putStateDocument, putTableDocument, pushTableMove, getTableMovesDocument } from "@/lib/models";
import { applyTable, packRows, projectTable } from "@/lib/db-projection";
import { readAllPages } from "@/lib/db-pages";
import { docClient } from "@/lib/db";
import { withStateLock, StateBusyError } from "@/lib/db-lock";

const ctx = (id: string | null): ApiRequestContext => ({
  offline: false, session: id ? { userId: id, email: `${id}@test.local` } : null,
  setSession() {},
});
const call = (method: string, path: string, body: unknown, id: string | null) =>
  routeRequest(method, new URL(`http://test${path}`), body, ctx(id));
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe("server ownership and input boundaries", () => {
  it("keeps a cloud character visible and selectable in the single-user offline store", async () => {
    const hero = await createCharacter({ name: "Cloud hero", heritage: "human", characterClass: "fighter", userId: "cloud-account" });
    const localContext = { ...ctx("local-player"), offline: true };
    const local = (method: string, path: string, body: unknown = null) => routeRequest(method, new URL(`http://test${path}`), body, localContext);
    const list = await local("GET", "/api/characters");
    expect(list.body).toEqual(expect.arrayContaining([expect.objectContaining({ id: hero.id })]));
    expect((await local("PUT", "/api/active-character", { characterId: hero.id })).status).toBe(200);
    expect((await local("GET", "/api/active-character")).body).toMatchObject({ character: { id: hero.id } });
    expect((await local("PUT", `/api/character?characterId=${hero.id}`, { ...hero, name: "Updated offline" })).status).toBe(200);
    expect((await getCharacterById(hero.id))?.name).toBe("Updated offline");
    // The same local identity does not gain access on the cloud server.
    expect((await call("GET", `/api/character?characterId=${hero.id}`, null, "local-player")).status).toBe(404);
  });
  it("an expired worker cannot release the lease of a new worker", async () => {
    vi.useFakeTimers();
    const initial = Date.now();
    let finishFirst!: () => void;
    let enteredFirst!: () => void;
    let finishSecond!: () => void;
    let enteredSecond!: () => void;
    const firstReady = new Promise<void>(resolve => { enteredFirst = resolve; });
    const secondReady = new Promise<void>(resolve => { enteredSecond = resolve; });
    const first = withStateLock("expiring-sync", async assertLease => {
      enteredFirst();
      await new Promise<void>(resolve => { finishFirst = resolve; });
      expect(assertLease).toThrow(StateBusyError);
    });
    await firstReady;
    vi.setSystemTime(initial + 120_001);
    const second = withStateLock("expiring-sync", async () => {
      enteredSecond();
      await new Promise<void>(resolve => { finishSecond = resolve; });
    });
    await secondReady;
    finishFirst();
    await first;
    await expect(withStateLock("expiring-sync", async () => {})).rejects.toBeInstanceOf(StateBusyError);
    finishSecond();
    await second;
    await expect(withStateLock("expiring-sync", async () => "released")).resolves.toBe("released");
  });

  it("preserves simultaneous moves from different players", async () => {
    const at = new Date().toISOString();
    await Promise.all([
      pushTableMove("MOVES1", { token: "first", x: 1, y: 1, at }),
      pushTableMove("MOVES1", { token: "second", x: 2, y: 2, at }),
    ]);
    expect((await getTableMovesDocument("MOVES1"))?.moves.map(m => m.token).sort()).toEqual(["first", "second"]);
  });
  it("does not expose a snapshot while a multi-row sync is being applied", async () => {
    await withStateLock("busy-sync", async () => {
      const read = await call("GET", "/api/state?keys=pfc-db:notes", null, "busy-sync");
      const write = await call("PUT", "/api/state", { key: "pfc-db:notes", value: "{}", baseVersion: 0 }, "busy-sync");
      expect(read.status).toBe(503);
      expect(write.status).toBe(503);
      await expect(withStateLock("busy-sync", async () => {})).rejects.toBeInstanceOf(StateBusyError);
    });
    expect((await call("GET", "/api/state?keys=pfc-db:notes", null, "busy-sync")).status).toBe(200);
  });

  it("rejects sale of another player's item", async () => {
    await applyTable("pfc-db:inventory", "item-owner", packRows([{ id: "owned-item", name: "Sword", quantity: 1, price: 100 }]));
    expect((await call("POST", "/api/inventory/sell", { id: "owned-item", quantity: 1 }, "item-thief")).status).toBe(403);
    expect(JSON.parse((await projectTable("pfc-db:inventory", "item-owner")).value)["owned-item"].quantity).toBe(1);
  });
  it("rejects unauthenticated legacy character endpoints", async () => {
    for (const [method, path] of [
      ["GET", "/api/character"], ["GET", "/api/character/archived"],
      ["GET", "/api/character/change-log"], ["POST", "/api/character/reset"],
      ["POST", "/api/character/reset-levels"], ["GET", "/api/search"],
    ]) expect((await call(method, path, null, null)).status, path).toBe(401);
  });

  it("prevents another account from reading or resetting a character", async () => {
    const character = await createCharacter({ name: "Private hero", heritage: "human", characterClass: "fighter", userId: "owner" });
    for (const [method, path] of [
      ["GET", "/api/character"], ["POST", "/api/character/reset-levels"],
      ["GET", "/api/character/change-log"], ["GET", "/api/search"],
    ]) expect((await call(method, `${path}?characterId=${character.id}`, null, "intruder")).status, path).toBe(404);
    expect(await getCharacterById(character.id)).toEqual(character);
    expect((await call("GET", `/api/character?characterId=${character.id}`, null, "owner")).status).toBe(200);
  });

  it("does not expose the ownerless demo service CRUD on the server", async () => {
    expect((await call("POST", "/api/services", { name: "Injected", status: "active" }, null)).status).toBe(404);
  });

  it("rejects invalid replacement snapshots without deleting existing records", async () => {
    const key = "pfc-db:notes";
    await applyTable(key, "snapshot-owner", packRows([{ id: "safe-note", title: "Keep" }]));
    for (const value of ["not json", "[]", '{"bad":{}}', '{"bad":{"id":"different"}}']) {
      expect((await call("PUT", "/api/state", { key, value, baseVersion: 0 }, "snapshot-owner")).status).toBe(400);
      expect(JSON.parse((await projectTable(key, "snapshot-owner")).value)["safe-note"].title).toBe("Keep");
    }
  });

  it("rejects foreign record IDs before applying any part of a replacement", async () => {
    const key = "pfc-db:notes";
    await applyTable(key, "victim", packRows([{ id: "victim-note", title: "Private" }]));
    const result = await call("PUT", "/api/state", { key, baseVersion: 0, value: packRows([
      { id: "attacker-new-note", title: "First" }, { id: "victim-note", title: "Stolen" },
    ]) }, "attacker");
    expect(result.status).toBe(409);
    expect(JSON.parse((await projectTable(key, "victim")).value)["victim-note"].title).toBe("Private");
    expect((await projectTable(key, "attacker")).value).toBe("{}");
  });

  it("accepts only one concurrent state writer for a base version", async () => {
    const initial = await putStateDocument("race-owner", "race-key", "initial", 0);
    const results = await Promise.all([
      putStateDocument("race-owner", "race-key", "first", initial.document.version),
      putStateDocument("race-owner", "race-key", "second", initial.document.version),
    ]);
    expect(results.filter(r => r.ok)).toHaveLength(1);
    expect(results.filter(r => !r.ok)).toHaveLength(1);
  });

  it("does not let concurrent owners claim the same table code", async () => {
    const results = await Promise.all([
      putTableDocument("RACE01", "one", "{}"), putTableDocument("RACE01", "two", "{}"),
    ]);
    expect(results.filter(r => r.ok)).toHaveLength(1);
  });

  it("continues after empty filtered database pages", async () => {
    const send = vi.spyOn(docClient, "send")
      .mockResolvedValueOnce({ Items: [], LastEvaluatedKey: { id: "cursor" } })
      .mockResolvedValueOnce({ Items: [{ id: "later" }] });
    const result = await readAllPages(new ScanCommand({ TableName: "notes", FilterExpression: "userId = :owner", ExpressionAttributeValues: { ":owner": "one" } }));
    expect(result.Items).toEqual([{ id: "later" }]);
    expect(send.mock.calls[1][0].input.ExclusiveStartKey).toEqual({ id: "cursor" });
  });

  it("enforces ownership in the write itself if an ID is claimed after validation", async () => {
    const key = "pfc-db:notes";
    const originalSend = docClient.send.bind(docClient);
    let inserted = false;
    vi.spyOn(docClient, "send").mockImplementation(async command => {
      if (command instanceof GetCommand && command.input.Key?.id === "claimed-note" && !inserted) {
        inserted = true;
        await applyTable(key, "winner", packRows([{ id: "claimed-note", title: "Winner" }]));
        return {};
      }
      return originalSend(command);
    });
    await expect(applyTable(key, "loser", packRows([{ id: "claimed-note", title: "Loser" }]))).rejects.toMatchObject({ name: "ConditionalCheckFailedException" });
    expect(JSON.parse((await projectTable(key, "winner")).value)["claimed-note"].title).toBe("Winner");
  });
});
