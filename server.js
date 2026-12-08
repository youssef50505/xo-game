#!/usr/bin/env node
/* Zero-dependency static server for the production build.
   Usage: PORT=8080 node server.js   (health check: GET /healthz) */
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".woff2": "font/woff2"
};

// Files that must never be served, even though they sit in the repository.
const BLOCKED = new Set([".git", "node_modules", "test", ".github", "Dockerfile", ".dockerignore", "package.json", "package-lock.json", "server.js"]);

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const clean = path.normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(ROOT, clean);
  if (!full.startsWith(ROOT)) return null;
  const rel = path.relative(ROOT, full);
  if (rel && BLOCKED.has(rel.split(path.sep)[0])) return null;
  return full;
}

function send(res, status, body, headers) {
  res.writeHead(status, Object.assign({
    "Content-Type": "text/plain; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin"
  }, headers || {}));
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method Not Allowed", { Allow: "GET, HEAD" });
    return;
  }
  if (req.url === "/healthz") {
    send(res, 200, JSON.stringify({ status: "ok", uptime: Math.round(process.uptime()) }), { "Content-Type": "application/json" });
    return;
  }

  let file = safePath(req.url === "/" ? "/index.html" : req.url);
  if (!file) { send(res, 403, "Forbidden"); return; }

  fs.stat(file, (err, stat) => {
    if (!err && stat.isDirectory()) file = path.join(file, "index.html");
    fs.readFile(file, (readErr, data) => {
      if (readErr) { send(res, 404, "Not Found"); return; }
      const ext = path.extname(file).toLowerCase();
      const cache = ext === ".html" ? "no-cache" : "public, max-age=3600";
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Content-Length": data.length,
        "Cache-Control": cache,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin"
      });
      if (req.method === "HEAD") res.end(); else res.end(data);
    });
  });
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`xo-game listening on http://${HOST}:${PORT}\n`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
