/** Preview is read-only. Apply is explicit and atomically migrates one owner at a time.
 * Run against a staging namespace first: npm run db:migrate -- --owner ID [--apply].
 * No auto-bootstrap and no deletion of legacy rows or old chunks.
 */
import { createHash, randomUUID } from "node:crypto";
import { GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { readRemoteConfig, getRemoteDocClient } from "../lib/db-remote";
import { OWNED_TABLES, OwnedUnitOfWork } from "../lib/owned-store";
import { withStateLock } from "../lib/db-lock";
import { TableName } from "../lib/schema";

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const ownerIndex = args.indexOf("--owner");
  const owner = ownerIndex >= 0 ? args[ownerIndex + 1] : undefined;
  const allowed = args.filter((_, i) => ownerIndex < 0 || (i !== ownerIndex && i !== ownerIndex + 1));
  if ((ownerIndex >= 0 && (!owner || owner.startsWith("--"))) || allowed.some(arg => arg !== "--apply")) {
    throw new Error("Usage: db:migrate [--owner ID] [--apply]");
  }
  const config = readRemoteConfig();
  if (!config) throw new Error("YDB configuration is required; preview never creates tables");
  const raw = getRemoteDocClient(config);
  const owners: string[] = owner ? [owner] : [];
  if (!owner) {
    let cursor: Record<string, unknown> | undefined;
    do {
      const page = await raw.send(new ScanCommand({ TableName: TableName.USERS,
        ConsistentRead: true, ProjectionExpression: "id", ExclusiveStartKey: cursor }));
      for (const row of page.Items ?? []) if (typeof row.id === "string") owners.push(row.id);
      cursor = page.LastEvaluatedKey;
    } while (cursor && Object.keys(cursor).length);
  }
  console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", owners: owners.length, namespace: config.tablePrefix || "default" }));
  for (const id of owners) {
    const migrate = async (beforeCommit: () => void, lease?: { id: string; token: string }) => {
      const user = (await raw.send(new GetCommand({ TableName: TableName.USERS, Key: { id }, ConsistentRead: true }))).Item;
      if (!user || user.deletionPending) throw new Error("Owner is missing or pending deletion; migration refused");
      const unit = new OwnedUnitOfWork(raw, id);
      await unit.initialize();
      const collections = [];
      for (const table of OWNED_TABLES) collections.push({ table, ...await unit.migrate(table) });
      if (apply) await unit.commit({ migrated: true }, `migration:${randomUUID()}`, "owned-v1-migration", lease, beforeCommit);
      console.log(JSON.stringify({ ownerHash: createHash("sha256").update(id).digest("hex").slice(0, 16), collections, applied: apply }));
    };
    if (apply) await withStateLock(id, migrate, raw);
    else await migrate(() => {});
  }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Migration failed"); process.exitCode = 1; });
