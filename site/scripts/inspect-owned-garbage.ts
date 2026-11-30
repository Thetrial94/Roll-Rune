/** Read-only inventory of immutable chunks. Never deletes data: old readers and
 * uncertain transaction retries may still refer to formerly current chunks.
 * An age threshold is informative, not proof that deleting a chunk is safe.
 */
import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { readRemoteConfig, getRemoteDocClient } from "../lib/db-remote";
import { TableName } from "../lib/schema";

async function main() {
  if (process.argv.length > 2) throw new Error("This command is read-only and accepts no apply/delete flags");
  const config = readRemoteConfig();
  if (!config) throw new Error("YDB configuration is required; inspection never creates tables");
  const raw = getRemoteDocClient(config);
  const referenced = new Set<string>();
  const chunks: { id: string; bytes: number; createdAt: string }[] = [];
  let manifests = 0, receipts = 0, cursor: Record<string, unknown> | undefined;
  do {
    const page = await raw.send(new ScanCommand({ TableName: TableName.STATES, ConsistentRead: true,
      ProjectionExpression: "id, #format, kind, chunks, #result, #data, createdAt, #plan",
      ExpressionAttributeNames: { "#format": "format", "#result": "result", "#data": "data", "#plan": "plan" }, ExclusiveStartKey: cursor }));
    for (const row of page.Items ?? []) {
      const bundle = row.format === "owned-v1" ? row : row.kind === "owned-receipt" ? row.result
        : row.kind === "account-deletion" ? row.plan : undefined;
      if (row.format === "owned-v1") manifests++;
      if (row.kind === "owned-receipt") receipts++;
      for (const ref of bundle?.chunks ?? []) if (typeof ref.id === "string") referenced.add(ref.id);
      if (row.kind === "owned-chunk") chunks.push({ id: row.id, bytes: typeof row.data === "string" ? Buffer.byteLength(row.data, "base64") : 0, createdAt: row.createdAt });
    }
    cursor = page.LastEvaluatedKey;
  } while (cursor && Object.keys(cursor).length);
  const unreferenced = chunks.filter(chunk => !referenced.has(chunk.id));
  const old = unreferenced.filter(chunk => Number.isFinite(Date.parse(chunk.createdAt)) && Date.parse(chunk.createdAt) < Date.now() - 7 * 86400_000);
  console.log(JSON.stringify({ mode: "dry-run", manifests, receipts, chunks: chunks.length,
    unreferencedChunks: unreferenced.length, unreferencedBytes: unreferenced.reduce((sum, c) => sum + c.bytes, 0),
    unreferencedOlderThan7Days: old.length, deletions: 0,
    note: "Concurrent publications and pinned readers can change reachability; this report is not deletion authorization." }, null, 2));
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Inspection failed"); process.exitCode = 1; });
