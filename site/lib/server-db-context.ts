/** Node-only adapter. Never import this file from the offline/browser graph. */
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomUUID } from "node:crypto";
import { rawDocClient } from "@/lib/db";
import { installDataRequestScope, type DataRequest, type ScopedDataClient } from "@/lib/db-context";
import { OwnedUnitOfWork, readOperationResult } from "@/lib/owned-store";
import { commitAccountDeletion } from "@/lib/account-deletion";

const scope = new AsyncLocalStorage<OwnedUnitOfWork>();

function canonical(value: unknown): string {
  if (value === undefined) return "null";
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Injectable raw client and operation ID support integration/failure tests. */
export async function executeDataRequest<T>(request: DataRequest, work: () => Promise<T>, options: {
  raw?: ScopedDataClient; operationId?: string;
} = {}): Promise<T> {
  const raw = options.raw ?? rawDocClient;
  const requestHash = createHash("sha256").update(canonical({ owner: request.owner,
    authVersion: request.authVersion, method: request.method, path: request.path, body: request.body })).digest("hex");
  // A sync retry after a worker restart must recover the first committed reply.
  const stableSync = request.method === "PUT" && request.path.split("?")[0] === "/api/state";
  // Authentication also changes cookies outside this data transaction; its
  // handlers must run normally rather than replaying a data-only receipt.
  const suppliedId = request.path.startsWith("/api/auth/") ? undefined : options.operationId ?? request.operationId;
  const operationId = suppliedId ? `${request.authVersion ?? "legacy"}:${suppliedId}`
    : stableSync ? `sync:${requestHash}` : randomUUID();
  const unit = new OwnedUnitOfWork(raw, request.owner, request.account, request.publicTable);
  await unit.initialize();
  if (suppliedId || stableSync) {
    const previous = await readOperationResult<T>(raw, request.owner, operationId, requestHash);
    if (previous.found) return previous.result;
  }
  const result = await scope.run(unit, work);
  // Validation failures must not publish earlier writes from the same handler.
  if (typeof result === "object" && result !== null && "status" in result && Number(result.status) >= 400) return result;
  const committed = request.method === "DELETE" && request.path.split("?")[0] === "/api/auth/account"
    ? await commitAccountDeletion(unit, result, request.lease, request.beforeCommit)
    : await unit.commit(result, operationId, requestHash, request.lease, request.beforeCommit);
  await unit.finishEffects();
  return committed;
}

installDataRequestScope(() => scope.getStore(), executeDataRequest);
