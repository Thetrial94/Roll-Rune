import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { cp, readdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serverBuildInfo } from "./record-server-build.mjs";

export const site = fileURLToPath(new URL("../", import.meta.url));
const standalone = path.join(site, ".next", "standalone");
let prepared;
export async function prepareStandalone() {
  let built;
  try { built = JSON.parse(await readFile(path.join(standalone, "rnr-build.json"), "utf8")); }
  catch { throw new Error("Run npm run build:server before verification (build provenance is missing)"); }
  const current = await serverBuildInfo();
  if (built.isolation !== current.isolation || built.sourceHash !== current.sourceHash) {
    throw new Error("Run npm run build:server before verification (server sources changed)");
  }
  // Next copies env files into standalone and loads them again at runtime.
  // Deleting inherited process.env entries alone would not isolate a test.
  if ((await readdir(standalone)).some(name => /^\.env(?:\.|$)/.test(name))) {
    throw new Error("Refusing test startup: standalone contains environment files. Build a clean bundle without .env files.");
  }
  return prepared ??= (async () => {
    await cp(path.join(site, ".next", "static"), path.join(standalone, ".next", "static"), { recursive: true });
    await cp(path.join(site, "public"), path.join(standalone, "public"), { recursive: true });
  })();
}

/** Local process only. Remote-backed tests must use an explicit isolated table namespace.
 * @template T
 * @param {(base: string, output: () => string) => Promise<T>} work
 * @param {Record<string, string> | null} remote
 */
export async function withStandaloneServer(work, remote = null) {
  await prepareStandalone();
  if ((await readdir(standalone)).some(name => /^\.env(?:\.|$)/.test(name))) throw new Error("Refusing test startup: standalone contains environment files");
  if (remote && !/^rnr_verify_[a-z0-9_]+_$/.test(remote.YDB_TABLE_PREFIX ?? "")) throw new Error("An isolated verification namespace is required");
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  const base = `http://127.0.0.1:${port}`;
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^(YDB_|S3_|POSTBOX_|YANDEX_)/.test(key)) delete env[key];
  Object.assign(env, {
    NODE_ENV: "production", PORT: String(port), HOSTNAME: "127.0.0.1", ALLOW_IN_MEMORY_DB: remote ? "" : "1",
    JWT_SECRET: randomBytes(32).toString("hex"), APP_URL: base, MAIL_FROM: "", ...remote,
  });
  const child = spawn(process.execPath, ["server.js"], { cwd: standalone, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  let launchError;
  child.on("error", error => { launchError = error; });
  for (const stream of [child.stdout, child.stderr]) stream.on("data", bytes => { output = (output + bytes.toString()).slice(-8000); });
  try {
    const deadline = Date.now() + 90_000;
    let ready = false;
    while (Date.now() < deadline) {
      if (launchError) throw launchError;
      if (child.exitCode !== null) throw new Error(`Local server exited (${child.exitCode})`);
      try { ready = (await fetch(base + "/login", { signal: AbortSignal.timeout(2000) })).ok; } catch { /* wait for startup */ }
      if (ready) break;
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    if (!ready) throw new Error("Local standalone server did not start within 90 seconds");
    return await work(base, () => output);
  } finally {
    if (child.exitCode === null && child.pid) {
      const stopped = once(child, "exit");
      child.kill();
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      try { await stopped; } finally { clearTimeout(timer); }
    }
  }
}
