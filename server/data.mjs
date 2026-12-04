// Loads the plan, care-location and module files, and turns them into "facts" the UI can show.
//
// Rule for this file: it never writes a number, address or phone number of its own.
// Every value it returns is copied from a field in data/, and carries the file and field
// path it came from, so anything on screen can be traced back.

import { readFileSync, readdirSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
export const PLAN_FILE = "data/plans/cornell-shp-2026-27.json";
export const PLACES_FILE = "data/resources/cornell-tech-care-locations.json";
export const COURSE_FILE = "content/course-cornell-tech-shp-2026-27.json";
export const CONFIG_FILE = "config/demo.json";
export const SAMPLE_CHATS_FILE = "content/mobile-sample-chats.json";
export const MAP_FILE = "data/resources/cornell-tech-map.json";
export const BRIDGES_DIR = "data/bridges/";

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, ROOT), "utf8"));
export const readText = (rel) => readFileSync(new URL(rel, ROOT), "utf8");

const usd = (n) => `$${Number(n).toLocaleString("en-US")}`;

function fact(file, path, value, verified, source) {
  return { value: String(value), file, path, verified: verified === true, source: source ?? null };
}

// An address fact also carries what to search for on a map: the place's name and that address,
// both copied from the data. The UI turns it into a Google Maps link.
// When the place has a pin in the map file, the fact also carries that place's id, and the UI
// opens the in-app map first.
function withMap(addressFact, name, placeIds) {
  const placeId = placeIds?.get(`${name}|${addressFact.value}`);
  return { ...addressFact, map: name ? `${name}, ${addressFact.value}` : addressFact.value, ...(placeId ? { placeId } : {}) };
}

// Straight-line distance between two points, in miles. Worked out from the coordinates in the
// map file, rounded to one decimal. It is not a travel distance.
function milesBetween(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(3958.8 * 2 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

// The places that can be drawn on a map: every entry of the map file that still matches a place
// in the care locations file by name and address. Names, addresses, phones, hours and walk-in
// notes are copied from the care locations file. Coordinates and looked-up travel times come
// from the map file.
export function buildMap(places, mapData) {
  if (!mapData?.campus || !Array.isArray(mapData.places)) return null;
  const campus = { name: places.campus?.name ?? mapData.campus.name, address: places.campus?.address ?? mapData.campus.address, lat: mapData.campus.lat, lon: mapData.campus.lon };
  const list = [];
  for (const m of mapData.places) {
    const item = places[m.group]?.[m.index];
    const office = m.location === undefined ? item : item?.locations?.[m.location];
    if (!item || !office || item.name !== m.name || office.address !== m.address) continue;
    if (typeof m.lat !== "number" || typeof m.lon !== "number") continue;
    const str = (v) => (typeof v === "string" && v ? v : null);
    const looked = str(m.travel_from_campus?.text);
    list.push({
      id: m.id,
      group: m.group,
      index: m.index,
      ...(m.location === undefined ? {} : { location: m.location }),
      name: item.name,
      address: office.address,
      mapQuery: `${item.name}, ${office.address}`,
      lat: m.lat,
      lon: m.lon,
      phone: str(item.phone),
      nearest: item.nearest === true,
      // Minutes from campus: looked up for the map file, or the travel note Cornell Tech gives.
      travel: looked ?? str(office.travel),
      directions: looked ? str(office.travel) : null,
      hours: str(item.hours),
      walkIn: str(item.walk_in),
      miles: milesBetween(campus, m),
    });
  }
  return { campus, places: list, travelNote: mapData.travel_note ?? null };
}

export const placeIdIndex = (map) => new Map((map?.places ?? []).map((p) => [`${p.name}|${p.address}`, p.id]));

// Names used in the module content for phone lines that have no id in the data file.
const ANYTIME_ALIASES = {
  cornell_health_247: (line) => line.name.startsWith("Cornell Health 24/7"),
  emergency: (line) => line.phone === "911",
};

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export function createResolver(plan, places, placeIds) {
  const sourceTitle = (key) => plan.sources?.[key]?.title ?? null;
  const placesSource = places.source?.title ?? null;

  function resolve(expr) {
    let m;

    // urgent_care[0].name, emergency[nearest].address : a place from the care locations file
    if ((m = /^(\w+)\[(\d+|nearest)\]\.(\w+)$/.exec(expr))) {
      const [, group, sel, field] = m;
      const list = places[group];
      if (!Array.isArray(list)) return null;
      const idx = sel === "nearest" ? list.findIndex((x) => x.nearest === true) : Number(sel);
      const item = list[idx];
      if (!item || typeof item[field] !== "string") return null;
      const f = fact(PLACES_FILE, `${group}[${idx}].${field}`, item[field], item.verified, placesSource);
      return field === "address" ? withMap(f, item.name, placeIds) : f;
    }

    // primary_care[0].locations[0].address : one office of a provider that has several
    if ((m = /^(\w+)\[(\d+)\]\.locations\[(\d+)\]\.(\w+)$/.exec(expr))) {
      const [, group, idx, loc, field] = m;
      const item = places[group]?.[Number(idx)];
      const office = item?.locations?.[Number(loc)];
      if (!office || typeof office[field] !== "string") return null;
      const f = fact(PLACES_FILE, `${group}[${idx}].locations[${loc}].${field}`, office[field], item.verified, placesSource);
      return field === "address" ? withMap(f, item.name, placeIds) : f;
    }

    // plan.name, plan.year, plan.administrator : which plan this is
    if ((m = /^plan\.(name|year|administrator)$/.exec(expr))) {
      if (m[1] === "administrator") {
        const a = plan.administrator;
        return a?.value ? fact(PLAN_FILE, "administrator.value", a.value, a.verified, sourceTitle(a.source)) : null;
      }
      const key = m[1] === "name" ? "plan_name" : "plan_year";
      return typeof plan[key] === "string" ? { ...fact(PLAN_FILE, key, plan[key], true, null), definition: true } : null;
    }

    // campus.name : the campus the care locations file is about
    if (expr === "campus.name") {
      const c = places.campus;
      return typeof c?.name === "string" ? { ...fact(PLACES_FILE, "campus.name", c.name, c.verified, placesSource), definition: true } : null;
    }

    // deductible.definition, out_of_pocket_limit.definition : the plan file's own wording
    if ((m = /^(deductible|out_of_pocket_limit)\.definition$/.exec(expr))) {
      const item = plan[m[1]];
      if (typeof item?.definition !== "string") return null;
      return { ...fact(PLAN_FILE, `${m[1]}.definition`, item.definition, true, null), definition: true };
    }

    // anytime.cornell_health_247.phone : an always-open phone line
    if ((m = /^anytime\.(\w+)\.(\w+)$/.exec(expr))) {
      const match = ANYTIME_ALIASES[m[1]];
      const idx = match ? places.anytime_phone_lines.findIndex(match) : -1;
      const item = places.anytime_phone_lines[idx];
      if (!item || typeof item[m[2]] !== "string") return null;
      return fact(PLACES_FILE, `anytime_phone_lines[${idx}].${m[2]}`, item[m[2]], item.verified, placesSource);
    }

    // glossary.copay : a plain-language definition (wording, not a plan figure)
    if ((m = /^glossary\.(\w+)$/.exec(expr))) {
      const idx = plan.glossary.findIndex((g) => norm(g.term) === m[1]);
      if (idx < 0) return null;
      return { ...fact(PLAN_FILE, `glossary[${idx}].plain`, plan.glossary[idx].plain, true, null), definition: true };
    }

    // contacts.student_health_benefits.phone
    if ((m = /^contacts\.(\w+)\.(\w+)$/.exec(expr))) {
      const idx = plan.contacts.findIndex((c) => c.id === m[1]);
      const item = plan.contacts[idx];
      if (!item || typeof item[m[2]] !== "string") return null;
      return fact(PLAN_FILE, `contacts[${idx}].${m[2]}`, item[m[2]], item.verified, sourceTitle(item.source));
    }

    // deductible.in_network, out_of_pocket_limit.in_network : yearly amounts for one person
    if ((m = /^(deductible|out_of_pocket_limit)\.(in_network|out_of_network)$/.exec(expr))) {
      const item = plan[m[1]];
      const amount = item?.[m[2]]?.individual_usd;
      if (typeof amount !== "number") return null;
      return fact(PLAN_FILE, `${m[1]}.${m[2]}.individual_usd`, usd(amount), item.verified, sourceTitle(item.source));
    }

    // urgent_care.in_network, emergency_room.notes : what a service costs, and the plan's note on it
    if ((m = /^(\w+)\.(in_network|out_of_network|notes)$/.exec(expr))) {
      const idx = plan.cost_sharing.findIndex((c) => c.id === m[1]);
      const item = plan.cost_sharing[idx];
      if (!item || typeof item[m[2]] !== "string" || !item[m[2]]) return null;
      return fact(PLAN_FILE, `cost_sharing[${idx}].${m[2]}`, item[m[2]], item.verified, sourceTitle(item.source));
    }

    return null;
  }

  // "Costs {{urgent_care.in_network}}." -> ["Costs ", {fact}, "."]
  function render(template, missing = []) {
    const parts = [];
    let last = 0;
    for (const m of template.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)) {
      if (m.index > last) parts.push(template.slice(last, m.index));
      const f = resolve(m[1]);
      if (f) parts.push(f);
      else {
        missing.push(m[1]);
        parts.push({ missing: m[1] });
      }
      last = m.index + m[0].length;
    }
    if (last < template.length) parts.push(template.slice(last));
    return parts;
  }

  return { resolve, render };
}

const SKIP_KEYS = new Set(["_readme", "id", "type", "kind", "variant", "visual", "group", "select", "bridge", "columns", "correct_index", "estimated_minutes"]);

// Home-context notes: one file per home country in data/bridges/. Each line says how care works
// around campus instead of how it works at home, in English and in that country's language.
// What leaves this function, and so what can reach the screen:
// - the country's name and language, for the two choices on the Welcome page only;
// - the note lines themselves, with their {{tokens}} filled from data/ like course content.
// The file's notes on where each home-country fact came from (a_side_fact, a_source, note) stay
// in the file. A line the file marks verified: false is left out.
export function loadBridges(render, missing) {
  let files = [];
  try {
    files = readdirSync(new URL(BRIDGES_DIR, ROOT)).filter((f) => f.endsWith(".json")).sort();
  } catch {
    return []; // no folder, no notes: the course works without them
  }
  const bridges = [];
  for (const f of files) {
    try {
      const b = readJson(BRIDGES_DIR + f);
      const own = String(b.language ?? "").split("-")[0]; // "zh-CN" -> the lines are under "zh"
      if (!b.country_code || !b.country || !own || !Array.isArray(b.contrasts)) throw new Error("country_code, country, language or contrasts is missing");
      const notes = {};
      for (const c of b.contrasts) {
        if (c.verified !== true || typeof c.id !== "string" || typeof c.en !== "string") continue;
        notes[c.id] = { en: render(c.en, missing), ...(typeof c[own] === "string" ? { own: render(c[own], missing) } : {}) };
      }
      bridges.push({
        code: b.country_code,
        country: b.country,
        language: b.language,
        languageLabel: b.language_label ?? b.language,
        nativeReviewed: b.native_review?.done === true,
        file: BRIDGES_DIR + f,
        notes,
      });
    } catch (err) {
      console.error(`Home-context notes: ${BRIDGES_DIR}${f} was not loaded (${err.message}).`);
    }
  }
  return bridges;
}

// ---- The course in other languages ----
// A translation sits beside the course file, with the language before ".json", for example
// course-....zh-CN.json. It is a full copy of the course in that language. It must keep the
// English course's shape and its {{tokens}}, so no plan fact can be dropped, swapped or typed in.
const TOKEN = /\{\{([^}]+)\}\}/g;
const tokensIn = (text) => [...text.matchAll(TOKEN)].map((m) => m[1].trim());
const numbersIn = (text) => text.replace(TOKEN, " ").match(/\d+/g) ?? [];
const TRANSLATION_ONLY_KEYS = new Set(["_readme", "language", "language_label", "translated_from", "native_review"]);
// A definition token stands for an English sentence in data/. A translation may write that
// sentence in its own language instead of using the token.
const isDefinition = (token) => token.startsWith("glossary.") || token.endsWith(".definition");

// Everything that makes a translation unsafe to show, as a list of plain sentences. Empty = fine.
export function compareCourses(english, translated) {
  const problems = [];
  const walk = (a, b, path, key) => {
    if (typeof a === "string") {
      if (typeof b !== "string" || !b.trim()) return problems.push(`${path}: the text is missing`);
      if (SKIP_KEYS.has(key) && key !== "columns") {
        if (a !== b) problems.push(`${path}: must stay "${a}"`);
        return;
      }
      const has = tokensIn(b);
      for (const t of tokensIn(a)) if (!isDefinition(t) && !has.includes(t)) problems.push(`${path}: {{${t}}} from the English text is missing`);
      const typed = b.replace(TOKEN, " ");
      if (/[$%]/.test(typed)) problems.push(`${path}: a "$" or "%" is typed in. Plan figures must be {{tokens}}`);
      const allowed = numbersIn(a);
      for (const n of numbersIn(b)) if (!allowed.includes(n)) problems.push(`${path}: the number ${n} is typed in and is not in the English text`);
      return;
    }
    if (Array.isArray(a)) {
      if (!Array.isArray(b) || a.length !== b.length) return problems.push(`${path}: should have ${a.length} items`);
      a.forEach((x, i) => walk(x, b[i], `${path}[${i}]`, key));
      return;
    }
    if (a && typeof a === "object") {
      if (!b || typeof b !== "object" || Array.isArray(b)) return problems.push(`${path}: is missing`);
      for (const k of Object.keys(a)) {
        if (k === "_readme") continue;
        const at = path ? `${path}.${k}` : k;
        if (!(k in b)) problems.push(`${at}: is missing`);
        else walk(a[k], b[k], at, k);
      }
      for (const k of Object.keys(b)) {
        if (!(k in a) && !(path === "" && TRANSLATION_ONLY_KEYS.has(k))) problems.push(`${path ? `${path}.${k}` : k}: is not in the English course`);
      }
      return;
    }
    if (a !== b) problems.push(`${path}: must stay ${JSON.stringify(a)}`);
  };
  walk(english, translated, "", "");
  return problems;
}

export function loadCourseTranslations(courseRaw, render, missing) {
  const dir = COURSE_FILE.slice(0, COURSE_FILE.lastIndexOf("/") + 1);
  const stem = COURSE_FILE.slice(dir.length, -".json".length);
  let files = [];
  try {
    files = readdirSync(new URL(dir, ROOT)).filter((f) => f.startsWith(`${stem}.`) && f.endsWith(".json") && f !== `${stem}.json`).sort();
  } catch {
    return [];
  }
  return files.map((f) => {
    const file = dir + f;
    try {
      const raw = readJson(file);
      if (typeof raw.language !== "string" || !raw.language) throw new Error("language is missing");
      const { language, language_label, translated_from, native_review, ...body } = raw;
      return {
        language,
        languageLabel: language_label ?? language,
        nativeReviewed: native_review?.done === true,
        file,
        problems: compareCourses(courseRaw, raw),
        course: renderDeep(body, render, missing),
      };
    } catch (err) {
      return { language: null, languageLabel: f, nativeReviewed: false, file, problems: [`the file could not be read (${err.message})`], course: null };
    }
  });
}

function renderDeep(node, render, missing) {
  if (typeof node === "string") return render(node, missing);
  if (Array.isArray(node)) return node.map((x) => renderDeep(x, render, missing));
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node).map(([k, v]) => [k, SKIP_KEYS.has(k) ? v : renderDeep(v, render, missing)]),
    );
  }
  return node;
}

function buildPlanCard(plan, places, placeIds) {
  const src = (key) => plan.sources?.[key]?.title ?? null;
  const placesSource = places.source?.title ?? null;

  const cost = (id) => {
    const idx = plan.cost_sharing.findIndex((c) => c.id === id);
    const c = plan.cost_sharing[idx];
    if (!c) return { id, missing: true };
    const base = `cost_sharing[${idx}]`;
    return {
      id,
      service: c.service,
      inNetwork: fact(PLAN_FILE, `${base}.in_network`, c.in_network, c.verified, src(c.source)),
      outOfNetwork: fact(PLAN_FILE, `${base}.out_of_network`, c.out_of_network, c.verified, src(c.source)),
      notes: c.notes ? fact(PLAN_FILE, `${base}.notes`, c.notes, c.verified, src(c.source)) : null,
    };
  };

  const place = (group, idx) => {
    const p = places[group][idx];
    const base = `${group}[${idx}]`;
    const f = (field) =>
      typeof p[field] === "string" ? fact(PLACES_FILE, `${base}.${field}`, p[field], p.verified, placesSource) : null;
    return {
      name: f("name"),
      address: f("address") ? withMap(f("address"), p.name, placeIds) : null,
      phone: f("phone"),
      travel: f("travel"),
      note: f("note"),
      tip: f("tip"),
      locations: Array.isArray(p.locations)
        ? p.locations.map((loc, i) => ({
            address: withMap(fact(PLACES_FILE, `${base}.locations[${i}].address`, loc.address, p.verified, placesSource), p.name, placeIds),
            travel: loc.travel
              ? fact(PLACES_FILE, `${base}.locations[${i}].travel`, loc.travel, p.verified, placesSource)
              : null,
          }))
        : null,
    };
  };

  const d = plan.deductible;
  const o = plan.out_of_pocket_limit;
  const line = (match) => {
    const idx = places.anytime_phone_lines.findIndex(match);
    const l = places.anytime_phone_lines[idx];
    if (!l) return null;
    const base = `anytime_phone_lines[${idx}]`;
    return {
      name: l.name,
      // 911 carries no verified flag in the data file and needs none.
      phone: fact(PLACES_FILE, `${base}.phone`, l.phone, l.phone === "911" ? true : l.verified, placesSource),
      useFor: l.use_for,
    };
  };
  const contact = (id) => {
    const idx = plan.contacts.findIndex((c) => c.id === id);
    const c = plan.contacts[idx];
    if (!c) return null;
    const base = `contacts[${idx}]`;
    const f = (field) =>
      typeof c[field] === "string" ? fact(PLAN_FILE, `${base}.${field}`, c[field], c.verified, src(c.source)) : null;
    return { id, name: c.name, phone: f("phone"), email: f("email"), hours: f("hours"), website: f("website"), useFor: c.use_for };
  };

  const nearestEr = places.emergency.findIndex((e) => e.nearest === true);
  const usedSources = [...new Set(plan.cost_sharing.map((c) => c.source))]
    .map((key) => plan.sources[key])
    .filter((s) => s?.url)
    .map((s) => ({ title: s.title, url: s.url }));

  return {
    planName: plan.plan_name,
    planType: plan.plan_type,
    planYear: plan.plan_year,
    school: plan.school,
    campus: plan.campus,
    administrator: fact(PLAN_FILE, "administrator.value", plan.administrator.value, plan.administrator.verified, src(plan.administrator.source)),
    costs: ["primary_care", "specialist", "urgent_care", "emergency_room", "ambulance", "mental_health_outpatient", "diagnostic_test", "rx_generic"].map(cost),
    deductible: {
      definition: d.definition,
      inNetwork: fact(PLAN_FILE, "deductible.in_network.individual_usd", usd(d.in_network.individual_usd), d.verified, src(d.source)),
      outOfNetwork: fact(PLAN_FILE, "deductible.out_of_network.individual_usd", usd(d.out_of_network.individual_usd), d.verified, src(d.source)),
      notSubject: d.not_subject_to_deductible,
    },
    outOfPocketLimit: {
      definition: o.definition,
      inNetwork: fact(PLAN_FILE, "out_of_pocket_limit.in_network.individual_usd", usd(o.in_network.individual_usd), o.verified, src(o.source)),
    },
    referral: fact(
      PLAN_FILE,
      "referral_required_for_specialists.value",
      plan.referral_required_for_specialists.value ? "Referral required" : "No referral needed",
      plan.referral_required_for_specialists.verified,
      src(plan.referral_required_for_specialists.source),
    ),
    campusNote: places.campus_note,
    urgentCare: places.urgent_care.map((_, i) => place("urgent_care", i)),
    emergency: nearestEr >= 0 ? place("emergency", nearestEr) : null,
    primaryCare: place("primary_care", 0),
    phones: {
      emergency: line((l) => l.phone === "911"),
      anytime: line((l) => l.name.startsWith("Cornell Health 24/7")),
      benefits: contact("student_health_benefits"),
      network: contact("aetna_provider_line"),
    },
    glossary: plan.glossary,
    sources: [...usedSources, ...(places.source?.url ? [{ title: places.source.title, url: places.source.url }] : [])],
  };
}

export function loadAll() {
  const plan = readJson(PLAN_FILE);
  const places = readJson(PLACES_FILE);
  const courseRaw = readJson(COURSE_FILE);
  const config = readJson(CONFIG_FILE);
  // The map file is optional: without it the app still works, and addresses open Google Maps.
  let map = null;
  try {
    map = buildMap(places, readJson(MAP_FILE));
  } catch (err) {
    console.error(`No map pins: ${MAP_FILE} could not be read (${err.message}).`);
  }
  const placeIds = placeIdIndex(map);
  const { resolve, render } = createResolver(plan, places, placeIds);
  const missing = [];
  const course = renderDeep(courseRaw, render, missing);
  // Example conversations for the mobile app's chat list, filled from data/ the same way.
  const sampleChats = renderDeep(readJson(SAMPLE_CHATS_FILE).chats, render, missing);
  const bridges = loadBridges(render, missing);
  const translations = loadCourseTranslations(courseRaw, render, missing);
  return {
    plan,
    places,
    config,
    course,
    courseRaw,
    sampleChats,
    bridges,
    translations,
    planCard: buildPlanCard(plan, places, placeIds),
    map,
    missingTokens: missing,
    resolve,
  };
}
