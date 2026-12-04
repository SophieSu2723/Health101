// Map background pictures ("tiles") for the in-app map.
//
// The browser asks this server for each tile, and this server fetches it from OpenStreetMap
// once and keeps it in var/tiles/. Reasons:
// - The student's browser never talks to a map company, so no address of this app leaks out.
// - A tile that was shown once keeps working with no internet, which matters in a live demo.
// - Only tiles around New York City at a few zoom levels are served, so this cannot be used
//   as a general download tool. OpenStreetMap's tile policy asks for light use and caching.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const CACHE_DIR = fileURLToPath(new URL("../var/tiles/", import.meta.url));
const UPSTREAM = "https://tile.openstreetmap.org";
export const MIN_ZOOM = 11;
export const MAX_ZOOM = 17;
// New York City with a margin.
const BOX = { south: 40.5, north: 40.95, west: -74.2, east: -73.65 };

const tileX = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const tileY = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

function allowed(z, x, y) {
  if (!Number.isInteger(z) || z < MIN_ZOOM || z > MAX_ZOOM) return false;
  return x >= tileX(BOX.west, z) && x <= tileX(BOX.east, z) && y >= tileY(BOX.north, z) && y <= tileY(BOX.south, z);
}

const inFlight = new Map();

async function loadTile(z, x, y) {
  const file = join(CACHE_DIR, String(z), String(x), `${y}.png`);
  try {
    return await readFile(file);
  } catch {
    // not cached yet
  }
  const key = `${z}/${x}/${y}`;
  if (!inFlight.has(key)) {
    inFlight.set(
      key,
      (async () => {
        const res = await fetch(`${UPSTREAM}/${key}.png`, {
          headers: { "User-Agent": "health-nav-demo/0.1 (local classroom demo, cached tiles)" },
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) throw new Error(`tile server returned ${res.status}`);
        const body = Buffer.from(await res.arrayBuffer());
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, body);
        return body;
      })().finally(() => inFlight.delete(key)),
    );
  }
  return inFlight.get(key);
}

// GET /tiles/{z}/{x}/{y}.png
export async function sendTile(res, pathname, baseHeaders) {
  const m = /^\/tiles\/(\d{1,2})\/(\d{1,7})\/(\d{1,7})\.png$/.exec(pathname);
  const [z, x, y] = m ? m.slice(1).map(Number) : [];
  if (!m || !allowed(z, x, y)) {
    res.writeHead(404, baseHeaders);
    return res.end();
  }
  try {
    const body = await loadTile(z, x, y);
    res.writeHead(200, { ...baseHeaders, "Content-Type": "image/png", "Cache-Control": "public, max-age=604800" });
    res.end(body);
  } catch (err) {
    // The map shows a blank square for this tile. The list of places beside it still works.
    console.error(`Map tile ${z}/${x}/${y} not available: ${err.message}`);
    res.writeHead(502, { ...baseHeaders, "Cache-Control": "no-store" });
    res.end();
  }
}
