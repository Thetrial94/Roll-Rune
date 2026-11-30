import { existsSync } from "node:fs";
import path from "node:path";

/** Next route payloads are unnecessary in the desktop shell's full-page navigation. */
export function isRoutePayload(file) {
  // Next also puts payloads inside __next.route/nested/__PAGE__.txt directories.
  if (file.split(path.sep).some((part) => part.startsWith("__next."))) return true;
  return file.endsWith(".txt") && existsSync(file.slice(0, -4) + ".html");
}
