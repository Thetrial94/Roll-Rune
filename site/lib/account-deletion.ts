/** Durable, resumable physical cleanup after one atomic account-removal fence.
 * Shared content-addressed chunks are retained for the separate GC policy.
 */
import { randomUUID } from "node:crypto";
import { GetCommand, ScanCommand, TransactWriteCommand, type TransactWriteCommandInput } from "@aws-sdk/lib-dynamodb";
import { DataStoreError, type ScopedDataClient } from "@/lib/db-context";
import { OwnedUnitOfWork, readChunkBundle, stageChunkBundle, type ChunkBundle } from "@/lib/owned-store";
import { TableName } from "@/lib/schema";

type Row = Record<string, unknown> & { id: string };
interface CleanupKey { table: string; id: string }
export interface AccountDeletionJob extends Row {
  kind: "account-deletion"; ownerId: string; status: "pending" | "complete";
  progress: number; total: number; plan?: ChunkBundle; createdAt: string;
}
type Action = NonNullable<TransactWriteCommandInput["TransactItems"]>[number];
const CLEANUP_TABLES = new Set<string>([TableName.CHARACTERS, TableName.INVENTORY, TableName.NOTES,
  TableName.CHANGE_LOGS, TableName.EQUIPMENT, TableName.CHARACTER_HISTORY, TableName.STATES, TableName.TABLES]);
const retryError = () => new DataStoreError("Удаление аккаунта ещё не завершено. Повторите удаление для продолжения", 503);

async function get(raw: ScopedDataClient, table: string, id: string): Promise<Row | undefined> {
  return (await raw.send(new GetCommand({ TableName: table, Key: { id }, ConsistentRead: true }))).Item;
}
async function scan(raw: ScopedDataClient, table: string, owner?: string): Promise<Row[]> {
  const rows: Row[] = [];
  let cursor: Record<string, unknown> | undefined;
  do {
    const page = await raw.send(new ScanCommand({ TableName: table, ConsistentRead: true, ExclusiveStartKey: cursor,
      ...(owner ? { FilterExpression: "userId = :owner", ExpressionAttributeValues: { ":owner": owner } } : {}),
    }));
    rows.push(...(page.Items ?? []));
    cursor = page.LastEvaluatedKey;
  } while (cursor && Object.keys(cursor).length);
  return rows;
}

/** Includes superseded legacy records, not just current canonical membership. */
async function cleanupPlan(raw: ScopedDataClient, owner: string): Promise<CleanupKey[]> {
  const keys = new Map<string, CleanupKey>();
  const add = (table: string, id: string) => keys.set(JSON.stringify([table, id]), { table, id });
  const characters = await scan(raw, TableName.CHARACTERS, owner);
  const characterIds = new Set(characters.map(row => row.id));
  for (const row of characters) add(TableName.CHARACTERS, row.id);
  for (const table of [TableName.INVENTORY, TableName.NOTES, TableName.STATES]) {
    for (const row of await scan(raw, table, owner)) add(table, row.id);
  }
  for (const row of await scan(raw, TableName.CHANGE_LOGS)) {
    if (row.userId === owner || characterIds.has(String(row.characterId))) add(TableName.CHANGE_LOGS, row.id);
  }
  for (const row of await scan(raw, TableName.TABLES, owner)) {
    // Keep the invitation reserved until its old moves are gone, even when
    // this pair crosses a cleanup batch boundary. A new owner must never
    // inherit old moves or have their new moves deleted by this old job.
    add(TableName.TABLES, `${row.id}#moves`);
    add(TableName.TABLES, row.id);
  }
  add(TableName.EQUIPMENT, owner);
  add(TableName.CHARACTER_HISTORY, owner);
  return [...keys.values()];
}

export async function readAccountDeletionJob(raw: ScopedDataClient, id: string): Promise<AccountDeletionJob> {
  const job = await get(raw, TableName.STATES, id) as AccountDeletionJob | undefined;
  if (!job || job.kind !== "account-deletion" || typeof job.ownerId !== "string" ||
      !["pending", "complete"].includes(job.status) || !Number.isSafeInteger(job.progress) ||
      !Number.isSafeInteger(job.total) || job.progress < 0 || job.progress > job.total) {
    throw new DataStoreError("Некорректное задание удаления аккаунта");
  }
  return job;
}

/** Idempotent batches are checkpointed in the same transaction as their deletes.
 * A lost response is resolved by reading that checkpoint; no blind retries. */
export async function resumeAccountDeletion(raw: ScopedDataClient, jobId: string,
  lease?: { id: string; token: string }, beforeCommit: () => void = () => {}): Promise<void> {
  let job = await readAccountDeletionJob(raw, jobId);
  if (job.status === "complete") return;
  if (!job.plan) throw new DataStoreError("План удаления отсутствует");
  const plan: CleanupKey[] = JSON.parse(await readChunkBundle(raw, job.plan));
  if (!Array.isArray(plan) || plan.length !== job.total || plan.some(key => !key || typeof key.id !== "string" || !CLEANUP_TABLES.has(key.table))) {
    throw new DataStoreError("Некорректный план удаления");
  }
  const fence: Action[] = lease ? [{ ConditionCheck: { TableName: TableName.STATES, Key: { id: lease.id },
    ConditionExpression: "#token = :token", ExpressionAttributeNames: { "#token": "token" }, ExpressionAttributeValues: { ":token": lease.token },
  } }] : [];
  while (job.progress < job.total) {
    const end = Math.min(job.progress + 22, job.total);
    const actions: Action[] = plan.slice(job.progress, end).map(key => ({ Delete: { TableName: key.table, Key: { id: key.id } } }));
    actions.push({ Update: { TableName: TableName.STATES, Key: { id: job.id },
      UpdateExpression: "SET progress = :next", ConditionExpression: "progress = :old AND #status = :pending",
      ExpressionAttributeNames: { "#status": "status" }, ExpressionAttributeValues: { ":next": end, ":old": job.progress, ":pending": "pending" },
    } }, { ConditionCheck: { TableName: TableName.USERS, Key: { id: job.ownerId },
      ConditionExpression: "deletionPending = :job", ExpressionAttributeValues: { ":job": job.id },
    } }, ...fence);
    beforeCommit();
    try { await raw.send(new TransactWriteCommand({ TransactItems: actions })); }
    catch {
      let observed: AccountDeletionJob;
      try { observed = await readAccountDeletionJob(raw, job.id); } catch { throw retryError(); }
      if (observed.progress < end && observed.status !== "complete") throw retryError();
      if (observed.status === "complete") return;
      job = observed;
      continue;
    }
    job = { ...job, progress: end };
  }
  beforeCommit();
  try {
    await raw.send(new TransactWriteCommand({ TransactItems: [
      { Delete: { TableName: TableName.USERS, Key: { id: job.ownerId },
        ConditionExpression: "deletionPending = :job", ExpressionAttributeValues: { ":job": job.id } } },
      { Update: { TableName: TableName.STATES, Key: { id: job.id },
        UpdateExpression: "SET #status = :complete, completedAt = :at REMOVE #plan",
        ConditionExpression: "progress = :total AND #status = :pending",
        ExpressionAttributeNames: { "#status": "status", "#plan": "plan" },
        ExpressionAttributeValues: { ":complete": "complete", ":pending": "pending", ":total": job.total, ":at": new Date().toISOString() },
      } }, ...fence,
    ] }));
  } catch {
    let observed: AccountDeletionJob;
    try { observed = await readAccountDeletionJob(raw, job.id); } catch { throw retryError(); }
    if (observed.status !== "complete") throw retryError();
  }
}

export async function commitAccountDeletion<T>(unit: OwnedUnitOfWork, result: T,
  lease?: { id: string; token: string }, beforeCommit: () => void = () => {}): Promise<T> {
  const user = await get(unit.raw, TableName.USERS, unit.owner);
  if (!user) return result;
  let jobId = typeof user.deletionPending === "string" ? user.deletionPending : undefined;
  if (!jobId) {
    const plan = await cleanupPlan(unit.raw, unit.owner);
    jobId = `account-deletion:${unit.owner}:${randomUUID()}`;
    const job: AccountDeletionJob = { id: jobId, kind: "account-deletion", ownerId: unit.owner,
      status: "pending", progress: 0, total: plan.length,
      plan: await stageChunkBundle(unit.raw, JSON.stringify(plan)), createdAt: new Date().toISOString() };
    await unit.prepareAccountDeletion(job, typeof user.authVersion === "string" ? user.authVersion : undefined);
    await unit.commit({ pending: true }, jobId, jobId, lease, beforeCommit);
  }
  try { await resumeAccountDeletion(unit.raw, jobId, lease, beforeCommit); }
  catch (error) { if (error instanceof DataStoreError) throw error; throw retryError(); }
  return result;
}
