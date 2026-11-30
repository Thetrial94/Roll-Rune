/** Browser-safe hooks. The Node request adapter installs AsyncLocalStorage. */
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ScopedDataClient {
  send(command: any): Promise<any>;
  deferAfterCommit?(work: () => Promise<void>): void;
}
export interface AccountFence { id: string; authVersion?: string; matchAuthVersion: boolean; allowPending?: boolean }
export interface DataRequest {
  owner: string;
  authVersion?: string;
  method: string;
  path: string;
  body: unknown;
  operationId?: string;
  lease?: { id: string; token: string };
  beforeCommit?: () => void;
  account?: AccountFence;
  publicTable?: string;
}
export class DataStoreError extends Error {
  constructor(message: string, readonly status: number = 503) { super(message); }
}
let currentClient: () => ScopedDataClient | undefined = () => undefined;
let requestRunner: (<T>(request: DataRequest, work: () => Promise<T>) => Promise<T>) | undefined;

export function installDataRequestScope(
  getter: () => ScopedDataClient | undefined,
  runner: <T>(request: DataRequest, work: () => Promise<T>) => Promise<T>,
): void {
  currentClient = getter;
  requestRunner = runner;
}
export function getScopedDataClient(): ScopedDataClient | undefined { return currentClient(); }
export function runDataRequest<T>(request: DataRequest, work: () => Promise<T>): Promise<T> {
  return requestRunner ? requestRunner(request, work) : work();
}
/** External effects must not run while their database changes are only staged. */
export async function afterDataCommit(work: () => Promise<void>): Promise<void> {
  const client = getScopedDataClient();
  if (client?.deferAfterCommit) client.deferAfterCommit(work);
  else await work();
}
