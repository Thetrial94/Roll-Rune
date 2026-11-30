"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");

function isAppUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "app:" && url.hostname === "roll-and-rune" &&
      !url.port && !url.username && !url.password;
  } catch {
    return false;
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

async function isFile(file) {
  try { return (await fs.stat(file)).isFile(); } catch { return false; }
}

/** Resolve routes without blocking the Electron main process on disk reads. */
async function appResponse(root, request) {
  if (!isAppUrl(request.url)) return new Response("Forbidden", { status: 403 });
  const method = request.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }
  let rel;
  try {
    rel = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+|\/+$/g, "") || "index";
  } catch {
    return new Response("Invalid path", { status: 400 });
  }
  const base = path.resolve(root);
  const candidates = [rel, `${rel}.html`, path.join(rel, "index.html")];
  for (const candidate of candidates) {
    const full = path.resolve(base, candidate);
    if (!full.startsWith(base + path.sep) || !(await isFile(full))) continue;
    return new Response(method === "HEAD" ? null : await fs.readFile(full), {
      headers: { "content-type": MIME[path.extname(full).toLowerCase()] || "application/octet-stream" },
    });
  }
  const fallback = path.join(base, "404.html");
  return new Response(method === "HEAD" ? null :
    await isFile(fallback) ? await fs.readFile(fallback) : "Не найдено", {
    status: 404, headers: { "content-type": "text/html; charset=utf-8" },
  });
}

module.exports = { appResponse, isAppUrl };
