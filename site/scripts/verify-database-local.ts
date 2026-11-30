import assert from "node:assert/strict";
import { spawn, execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { DynamoDBClient, ListTablesCommand } from "@aws-sdk/client-dynamodb";
import { verifyCloud } from "./verify-cloud";

const site = fileURLToPath(new URL("../", import.meta.url));
const directory = path.resolve(process.env.RNR_DYNAMODB_HOME || path.join(site, ".verify-tools", "dynamodb-3.3.2"));
const jar = path.join(directory, "DynamoDBLocal.jar");
const expectedHash = "667cde09f96f4785cede4d107d8066011e5eeceb5dd4566ea8c74c0d378fe919";
const expectedJarHash = "67ed9662164dc9765ff3abca1c2f6f4edb5f6a92269812450215a679bdc71620";
const exec = promisify(execFile);

async function prepare() {
  try { await access(jar); return; } catch { /* install into a local generated folder */ }
  if (process.env.RNR_DYNAMODB_HOME) throw new Error("RNR_DYNAMODB_HOME does not contain DynamoDBLocal.jar");
  await mkdir(directory, { recursive: true });
  const response = await fetch("https://d1ni2b6xgvw0s0.cloudfront.net/v2.x/dynamodb_local_latest.zip", { signal: AbortSignal.timeout(120_000) });
  assert.ok(response.ok, "DynamoDB Local download failed");
  const archive = Buffer.from(await response.arrayBuffer());
  assert.equal(createHash("sha256").update(archive).digest("hex"), expectedHash, "DynamoDB download changed; review and update the pinned checksum");
  const zip = path.join(directory, "runtime.zip");
  await writeFile(zip, archive);
  if (process.platform === "win32") {
    const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
    await exec("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `Expand-Archive -LiteralPath ${quote(zip)} -DestinationPath ${quote(directory)} -Force`], { windowsHide: true });
  } else await exec("unzip", ["-q", "-o", zip, "-d", directory]);
}

async function main() {
  await prepare();
  assert.equal(createHash("sha256").update(await readFile(jar)).digest("hex"), expectedJarHash,
    "DynamoDB Local JAR must match the pinned official 3.3.2 runtime");
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^(YDB_|S3_|POSTBOX_|YANDEX_)/.test(key)) delete env[key];
  for (const key of ["_JAVA_OPTIONS", "JAVA_TOOL_OPTIONS", "JDK_JAVA_OPTIONS"]) delete env[key];
  const child = spawn(process.env.RNR_JAVA || "java", ["-Xms64m", "-Xmx512m", `-Djava.library.path=${path.join(directory, "DynamoDBLocal_lib")}`, "-jar", jar, "-inMemory", "-sharedDb", "-port", String(port), "-disableTelemetry"], { cwd: directory, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let launchError: Error | undefined;
  child.on("error", error => { launchError = error; });
  let output = "";
  child.stdout.on("data", bytes => { output = (output + bytes.toString()).slice(-4000); });
  child.stderr.on("data", bytes => { output = (output + bytes.toString()).slice(-4000); });
  const config = { YDB_ENDPOINT: `http://127.0.0.1:${port}`, YDB_ACCESS_KEY_ID: "localtest", YDB_SECRET_ACCESS_KEY: "localtest", YDB_REGION: "us-east-1" };
  const probeClient = new DynamoDBClient({ endpoint: config.YDB_ENDPOINT, region: config.YDB_REGION, credentials: { accessKeyId: config.YDB_ACCESS_KEY_ID, secretAccessKey: config.YDB_SECRET_ACCESS_KEY }, maxAttempts: 1 });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      if (launchError) throw launchError;
      if (child.exitCode !== null) throw new Error(`Local database exited: ${output}`);
      try { await probeClient.send(new ListTablesCommand({ Limit: 1 }), { abortSignal: AbortSignal.timeout(1000) }); ready = true; break; }
      catch { await new Promise(resolve => setTimeout(resolve, 500)); }
    }
    assert.ok(ready, "DynamoDB Local did not start");
    console.log(JSON.stringify(await verifyCloud(config, "run"), null, 2));
  } finally {
    probeClient.destroy();
    if (child.exitCode === null && child.pid) {
      const stopped = once(child, "exit");
      child.kill();
      const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
      try { await stopped; } finally { clearTimeout(timer); }
    }
  }
}

main().catch(error => { console.error(error instanceof Error ? error.message : "Local integration failed"); process.exitCode = 1; });
