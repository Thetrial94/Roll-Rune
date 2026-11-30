import { rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);

// Resolve each generated directory against this script, independent of cwd.
for (const name of ["public/updates/", "out/"]) {
  await rm(new URL(`../${name}`, import.meta.url), { recursive: true, force: true });
}

const build = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "build"], {
  cwd: site,
  env: { ...process.env, OUTPUT_MODE: "export" },
  stdio: "inherit",
});
build.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
build.on("exit", (code) => { process.exitCode = code ?? 1; });
