/** Server repository: immutable chunks + atomically published owner manifests.
 * No business row is overwritten while staging. A request pins all manifests
 * in one transaction and publishes all its changed collections in one transaction.
 */
import { createHash, randomUUID } from "node:crypto";
import {
  GetCommand, PutCommand, UpdateCommand, DeleteCommand, ScanCommand, QueryCommand,
  TransactGetCommand, TransactWriteCommand, type TransactWriteCommandInput,
} from "@aws-sdk/lib-dynamodb";
import { applyUpdateExpression, assertWriteCondition, matchesCondition } from "@/lib/db";
import { DataStoreError, type AccountFence, type ScopedDataClient } from "@/lib/db-context";
import { TableName } from "@/lib/schema";

type Row = Record<string, unknown> & { id: string };
type Rows = Record<string, Row>;
export const OWNED_TABLES = [TableName.CHARACTERS, TableName.INVENTORY, TableName.NOTES,
  TableName.CHARACTER_HISTORY, TableName.EQUIPMENT, TableName.CHANGE_LOGS] as const;
export type OwnedTable = typeof OWNED_TABLES[number];
const SINGLETONS = new Set<string>([TableName.CHARACTER_HISTORY, TableName.EQUIPMENT]);
const CHUNK_BYTES = 128 * 1024;
export const STORE_FORMAT = "owned-v1";
type TransactionAction = NonNullable<TransactWriteCommandInput["TransactItems"]>[number];

export class OwnedStoreError extends DataStoreError {}
export interface ChunkRef { id: string; sha256: string; bytes: number }
export interface ChunkBundle { chunks: ChunkRef[]; sha256: string; bytes: number }
export interface OwnerManifest extends ChunkBundle {
  id: string; format: typeof STORE_FORMAT; ownerId: string; table: OwnedTable;
  version: number; generation: string; rowCount: number; updatedAt: string;
}
interface Receipt extends Row {
  kind: "owned-receipt"; ownerId: string; requestHash: string;
  result: ChunkBundle; createdAt: string;
}
interface DirectWrite { table: string; id: string; before?: Row; after?: Row; first: TransactionAction }

const digest = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
export const ownerManifestId = (owner: string, table: string) => `owned-manifest:${owner}:${table}`;
export const ownerReceiptId = (owner: string, operationId: string) => `owned-receipt:${digest(owner)}:${digest(operationId)}`;
const clone = <T>(value: T): T => structuredClone(value);
const isOwned = (table: string): table is OwnedTable => (OWNED_TABLES as readonly string[]).includes(table);
const directKey = (table: string, id: string) => JSON.stringify([table, id]);

/** Bound document-service pressure and await every in-flight operation on error. */
async function mapChunks<T, R>(items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0, failed = false, failure: unknown;
  await Promise.all(Array.from({ length: Math.min(6, items.length) }, async () => {
    while (!failed) {
      const index = next++;
      if (index >= items.length) return;
      try { results[index] = await work(items[index]); }
      catch (error) { if (!failed) failure = error; failed = true; }
    }
  }));
  if (failed) throw failure;
  return results;
}

function parseRows(value: string): Rows {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new OwnedStoreError("Invalid stored collection");
  const rows: Rows = Object.create(null);
  for (const [id, row] of Object.entries(parsed)) {
    if (!row || typeof row !== "object" || Array.isArray(row) || (row as Row).id !== id) {
      throw new OwnedStoreError("Invalid stored row");
    }
    rows[id] = row as Row;
  }
  return rows;
}

export async function readChunkBundle(raw: ScopedDataClient, bundle: ChunkBundle, verified?: Set<string>): Promise<string> {
  if (!bundle || !Number.isSafeInteger(bundle.bytes) || bundle.bytes < 0 ||
      !/^[a-f0-9]{64}$/.test(bundle.sha256) || !Array.isArray(bundle.chunks) || bundle.chunks.length > 2000) {
    throw new OwnedStoreError("Invalid stored manifest");
  }
  for (const ref of bundle.chunks) {
    if (!ref || ref.id !== `owned-chunk:${ref.sha256}` || !/^[a-f0-9]{64}$/.test(ref.sha256) ||
        !Number.isSafeInteger(ref.bytes) || ref.bytes <= 0 || ref.bytes > CHUNK_BYTES) throw new OwnedStoreError("Invalid stored chunk reference");
  }
  const chunks = await mapChunks(bundle.chunks, async ref => {
    const result = await raw.send(new GetCommand({ TableName: TableName.STATES, Key: { id: ref.id }, ConsistentRead: true }));
    const item = result.Item;
    if (!item || item.kind !== "owned-chunk" || typeof item.data !== "string") throw new OwnedStoreError("Stored chunk is unavailable");
    const chunk = Buffer.from(item.data, "base64");
    if (chunk.length !== ref.bytes || digest(chunk) !== ref.sha256 || item.sha256 !== ref.sha256) {
      throw new OwnedStoreError("Stored chunk integrity check failed");
    }
    return chunk;
  });
  const bytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const all = Buffer.concat(chunks);
  if (bytes !== bundle.bytes || digest(all) !== bundle.sha256) throw new OwnedStoreError("Stored collection integrity check failed");
  const value = new TextDecoder("utf-8", { fatal: true }).decode(all);
  for (const ref of bundle.chunks) verified?.add(ref.id);
  return value;
}

export async function stageChunkBundle(raw: ScopedDataClient, value: string, verified?: Set<string>): Promise<ChunkBundle> {
  const bytes = Buffer.from(value, "utf8");
  if (bytes.length > CHUNK_BYTES * 2000) throw new OwnedStoreError("Коллекция превышает размер индекса хранилища", 413);
  const chunks: ChunkRef[] = [];
  const unique = new Map<string, { id: string; kind: string; sha256: string; data: string; createdAt: string }>();
  for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTES) {
    const chunk = bytes.subarray(offset, offset + CHUNK_BYTES);
    const sha256 = digest(chunk);
    const id = `owned-chunk:${sha256}`;
    const item = { id, kind: "owned-chunk", sha256, data: chunk.toString("base64"), createdAt: new Date().toISOString() };
    if (!verified?.has(id)) unique.set(id, item);
    chunks.push({ id, sha256, bytes: chunk.length });
  }
  await mapChunks([...unique.values()], async item => {
    try {
      await raw.send(new PutCommand({ TableName: TableName.STATES, Item: item, ConditionExpression: "attribute_not_exists(id)" }));
    } catch (error) {
      // Handles both duplicate content and a write whose response was lost.
      const observed = await raw.send(new GetCommand({ TableName: TableName.STATES, Key: { id: item.id }, ConsistentRead: true }));
      if (observed.Item?.kind !== "owned-chunk" || observed.Item?.data !== item.data || observed.Item?.sha256 !== item.sha256) throw error;
    }
    verified?.add(item.id);
  });
  return { chunks, sha256: digest(bytes), bytes: bytes.length };
}

export class OwnedUnitOfWork implements ScopedDataClient {
  private manifests = new Map<OwnedTable, OwnerManifest | undefined>();
  private initial = new Map<OwnedTable, Rows>();
  private working = new Map<OwnedTable, Rows>();
  private loading = new Map<OwnedTable, Promise<Rows>>();
  private dirty = new Set<OwnedTable>();
  private direct = new Map<string, DirectWrite>();
  private pinned = new Map<string, Row | undefined>();
  private generation = randomUUID();
  private accountSnapshot?: Row;
  private tableSnapshot?: Row;
  private afterCommit: (() => Promise<void>)[] = [];
  private verifiedChunks = new Set<string>();
  constructor(readonly raw: ScopedDataClient, readonly owner: string,
    private account?: AccountFence, private publicTable?: string) {}

  deferAfterCommit(work: () => Promise<void>): void { this.afterCommit.push(work); }
  async finishEffects(): Promise<void> {
    for (const work of this.afterCommit.splice(0)) await work();
  }

  async initialize(): Promise<void> {
    const manifestGets = OWNED_TABLES.map(table => ({ Get: { TableName: TableName.STATES, Key: { id: ownerManifestId(this.owner, table) } } }));
    const markerGets = OWNED_TABLES.filter(table => table !== TableName.CHANGE_LOGS).map(table => ({ Get: { TableName: TableName.STATES, Key: { id: `${this.owner}:pfc-db:${table}` } } }));
    const items: { Get: { TableName: string; Key: { id: string } } }[] = [...manifestGets, ...markerGets];
    if (this.account) items.push({ Get: { TableName: TableName.USERS, Key: { id: this.account.id } } });
    if (this.publicTable) items.push({ Get: { TableName: TableName.TABLES, Key: { id: this.publicTable } } });
    const result = await this.raw.send(new TransactGetCommand({ TransactItems: items }));
    if (!Array.isArray(result.Responses) || result.Responses.length !== items.length) {
      throw new OwnedStoreError("Transactional snapshot read is unavailable");
    }
    OWNED_TABLES.forEach((table, i) => {
      const manifest = result.Responses[i].Item as OwnerManifest | undefined;
      if (manifest && (manifest.format !== STORE_FORMAT || manifest.ownerId !== this.owner || manifest.table !== table ||
          typeof manifest.generation !== "string" || !Number.isSafeInteger(manifest.version) || manifest.version < 1 ||
          !Number.isSafeInteger(manifest.rowCount) || manifest.rowCount < 0)) {
        throw new OwnedStoreError("Invalid owner manifest");
      }
      this.manifests.set(table, manifest);
    });
    items.forEach((item, i) => this.pinned.set(directKey(item.Get.TableName, item.Get.Key.id), result.Responses[i].Item));
    if (this.account) {
      const current = this.pinned.get(directKey(TableName.USERS, this.account.id));
      if (!current || (this.account.matchAuthVersion && current.authVersion !== this.account.authVersion)) {
        throw new OwnedStoreError("Сессия недействительна. Войдите заново", 401);
      }
      if (current.deletionPending && !this.account.allowPending) throw new OwnedStoreError("Удаление аккаунта ещё не завершено", 409);
      this.accountSnapshot = current;
    }
    if (this.publicTable) {
      const table = this.pinned.get(directKey(TableName.TABLES, this.publicTable));
      if (!table || table.userId !== this.owner) throw new OwnedStoreError("Стол не найден", 404);
      this.tableSnapshot = table;
    }
  }

  private async rows(table: OwnedTable): Promise<Rows> {
    const ready = this.working.get(table);
    if (ready) return ready;
    const loading = this.loading.get(table);
    if (loading) return loading;
    const promise = this.loadRows(table);
    this.loading.set(table, promise);
    return promise;
  }

  private async loadRows(table: OwnedTable): Promise<Rows> {
    const manifest = this.manifests.get(table);
    let rows: Rows = Object.create(null);
    if (manifest) {
      rows = parseRows(await readChunkBundle(this.raw, manifest, this.verifiedChunks));
      if (Object.keys(rows).length !== manifest.rowCount) throw new OwnedStoreError("Stored row count mismatch");
    } else if (SINGLETONS.has(table)) {
      const result = await this.raw.send(new GetCommand({ TableName: table, Key: { id: this.owner }, ConsistentRead: true }));
      if (result.Item && !result.Item.__rnrLocator) rows[this.owner] = result.Item;
    } else {
      let characterIds: Set<string> | undefined;
      if (table === TableName.CHANGE_LOGS) {
        await this.rows(TableName.CHARACTERS);
        characterIds = new Set(Object.keys(this.initial.get(TableName.CHARACTERS)!));
      }
      let cursor: Record<string, unknown> | undefined;
      do {
        const page = await this.raw.send(new ScanCommand({
          TableName: table, ConsistentRead: true, ExclusiveStartKey: cursor,
          ...(characterIds ? {} : { FilterExpression: "userId = :owner", ExpressionAttributeValues: { ":owner": this.owner } }),
        }));
        for (const row of (page.Items ?? []) as Row[]) {
          if (!row.__rnrLocator && (!characterIds || characterIds.has(String(row.characterId)))) rows[row.id] = row;
        }
        cursor = page.LastEvaluatedKey;
      } while (cursor && Object.keys(cursor).length);
    }
    this.initial.set(table, clone(rows));
    this.working.set(table, rows);
    return rows;
  }

  private async readDirect(table: string, id: string): Promise<Row | undefined> {
    const key = directKey(table, id);
    if (this.direct.has(key)) return clone(this.direct.get(key)!.after);
    if (!this.pinned.has(key)) {
      const result = await this.raw.send(new GetCommand({ TableName: table, Key: { id }, ConsistentRead: true }));
      this.pinned.set(key, result.Item);
    }
    return clone(this.pinned.get(key));
  }

  // SDK command compatibility keeps models and the browser's offline database API unchanged.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async send(command: any): Promise<any> {
    const input = command.input;
    const table = String(input.TableName);
    const id = String(input.Key?.id ?? input.Item?.id ?? "");
    // Coordination records are not business data and must be visible immediately.
    if (table === TableName.STATES && (id.startsWith("sync-lock:") || id.startsWith("auth-limit:"))) return this.raw.send(command);
    if (isOwned(table)) {
      const rows = await this.rows(table);
      if (command instanceof GetCommand) {
        if (Object.hasOwn(rows, id)) return { Item: clone(rows[id]) };
        const foreign = await this.raw.send(new GetCommand({ TableName: table, Key: { id }, ConsistentRead: true }));
        const owner = SINGLETONS.has(table) ? id : foreign.Item?.userId;
        // A deleted/staged row belonging to this account is invisible. Foreign
        // locators supply only ownership metadata for the API's access checks.
        return { Item: foreign.Item && owner !== this.owner ? { id, userId: owner } : undefined };
      }
      if (command instanceof ScanCommand || command instanceof QueryCommand) {
        let items = Object.values(rows);
        const expression = input.FilterExpression ?? input.KeyConditionExpression;
        if (expression) items = items.filter(row => matchesCondition(row, expression, input.ExpressionAttributeValues, input.ExpressionAttributeNames));
        return { Items: clone(items) };
      }
      assertWriteCondition(rows[id], input.ConditionExpression, input.ExpressionAttributeValues, input.ExpressionAttributeNames);
      if (command instanceof PutCommand) {
        const row = clone(input.Item) as Row;
        if (row.userId && row.userId !== this.owner) throw new OwnedStoreError("Запись принадлежит другому аккаунту", 409);
        if (SINGLETONS.has(table) && row.id !== this.owner) throw new OwnedStoreError("Некорректный владелец записи", 409);
        rows[id] = row;
      } else if (command instanceof UpdateCommand) {
        if (!Object.hasOwn(rows, id)) throw new OwnedStoreError("Запись не найдена", 404);
        rows[id] = applyUpdateExpression(rows[id], input.UpdateExpression, input.ExpressionAttributeValues, input.ExpressionAttributeNames) as Row;
      } else if (command instanceof DeleteCommand) {
        delete rows[id];
      } else return this.raw.send(command);
      this.dirty.add(table);
      return command instanceof UpdateCommand ? { Attributes: clone(rows[id]) } : {};
    }
    if (command instanceof GetCommand) return { Item: await this.readDirect(table, id) };
    if (command instanceof PutCommand || command instanceof UpdateCommand || command instanceof DeleteCommand) {
      const key = directKey(table, id);
      const before = await this.readDirect(table, id);
      assertWriteCondition(before, input.ConditionExpression, input.ExpressionAttributeValues, input.ExpressionAttributeNames);
      const existing = this.direct.get(key);
      const after = command instanceof PutCommand ? clone(input.Item) as Row
        : command instanceof UpdateCommand ? applyUpdateExpression(before ?? { id }, input.UpdateExpression, input.ExpressionAttributeValues, input.ExpressionAttributeNames) as Row : undefined;
      const first: TransactionAction = command instanceof PutCommand ? { Put: { ...input } }
        : command instanceof UpdateCommand ? { Update: { ...input } } : { Delete: { ...input } };
      this.direct.set(key, { table, id, before: existing ? existing.before : before, after, first: existing?.first ?? first });
      return command instanceof UpdateCommand ? { Attributes: clone(after) } : {};
    }
    return this.raw.send(command);
  }

  /** Initializes an owner's primary-key index without rewriting legacy records. */
  async migrate(table: OwnedTable): Promise<{ rows: number; bytes: number; alreadyMigrated: boolean }> {
    const rows = await this.rows(table);
    const alreadyMigrated = !!this.manifests.get(table);
    if (!alreadyMigrated) this.dirty.add(table);
    return { rows: Object.keys(rows).length, bytes: Buffer.byteLength(JSON.stringify(rows)), alreadyMigrated };
  }

  /** Publication barrier for resumable account removal. Business collections
   * become empty atomically with the account fence and its durable cleanup plan. */
  async prepareAccountDeletion(job: Row, authVersion?: string): Promise<void> {
    for (const table of OWNED_TABLES) {
      await this.rows(table);
      this.working.set(table, Object.create(null));
      this.dirty.add(table);
    }
    this.direct.clear();
    await this.send(new UpdateCommand({ TableName: TableName.USERS, Key: { id: this.owner },
      UpdateExpression: "SET #pending = :job",
      ConditionExpression: `attribute_exists(id) AND attribute_not_exists(#pending) AND ${authVersion ? "authVersion = :auth" : "attribute_not_exists(authVersion)"}`,
      ExpressionAttributeNames: { "#pending": "deletionPending" },
      ExpressionAttributeValues: { ":job": job.id, ...(authVersion ? { ":auth": authVersion } : {}) },
    }));
    await this.send(new PutCommand({ TableName: TableName.STATES, Item: job, ConditionExpression: "attribute_not_exists(id)" }));
  }

  private async stageLocators(table: OwnedTable, rows: Rows): Promise<void> {
    if (SINGLETONS.has(table)) return;
    for (const row of Object.values(rows)) {
      // Canonical existing members already have immutable ownership. Only new
      // IDs (or the first migration) require locator work.
      if (this.manifests.get(table) && Object.hasOwn(this.initial.get(table)!, row.id)) continue;
      const result = await this.raw.send(new GetCommand({ TableName: table, Key: { id: row.id }, ConsistentRead: true }));
      if (result.Item) {
        const legacyLog = table === TableName.CHANGE_LOGS && this.initial.get(table)?.[row.id];
        if (result.Item.userId !== this.owner && !legacyLog) throw new OwnedStoreError("Идентификатор записи занят другим аккаунтом", 409);
        continue;
      }
      try {
        await this.raw.send(new PutCommand({
          TableName: table, Item: { id: row.id, userId: this.owner, __rnrLocator: true },
          ConditionExpression: "attribute_not_exists(id)",
        }));
      } catch (error) {
        const observed = await this.raw.send(new GetCommand({ TableName: table, Key: { id: row.id }, ConsistentRead: true }));
        if (observed.Item?.userId !== this.owner) throw error;
      }
    }
  }

  private directAction(write: DirectWrite): TransactionAction {
    const source = write.first.Put ?? write.first.Update ?? write.first.Delete!;
    const conditionExpression = source.ConditionExpression ?? "";
    const referencedNames = new Set(conditionExpression.match(/#\w+/g) ?? []);
    const referencedValues = new Set(conditionExpression.match(/:\w+/g) ?? []);
    // UpdateExpression tokens from the original command are no longer used.
    // DynamoDB rejects unused mappings; retain only condition dependencies.
    const conditionNames = Object.fromEntries(Object.entries(source.ExpressionAttributeNames ?? {})
      .filter(([token]) => referencedNames.has(token)));
    const conditionValues = Object.fromEntries(Object.entries(source.ExpressionAttributeValues ?? {})
      .filter(([token]) => referencedValues.has(token)));
    const condition = {
      ...(source.ConditionExpression ? { ConditionExpression: source.ConditionExpression } : {}),
      ...(Object.keys(conditionNames).length ? { ExpressionAttributeNames: conditionNames } : {}),
      ...(Object.keys(conditionValues).length ? { ExpressionAttributeValues: conditionValues } : {}),
    };
    if (!write.after) return { Delete: { TableName: write.table, Key: { id: write.id }, ...condition } };
    // Updating only changed attributes avoids overwriting unrelated OAuth metadata.
    if (write.first.Update && write.before) {
      const names = { ...condition.ExpressionAttributeNames };
      const values = { ...condition.ExpressionAttributeValues };
      const set: string[] = [], remove: string[] = [];
      let n = 0;
      for (const key of new Set([...Object.keys(write.before), ...Object.keys(write.after)])) {
        if (key === "id" || JSON.stringify(write.before[key]) === JSON.stringify(write.after[key])) continue;
        const name = `#owned${n}`, value = `:owned${n++}`;
        names[name] = key;
        if (write.after[key] === undefined) remove.push(name);
        else { values[value] = write.after[key]; set.push(`${name} = ${value}`); }
      }
      if (set.length || remove.length) return { Update: {
        TableName: write.table, Key: { id: write.id }, ...condition,
        UpdateExpression: [set.length ? `SET ${set.join(", ")}` : "", remove.length ? `REMOVE ${remove.join(", ")}` : ""].filter(Boolean).join(" "),
        ExpressionAttributeNames: names,
        ...(Object.keys(values).length ? { ExpressionAttributeValues: values } : {}),
      } };
    }
    return { Put: { TableName: write.table, Item: write.after, ...condition } };
  }

  /** Merge a fence into an existing write to avoid two actions for one item. */
  private addFence(actions: TransactionAction[], table: string, id: string, expression: string,
    values: Record<string, unknown> = {}, names: Record<string, string> = {}): void {
    const existing = actions.find(action => {
      const operation = action.Put ?? action.Update ?? action.Delete ?? action.ConditionCheck;
      return operation?.TableName === table && (action.Put?.Item?.id ?? (operation as { Key?: Row })?.Key?.id) === id;
    });
    const condition = existing ? existing.Put ?? existing.Update ?? existing.Delete ?? existing.ConditionCheck! : undefined;
    if (condition) {
      condition.ConditionExpression = [condition.ConditionExpression, expression].filter(Boolean).join(" AND ");
      if (Object.keys(values).length) condition.ExpressionAttributeValues = { ...condition.ExpressionAttributeValues, ...values };
      if (Object.keys(names).length) condition.ExpressionAttributeNames = { ...condition.ExpressionAttributeNames, ...names };
    } else actions.push({ ConditionCheck: { TableName: table, Key: { id }, ConditionExpression: expression,
      ...(Object.keys(values).length ? { ExpressionAttributeValues: values } : {}),
      ...(Object.keys(names).length ? { ExpressionAttributeNames: names } : {}),
    } });
  }

  async commit<T>(result: T, operationId: string, requestHash: string,
    lease?: { id: string; token: string }, beforeCommit: () => void = () => {}): Promise<T> {
    if (!this.dirty.size && !this.direct.size) return result;
    // One atomic publication; never split this into partially visible batches.
    const accountAction = this.account && !this.direct.has(directKey(TableName.USERS, this.account.id)) ? 1 : 0;
    const tableAction = this.publicTable && !this.direct.has(directKey(TableName.TABLES, this.publicTable)) ? 1 : 0;
    if (this.working.size + this.direct.size + 1 + (lease ? 1 : 0) + accountAction + tableAction > 25) throw new OwnedStoreError("Операция превышает лимит атомарной транзакции", 413);
    const actions: TransactionAction[] = [];
    // Guard read dependencies too: a transaction may read equipment while
    // updating only inventory, or publish a sync marker for unchanged rows.
    for (const table of this.working.keys()) {
      if (this.dirty.has(table)) continue;
      const previous = this.manifests.get(table);
      actions.push({ ConditionCheck: { TableName: TableName.STATES, Key: { id: ownerManifestId(this.owner, table) },
        ConditionExpression: previous ? "generation = :generation" : "attribute_not_exists(id)",
        ...(previous ? { ExpressionAttributeValues: { ":generation": previous.generation } } : {}),
      } });
    }
    for (const table of this.dirty) {
      const rows = await this.rows(table);
      await this.stageLocators(table, rows);
      const bundle = await stageChunkBundle(this.raw, JSON.stringify(rows), this.verifiedChunks);
      const previous = this.manifests.get(table);
      const manifest: OwnerManifest = { ...bundle, id: ownerManifestId(this.owner, table), format: STORE_FORMAT,
        ownerId: this.owner, table, version: (previous?.version ?? 0) + 1,
        generation: this.generation, rowCount: Object.keys(rows).length, updatedAt: new Date().toISOString() };
      if (Buffer.byteLength(JSON.stringify(manifest)) > 350 * 1024) throw new OwnedStoreError("Индекс коллекции превышает предел записи базы", 413);
      actions.push({ Put: { TableName: TableName.STATES, Item: manifest,
        ConditionExpression: previous ? "generation = :generation" : "attribute_not_exists(id)",
        ...(previous ? { ExpressionAttributeValues: { ":generation": previous.generation } } : {}),
      } });
    }
    for (const direct of this.direct.values()) actions.push(this.directAction(direct));
    if (this.account && this.accountSnapshot) {
      const expected = this.accountSnapshot;
      const values: Record<string, unknown> = {};
      const conditions = ["attribute_exists(id)"];
      if (expected.authVersion === undefined) conditions.push("attribute_not_exists(authVersion)");
      else { conditions.push("authVersion = :fenceAuth"); values[":fenceAuth"] = expected.authVersion; }
      if (expected.deletionPending === undefined) conditions.push("attribute_not_exists(deletionPending)");
      else { conditions.push("deletionPending = :fencePending"); values[":fencePending"] = expected.deletionPending; }
      this.addFence(actions, TableName.USERS, this.account.id, conditions.join(" AND "), values);
    }
    if (this.publicTable && this.tableSnapshot) {
      this.addFence(actions, TableName.TABLES, this.publicTable,
        `userId = :fenceOwner AND ${this.tableSnapshot.version === undefined ? "attribute_not_exists(#fenceVersion)" : "#fenceVersion = :fenceVersion"}`,
        { ":fenceOwner": this.owner, ...(this.tableSnapshot.version === undefined ? {} : { ":fenceVersion": this.tableSnapshot.version }) },
        { "#fenceVersion": "version" });
    }
    const receipt: Receipt = { id: ownerReceiptId(this.owner, operationId), kind: "owned-receipt", ownerId: this.owner,
      requestHash, result: await stageChunkBundle(this.raw, JSON.stringify(result), this.verifiedChunks), createdAt: new Date().toISOString() };
    actions.push({ Put: { TableName: TableName.STATES, Item: receipt, ConditionExpression: "attribute_not_exists(id)" } });
    if (lease) actions.push({ ConditionCheck: { TableName: TableName.STATES, Key: { id: lease.id },
      ConditionExpression: "#token = :token", ExpressionAttributeNames: { "#token": "token" },
      ExpressionAttributeValues: { ":token": lease.token },
    } });
    // Leave room for attribute-value wire encoding within the service's 4 MiB
    // transaction limit; large collections live in chunks, not transaction rows.
    if (Buffer.byteLength(JSON.stringify(actions)) > 2 * 1024 * 1024) throw new OwnedStoreError("Операция превышает размер атомарной транзакции", 413);
    beforeCommit();
    try {
      await this.raw.send(new TransactWriteCommand({ TransactItems: actions }));
      return result;
    } catch (error) {
      // Never blindly retry an ambiguous transaction. The receipt is written
      // atomically with the manifests, so it remains proof after worker restart.
      let observed: Receipt | undefined;
      try {
        observed = (await this.raw.send(new GetCommand({ TableName: TableName.STATES, Key: { id: receipt.id }, ConsistentRead: true }))).Item;
      } catch {
        throw new OwnedStoreError("Результат сохранения неизвестен. Повторите тот же запрос");
      }
      if (observed?.kind === "owned-receipt" && observed.ownerId === this.owner && observed.requestHash === requestHash) {
        return JSON.parse(await readChunkBundle(this.raw, observed.result)) as T;
      }
      if (observed) throw new OwnedStoreError("Идентификатор операции уже использован", 409);
      if (error instanceof Error && (error.name === "TransactionCanceledException" || error.name === "ConditionalCheckFailedException")) {
        throw new OwnedStoreError("Данные изменились во время сохранения. Повторите запрос", 409);
      }
      throw new OwnedStoreError("Сохранение не подтверждено. Повторите тот же запрос");
    }
  }
}

export async function readOperationResult<T>(raw: ScopedDataClient, owner: string, operationId: string, requestHash: string): Promise<{ found: false } | { found: true; result: T }> {
  const receipt = (await raw.send(new GetCommand({ TableName: TableName.STATES, Key: { id: ownerReceiptId(owner, operationId) }, ConsistentRead: true }))).Item as Receipt | undefined;
  if (!receipt) return { found: false };
  if (receipt.kind !== "owned-receipt" || receipt.ownerId !== owner) throw new OwnedStoreError("Invalid operation receipt");
  if (receipt.requestHash !== requestHash) throw new OwnedStoreError("Идентификатор операции уже использован", 409);
  return { found: true, result: JSON.parse(await readChunkBundle(raw, receipt.result)) as T };
}
