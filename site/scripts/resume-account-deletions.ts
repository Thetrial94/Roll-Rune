/** Preview pending deletion jobs. --apply is explicit; never run from checks. */
import { createHash } from "node:crypto";
import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { readRemoteConfig, getRemoteDocClient } from "../lib/db-remote";
import { resumeAccountDeletion } from "../lib/account-deletion";
import { withStateLock } from "../lib/db-lock";
import { TableName } from "../lib/schema";

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== "--apply")) throw new Error("Usage: db:deletions [--apply]");
  const apply = args.includes("--apply");
  const config = readRemoteConfig();
  if (!config) throw new Error("YDB configuration is required; preview never creates tables");
  const raw = getRemoteDocClient(config);
  let cursor: Record<string, unknown> | undefined;
  console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", namespace: config.tablePrefix || "default" }));
  do {
    const page = await raw.send(new ScanCommand({ TableName: TableName.STATES, ConsistentRead: true, ExclusiveStartKey: cursor,
      FilterExpression: "kind = :kind AND #status = :pending",
      ExpressionAttributeNames: { "#status": "status" }, ExpressionAttributeValues: { ":kind": "account-deletion", ":pending": "pending" },
    }));
    for (const job of page.Items ?? []) {
      if (typeof job.ownerId !== "string" || typeof job.id !== "string") throw new Error("Invalid deletion job");
      if (apply) await withStateLock(job.ownerId, (assertLease, lease) => resumeAccountDeletion(raw, job.id, lease, assertLease), raw);
      console.log(JSON.stringify({ ownerHash: createHash("sha256").update(job.ownerId).digest("hex").slice(0, 16),
        progress: job.progress, total: job.total, applied: apply }));
    }
    cursor = page.LastEvaluatedKey;
  } while (cursor && Object.keys(cursor).length);
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Deletion resume failed"); process.exitCode = 1; });
