/*
 * Local server that server-renders car pages, the homepage, the fleet page,
 * and the French URLs the same way the Vercel functions do.
 * Usage: node scripts/car-ssr-server.mjs
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { renderCarRequest } = require("../lib/car-render.js");
const { renderPageRequest, frenchRedirect } = require("../lib/page-render.js");

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8"
};

function isCarRequest(url) {
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  if (pathname === "/car/view") return true;
  const parts = pathname.split("/").filter(Boolean);
  return parts[0] === "car" && parts.length === 2 && parts[1] !== "view";
}

function isPageRequest(url) {
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  return pathname === "/" || pathname === "/car" || pathname === "/fr" || pathname.indexOf("/fr/") === 0;
}

function safeFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const resolved = path.normalize(path.join(ROOT, decoded));
  if (!resolved.startsWith(ROOT)) return null;
  return resolved;
}

function sendFile(res, filePath) {
  fs.readFile(filePath, function (err, data) {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const type = TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

async function sendRendered(req, res, result) {
  const headers = Object.assign({ "Content-Type": "text/html; charset=utf-8" }, result.headers || {});
  res.writeHead(result.status, headers);
  res.end(req.method === "HEAD" ? "" : result.html);
}

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, "http://" + (req.headers.host || "localhost"));
  const redirect = frenchRedirect(url);
  if (redirect) {
    res.writeHead(301, { Location: redirect });
    res.end();
    return;
  }

  if (isPageRequest(url)) {
    try {
      if (!url.searchParams.get("path")) url.searchParams.set("path", url.pathname);
      await sendRendered(req, res, await renderPageRequest(url));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Page render failed");
    }
    return;
  }

  if (isCarRequest(url)) {
    try {
      await sendRendered(req, res, await renderCarRequest(url));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Car render failed");
    }
    return;
  }

  let filePath = safeFile(url.pathname);
  if (!filePath) {
    res.writeHead(400);
    res.end("Bad request");
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  } else if (!path.extname(filePath) && fs.existsSync(filePath + path.sep + "index.html")) {
    filePath = path.join(filePath, "index.html");
  } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + ".html")) {
    filePath = filePath + ".html";
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const notFound = path.join(ROOT, "404", "index.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(fs.readFileSync(notFound));
    return;
  }
  sendFile(res, filePath);
});

server.listen(PORT, function () {
  console.log("JK Car SSR server on http://localhost:" + PORT);
});
