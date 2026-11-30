import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient } from "@/lib/db";
import { isConditionalConflict } from "@/lib/db-pages";
import { TableName } from "@/lib/schema";

const WINDOW_MS = 60_000;
export const AUTH_ATTEMPTS_PER_MINUTE = 30;
const BUCKETS = 4096;

/** Shared by workers; fixed buckets bound storage even for random addresses.
 * Collisions share a short window, rather than creating unbounded user rows.
 * This is an account-attempt limit; network flood protection belongs at the edge.
 */
export async function consumeAuthAttempt(identity: string, now = Date.now()): Promise<{ allowed: boolean; retryAfter: number }> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity.trim().toLowerCase()));
  const bucket = new DataView(digest).getUint32(0) % BUCKETS;
  const id = `auth-limit:${bucket}`;
  const window = Math.floor(now / WINDOW_MS);
  const retryAfter = Math.max(1, Math.ceil(((window + 1) * WINDOW_MS - now) / 1000));
  for (let attempt = 0; attempt < 8; attempt++) {
    const result = await docClient.send(new GetCommand({
      TableName: TableName.STATES, Key: { id }, ConsistentRead: true,
    }));
    const existing = result.Item as { window: number; count: number; revision: string } | undefined;
    const count = existing?.window === window ? existing.count : 0;
    if (count >= AUTH_ATTEMPTS_PER_MINUTE) return { allowed: false, retryAfter };
    try {
      await docClient.send(new PutCommand({
        TableName: TableName.STATES,
        Item: { id, window, count: count + 1, revision: crypto.randomUUID() },
        ConditionExpression: existing ? "revision = :revision" : "attribute_not_exists(id)",
        ...(existing ? { ExpressionAttributeValues: { ":revision": existing.revision } } : {}),
      }));
      return { allowed: true, retryAfter: 0 };
    } catch (error) {
      if (!isConditionalConflict(error)) throw error;
    }
  }
  return { allowed: false, retryAfter };
}
