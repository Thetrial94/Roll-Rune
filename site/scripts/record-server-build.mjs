import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
// Test fixtures must not run a stale server lacking namespace isolation.
export async function serverBuildInfo() {
  const hash = createHash("sha256");
  const names = ["next.config.ts", "tsconfig.json", "package.json", "package-lock.json", "postcss.config.mjs", "raceFeatsByRace.ts", "public/version.json"];
  async function collect(directory) {
    for (const entry of await readdir(path.join(root, directory), { withFileTypes: true })) {
      const name = `${directory}/${entry.name}`;
      if (entry.isDirectory()) await collect(name);
      else if (/\.(?:tsx?|jsx?|mjs|json|css)$/.test(entry.name) && !/\.(?:test|spec)\./.test(entry.name)) names.push(name);
    }
  }
  for (const directory of ["app", "lib", "components"]) await collect(directory);
  for (const name of names.sort()) {
    const bytes = await readFile(path.join(root, name));
    hash.update(name).update("\0").update(String(bytes.length)).update("\0").update(bytes);
  }
  return { isolation: 2, sourceHash: hash.digest("hex") };
}

async function main() {
  await writeFile(path.join(root, ".next", "standalone", "rnr-build.json"), JSON.stringify(await serverBuildInfo()) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
