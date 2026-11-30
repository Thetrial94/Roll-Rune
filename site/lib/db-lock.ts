import { PutCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/db";
import { isConditionalConflict } from "@/lib/db-pages";
import { TableName } from "@/lib/schema";
import type { ScopedDataClient } from "@/lib/db-context";

// Longer than the deployed container's 30-second request timeout. The lease
// also recovers after a worker dies, without requiring a schema migration.
const LEASE_MS = 120_000;
export class StateBusyError extends Error {}

export async function withStateLock<T>(userId: string, work: (assertLease: () => void, lease: { id: string; token: string }) => Promise<T>, client: ScopedDataClient = docClient): Promise<T> {
  const id = `sync-lock:${userId}`;
  const token = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + LEASE_MS;
  try {
    await client.send(new PutCommand({
      TableName: TableName.STATES,
      Item: { id, token, expiresAt },
      ConditionExpression: "attribute_not_exists(id) OR #expires < :now",
      ExpressionAttributeNames: { "#expires": "expiresAt" },
      ExpressionAttributeValues: { ":now": now },
    }));
  } catch (error) {
    if (isConditionalConflict(error)) throw new StateBusyError("Синхронизация уже выполняется. Повторите запрос");
    throw error;
  }
  const assertLease = () => {
    // Stop issuing writes before expiry; do not allow a slow worker to carry
    // on writing after another request has acquired an expired lease.
    if (Date.now() >= expiresAt - 30_000) throw new StateBusyError("Синхронизация заняла слишком много времени. Повторите запрос");
  };
  try {
    return await work(assertLease, { id, token });
  } finally {
    try {
      await client.send(new DeleteCommand({
        TableName: TableName.STATES, Key: { id },
        ConditionExpression: "#token = :token",
        ExpressionAttributeNames: { "#token": "token" },
        ExpressionAttributeValues: { ":token": token },
      }));
    } catch (error) {
      // An expired lease may already belong to another request.
      if (!isConditionalConflict(error)) throw error;
    }
  }
}
