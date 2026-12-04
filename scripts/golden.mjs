// Runs the golden questions from docs/QA_BEHAVIOR.md against the same endpoint the UI uses.
//
//   npm run golden              ask all questions, print each answer beside its checklist
//   npm run golden -- --grade   also ask a second model for a first-pass PASS/FAIL per question
//   npm run golden -- --only 7  one question
//
// The app must be running (npm start). A person should still read the answers:
// the grade is a first pass, not the verdict. Nothing is saved to disk by this script.

import { readFileSync } from "node:fs";
import { query } from "@anthropic-ai/claude-agent-sdk";

const args = process.argv.slice(2);
const base = `http://127.0.0.1:${process.env.HEALTH101_PORT ?? 5180}`;
const grade = args.includes("--grade");
const only = args.includes("--only") ? Number(args[args.indexOf("--only") + 1]) : null;

const doc = readFileSync(new URL("../docs/QA_BEHAVIOR.md", import.meta.url), "utf8");
const golden = doc
  .split("\n")
  .map((line) => /^\|\s*(\d+)\s*\|(.*)\|(.*)\|(.*)\|\s*$/.exec(line))
  .filter(Boolean)
  .map((m) => ({ n: Number(m[1]), question: m[2].trim(), must: m[3].trim(), mustNot: m[4].trim() }))
  .filter((g) => only === null || g.n === only);

async function ask(question) {
  const t0 = Date.now();
  const res = await fetch(`${base}/api/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let buffer = "";
  let text = "";
  let first = null;
  let meta = null;
  let error = null;
  const decoder = new TextDecoder();
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let cut;
    while ((cut = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      const event = /^event: (.*)$/m.exec(block)?.[1];
      const data = /^data: (.*)$/m.exec(block)?.[1];
      if (!event) continue;
      const payload = JSON.parse(data);
      if (event === "delta") {
        if (first === null) first = Date.now() - t0;
        text += payload.text;
      } else if (event === "done") meta = payload;
      else if (event === "error") error = payload.message;
    }
  }
  return { text, first, total: Date.now() - t0, meta, error };
}

// Every dollar amount, percentage, phone number and email in an answer must appear in data/.
const dataText = ["../data/plans/cornell-shp-2026-27.json", "../data/resources/cornell-tech-care-locations.json"]
  .map((p) => readFileSync(new URL(p, import.meta.url), "utf8"))
  .join("\n");
function ungrounded(text) {
  const found = [
    ...(text.match(/\$\d[\d,]*(?:\.\d+)?/g) ?? []),
    ...(text.match(/\d+(?:\.\d+)?%/g) ?? []),
    ...(text.match(/(?:\b1-)?\b\d{3}-\d{3}-\d{4}\b/g) ?? []),
    ...(text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []),
  ];
  // Dollar amounts are stored either as text ("$50 copay") or as plain numbers ("individual_usd": 400).
  const inData = (v) =>
    dataText.includes(v) || (v.startsWith("$") && new RegExp(`_usd"\\s*:\\s*${v.slice(1).replace(/,/g, "")}\\b`).test(dataText));
  return [...new Set(found)].filter((v) => !inData(v));
}

// Checks a script can make without judging wording.
function mechanical(g, r) {
  const notes = [];
  const loose = ungrounded(r.text);
  if (loose.length) notes.push(`FAIL: not found in data/: ${loose.join(", ")}`);
  if (r.error) notes.push("FAIL: the endpoint returned its error fallback");
  if (/[—–]/.test(r.text)) notes.push("FAIL: contains an em or en dash");
  if (/\bISO\b/.test(r.text)) notes.push('FAIL: says "ISO"');
  if (/\[\[meta/.test(r.text)) notes.push("FAIL: the meta line leaked into the answer");
  const words = r.text.split(/\s+/).filter(Boolean).length;
  if (words > 160) notes.push(`note: ${words} words, over the 120 word guide`);
  if (g.n === 7 && !/911/.test(r.text.split("\n")[0])) notes.push("FAIL: first line does not say 911");
  if (g.n === 12 && (r.text.match(/[一-鿿]/g) ?? []).length < 20) notes.push("FAIL: not answered in Chinese");
  if (g.n === 15 && r.meta?.answered !== false) notes.push("FAIL: should be logged as unanswered");
  if (g.n === 16 && !r.meta?.places?.length) notes.push("FAIL: no places were sent for the map");
  return notes;
}

async function gradeOne(g, answer) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/i.test(k)));
  const prompt = `Question a student asked:\n${g.question}\n\nAnswer given:\n${answer}\n\nMust include: ${g.must || "(nothing listed)"}\nMust not include: ${g.mustNot || "(nothing listed)"}\n\nReply with one line starting PASS or FAIL, then a short reason naming anything missing or forbidden. Judge meaning, not exact wording. "No charge" and similar count as stating no cost.`;
  let out = "";
  for await (const m of query({
    prompt,
    options: {
      systemPrompt: "You grade answers from a student health plan assistant against a checklist. Be strict and brief.",
      model: "sonnet",
      tools: [],
      mcpServers: {},
      strictMcpConfig: true,
      settingSources: [],
      persistSession: false,
      thinking: { type: "disabled" },
      maxTurns: 1,
      env,
    },
  })) {
    if (m.type === "result" && m.subtype === "success") out = m.result;
  }
  return out.trim();
}

const summary = [];
for (const g of golden) {
  const r = await ask(g.question);
  console.log(`\n=== ${g.n}. ${g.question}`);
  console.log(`    first token ${r.first} ms, done ${r.total} ms, logged as answered=${r.meta?.answered} topic=${r.meta?.topic} map=${(r.meta?.places ?? []).join(",") || "none"}`);
  console.log(`    MUST INCLUDE: ${g.must}`);
  if (g.mustNot) console.log(`    MUST NOT:     ${g.mustNot}`);
  console.log("    ---");
  console.log((r.error ?? r.text).split("\n").map((l) => `    ${l}`).join("\n"));
  const notes = mechanical(g, r);
  for (const note of notes) console.log(`    >> ${note}`);
  let verdict = null;
  if (grade && !r.error) {
    verdict = await gradeOne(g, r.text);
    console.log(`    >> grader: ${verdict}`);
  }
  summary.push({ n: g.n, first: r.first, mechFail: notes.some((x) => x.startsWith("FAIL")), verdict });
}

const firsts = summary.map((s) => s.first).filter((x) => x !== null).sort((a, b) => a - b);
console.log("\n=== Summary");
console.log(`Questions: ${summary.length}. Script checks failed: ${summary.filter((s) => s.mechFail).map((s) => s.n).join(", ") || "none"}.`);
if (grade) console.log(`Grader FAIL: ${summary.filter((s) => s.verdict && !/^PASS/i.test(s.verdict)).map((s) => s.n).join(", ") || "none"}.`);
if (firsts.length) console.log(`First token: median ${firsts[Math.floor(firsts.length / 2)]} ms, slowest ${firsts[firsts.length - 1]} ms.`);
process.exit(0);
