// Health101 demo server. One process: serves the built front end and the JSON API.
//
// Listens on 127.0.0.1 only. Other devices reach it solely through Tailscale Serve
// (tailnet only). Never publish it with Tailscale Funnel or any public tunnel.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll } from "./data.mjs";
import { getProgress, updateProgress, resetProgress } from "./state.mjs";

// Settings come from an untracked .env.local (see .env.example). Real environment wins.
const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trimStart().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

const PORT = Number(process.env.HEALTH101_PORT ?? 5180);
const MODE = process.env.HEALTH101_MODE === "dev" ? "dev" : "demo";
const DIST = fileURLToPath(new URL("../dist/", import.meta.url));

const data = loadAll();
if (data.missingTokens.length) {
  console.error(`Content refers to facts that are not in data/: ${data.missingTokens.join(", ")}`);
  console.error("The UI will show these as 'not on file'. Fix the content or the data before the demo.");
}
const STUDENT_ID = data.config.student.id;

// Framing rules from docs/CANVAS_EMBED.md: no X-Frame-Options, Canvas may frame us.
const BASE_HEADERS = {
  "Content-Security-Policy": "frame-ancestors 'self' https://canvas.instructure.com https://*.instructure.com",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function sendJson(res, status, body) {
  res.writeHead(status, { ...BASE_HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readBody(req, limit = 64 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("Request too large"), { status: 413 });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Body must be JSON"), { status: 400 });
  }
}

async function sendStatic(res, pathname) {
  // "/" and client-side routes such as "/staff" all get the app shell.
  const rel = extname(pathname) ? pathname : "/index.html";
  const file = normalize(join(DIST, rel));
  if (!file.startsWith(DIST)) return sendJson(res, 403, { error: "Forbidden" });
  try {
    const body = await readFile(file);
    const hashed = rel.startsWith("/assets/");
    res.writeHead(200, {
      ...BASE_HEADERS,
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
      "Cache-Control": hashed ? "public, max-age=31536000, immutable" : "no-store",
    });
    res.end(body);
  } catch {
    if (rel === "/index.html") {
      res.writeHead(503, { ...BASE_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Health101 has not been built yet. Run: npm run build");
    }
    sendJson(res, 404, { error: "Not found" });
  }
}

const routes = new Map();
const context = { data, MODE, STUDENT_ID, BASE_HEADERS, sendJson, readBody };

routes.set("GET /api/bootstrap", (req, res) => {
  context.onPageLoad?.(); // lets the Q&A get ready while the student is still reading
  sendJson(res, 200, {
    mode: MODE,
    student: data.config.student,
    courseTitle: data.config.course_title,
    module: data.module,
    planCard: data.planCard,
    missingTokens: data.missingTokens,
    progress: getProgress(STUDENT_ID),
  });
});

routes.set("GET /api/progress", (req, res) => sendJson(res, 200, getProgress(STUDENT_ID)));

routes.set("POST /api/progress", async (req, res) => {
  sendJson(res, 200, updateProgress(STUDENT_ID, await readBody(req)));
});

routes.set("POST /api/reset", (req, res) => sendJson(res, 200, resetProgress(STUDENT_ID)));

// The Q&A routes live in their own file and are added here once it exists.
if (existsSync(fileURLToPath(new URL("./qa.mjs", import.meta.url)))) {
  const { register } = await import("./qa.mjs");
  register(routes, context);
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://local");
  try {
    const handler = routes.get(`${req.method} ${pathname}`);
    if (handler) return await handler(req, res);
    if (pathname.startsWith("/api/")) return sendJson(res, 404, { error: "Not found" });
    if (req.method !== "GET" && req.method !== "HEAD") return sendJson(res, 405, { error: "Method not allowed" });
    await sendStatic(res, pathname);
  } catch (err) {
    console.error(`${req.method} ${pathname} failed: ${err.message}`);
    if (!res.headersSent) sendJson(res, err.status ?? 500, { error: err.status ? err.message : "Server error" });
    else res.end();
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Health101 (${MODE} mode) on http://127.0.0.1:${PORT}/`);
});
