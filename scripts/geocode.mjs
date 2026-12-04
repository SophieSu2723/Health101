// Looks up map coordinates for the places in data/resources/cornell-tech-care-locations.json
// and writes them to data/resources/cornell-tech-map.json.
//
//   node scripts/geocode.mjs          look up every place again
//
// The lookup uses OpenStreetMap's Nominatim search, one request per second as its usage policy
// asks. Only the public street addresses of clinics and hospitals are sent. Travel times that
// were added to the map file by hand are kept: this script only replaces coordinates.
//
// Coordinates are for drawing pins. They are marked verified:false: check a pin that looks
// wrong against the address before trusting it.

import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const PLACES_FILE = "data/resources/cornell-tech-care-locations.json";
const MAP_FILE = "data/resources/cornell-tech-map.json";
const GROUPS = ["primary_care", "urgent_care", "emergency", "womens_and_reproductive_health", "pharmacy_near_campus"];
// New York City, roughly. A result outside this box is treated as a miss.
const BOX = { south: 40.55, north: 40.92, west: -74.05, east: -73.75 };

const places = JSON.parse(readFileSync(new URL(PLACES_FILE, ROOT), "utf8"));
const previous = existsSync(new URL(MAP_FILE, ROOT)) ? JSON.parse(readFileSync(new URL(MAP_FILE, ROOT), "utf8")) : { places: [] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// "525 East 68th St (east of York Ave), New York, NY 10065" -> "525 East 68th St"
function streetOf(address) {
  let street = address.split(",")[0];
  const cutAt = [" (", " at ", " between "].map((m) => street.indexOf(m)).filter((i) => i > 0);
  if (cutAt.length) street = street.slice(0, Math.min(...cutAt));
  return street.trim();
}
function areaOf(address) {
  if (address.includes("Astoria")) return "Astoria, Queens, New York, NY";
  if (address.includes("Roosevelt Island") || address.includes("10044")) return "Roosevelt Island, New York, NY";
  return "Manhattan, New York, NY";
}

const ORDINALS = { First: "1st", Second: "2nd", Third: "3rd", Fourth: "4th", Fifth: "5th", Sixth: "6th", Seventh: "7th", Eighth: "8th", Ninth: "9th", Tenth: "10th" };

// Addresses the search cannot place at the building itself. Each one is drawn at a neighbouring
// address on the same block instead, and the entry is marked precision "same block".
const NEARBY = {
  "40 Worth St": { query: "40 Worth Street, Tribeca, New York", note: "Drawn at the building the search returns for 40 Worth Street, which is listed under its Church Street address." },
  "25-20 30th Avenue": { query: "Mount Sinai Queens, 30th Avenue, Astoria", note: "Drawn at Mount Sinai Queens, 25-10 30th Avenue, on the same block." },
  "32-74 Steinway Street": { query: "32-70 Steinway Street, Queens, NY", note: "Drawn at 32-70 Steinway Street, two doors away." },
};

async function search(query) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "3");
  url.searchParams.set("countrycodes", "us");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("q", query);
  const res = await fetch(url, { headers: { "User-Agent": "health-nav-demo/0.1 (one-off address lookup)" } });
  if (!res.ok) throw new Error(`lookup returned ${res.status}`);
  const hits = await res.json();
  await sleep(1100);
  return hits.filter((h) => Number(h.lat) > BOX.south && Number(h.lat) < BOX.north && Number(h.lon) > BOX.west && Number(h.lon) < BOX.east);
}

// A result counts only if it is the building itself: the house number matches, or the place
// was found by its own name. A match on the street alone is a miss.
async function lookup(address, name) {
  const street = streetOf(address).split(" ").map((w) => ORDINALS[w] ?? w).join(" ");
  const number = street.split(" ")[0];
  const area = areaOf(address);
  const tried = [];
  const byAddress = `${street}, ${area}`;
  tried.push(byAddress);
  let hit = (await search(byAddress)).find((h) => h.address?.house_number === number);
  let how = "address";
  if (!hit && name) {
    const byName = `${name.split(",")[0]}, ${street.split(" ").slice(1).join(" ")}, ${area}`;
    tried.push(byName);
    hit = (await search(byName)).find((h) => h.name);
    how = "name";
  }
  if (!hit && NEARBY[streetOf(address)]) {
    const near = NEARBY[streetOf(address)];
    tried.push(near.query);
    hit = (await search(near.query))[0];
    how = "same block";
    if (hit) return { query: near.query, how, note: near.note, lat: Number(Number(hit.lat).toFixed(5)), lon: Number(Number(hit.lon).toFixed(5)), matched: hit.display_name };
  }
  if (!hit) return { query: tried.join(" | "), miss: "no result at that building" };
  return { query: tried[tried.length - 1], how, lat: Number(Number(hit.lat).toFixed(5)), lon: Number(Number(hit.lon).toFixed(5)), matched: hit.display_name };
}

const todo = [];
for (const group of GROUPS) {
  (places[group] ?? []).forEach((p, index) => {
    if (Array.isArray(p.locations)) p.locations.forEach((loc, i) => todo.push({ id: `${group}-${index}-${i}`, group, index, location: i, name: p.name, address: loc.address }));
    else todo.push({ id: `${group}-${index}`, group, index, name: p.name, address: p.address });
  });
}

const out = [];
let misses = 0;
const campus = await lookup(places.campus.address);
console.log(`campus  ${places.campus.address}\n        -> ${campus.miss ?? `${campus.lat}, ${campus.lon}  ${campus.matched}`}`);
for (const t of todo) {
  const r = await lookup(t.address, t.name);
  console.log(`${t.id}  ${t.name}, ${t.address}\n        -> ${r.miss ?? `${r.lat}, ${r.lon}  ${r.matched}`}`);
  if (r.miss) {
    misses += 1;
    continue;
  }
  const kept = previous.places.find((p) => p.id === t.id && p.address === t.address);
  out.push({
    id: t.id,
    group: t.group,
    index: t.index,
    ...(t.location !== undefined ? { location: t.location } : {}),
    name: t.name,
    address: t.address,
    lat: r.lat,
    lon: r.lon,
    geocode_query: r.query,
    precision: r.how === "same block" ? "same block" : "building",
    matched_by: r.how,
    ...(r.note ? { note: r.note } : {}),
    ...(kept?.travel_from_campus ? { travel_from_campus: kept.travel_from_campus } : {}),
  });
}

const today = new Date().toISOString().slice(0, 10);
const file = {
  _readme:
    "Map coordinates for the places in cornell-tech-care-locations.json, so the app can draw them as pins. Written by scripts/geocode.mjs: each address was looked up with OpenStreetMap's Nominatim search, and the result was kept only if it fell inside New York City and matched the building (precision: building), or, for three addresses the search does not know, a neighbouring address on the same block (precision: same block, with a note). name and address are copies from the care locations file, used to check that an entry still matches (the app drops a pin whose name or address no longer matches). Coordinates are for drawing only and are not shown as text. travel_from_campus, where present, was added by hand from the source named beside it. verified:false for everything here: nobody has checked each pin against the address.",
  last_checked: today,
  coordinates_source: { title: "OpenStreetMap Nominatim search", url: "https://nominatim.openstreetmap.org/" },
  verified: false,
  campus: campus.miss ? null : { name: places.campus.name, address: places.campus.address, lat: campus.lat, lon: campus.lon, geocode_query: campus.query },
  places: out,
};
writeFileSync(new URL(MAP_FILE, ROOT), JSON.stringify(file, null, 2) + "\n");
console.log(`\nWrote ${MAP_FILE}: ${out.length} places${misses ? `, ${misses} could not be placed` : ""}.`);
if (misses || campus.miss) process.exitCode = 1;
