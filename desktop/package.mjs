import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const ignoredFiles = [
  /^\/(?:dist|parts|update|tests|node_modules)(?:\/|$)/,
  /^\/(?:smoke[^/]*|dbg)\.js$/,
  /^\/(?:sync-web|package)\.mjs$/,
  /^\/(?:README\.md|package-lock\.json|\.gitignore)$/,
  /\.zip(?:\.\d+)?$/,
];

/** Packager overwrites its output; reject symlinked output directories first. */
export function outputDirectory(platform, desktopRoot = here) {
  if (platform !== "win32" && platform !== "linux") throw new Error("Unsupported platform");
  const root = fs.realpathSync(desktopRoot);
  const dist = path.resolve(desktopRoot, "dist");
  const target = path.join(dist, `RollAndRune-${platform}-x64`);
  for (const candidate of [dist, target]) {
    const resolved = fs.existsSync(candidate) ? fs.realpathSync(candidate) : candidate;
    const relative = path.relative(root, resolved);
    if (!relative || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      throw new Error("Packaging output must stay inside desktop/dist");
    }
    if (fs.existsSync(candidate) && fs.lstatSync(candidate).isSymbolicLink()) {
      throw new Error("Packaging output must not be a symbolic link");
    }
  }
  return dist;
}

export async function packageDesktop(platform) {
  const out = outputDirectory(platform);
  const metadata = JSON.parse(fs.readFileSync(path.join(here, "package.json"), "utf8"));
  const { packager } = await import("@electron/packager");
  await import("./sync-web.mjs");
  const results = await packager({
    dir: here, name: "RollAndRune", platform, arch: "x64", out,
    overwrite: true, asar: true, prune: true,
    appVersion: metadata.version,
    ...(platform === "win32" ? { icon: path.join(here, "build", "icon.ico") } : {}),
    ignore: ignoredFiles,
  });
  for (const output of results) console.log(`Packaged: ${output}`);
  return results;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await packageDesktop(process.argv[2] || process.platform);
}
