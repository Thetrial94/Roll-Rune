// Статический сервер, имитирующий раздачу assets в Android WebView:
// /path -> path, path.html, path/index.html
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = process.argv[2] || "/home/claude/work/site/out";
const PORT = process.env.PORT || 8099;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".webp": "image/webp",
};

function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath.split("?")[0]);
  if (p.endsWith("/")) p = p.slice(0, -1);
  if (p === "") p = "/index";
  const candidates = [
    path.join(ROOT, p),
    path.join(ROOT, p + ".html"),
    path.join(ROOT, p, "index.html"),
  ];
  for (const c of candidates) {
    try {
      const st = fs.statSync(c);
      if (st.isFile()) return c;
    } catch {}
  }
  return path.join(ROOT, "404.html");
}

http
  .createServer((req, res) => {
    const file = resolveFile(req.url);
    const ext = path.extname(file);
    try {
      const data = fs.readFileSync(file);
      res.writeHead(file.endsWith("404.html") ? 404 : 200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  })
  .listen(PORT, () => console.log("serving on " + PORT));
