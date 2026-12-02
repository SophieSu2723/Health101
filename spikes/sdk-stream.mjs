// M0 spike A: call the Claude Agent SDK with the Claude plan login and stream text back.
//
// Usage:
//   node spikes/sdk-stream.mjs                    cold start, default model
//   node spikes/sdk-stream.mjs --mode warm        pre-warm the process, then ask
//   node spikes/sdk-stream.mjs --mode session     one process, two questions in a row
//   node spikes/sdk-stream.mjs --model haiku      pick a model alias or full id
//
// It refuses to run if an Anthropic API key is in the environment, because the demo
// must draw on the signed-in Claude plan and nothing else.

import { readFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { query, startup } from "@anthropic-ai/claude-agent-sdk";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const mode = arg("mode", "cold");
const model = arg("model", undefined);
const quiet = args.includes("--quiet");

for (const key of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"]) {
  if (process.env[key]) {
    console.error(`${key} is set. Unset it and run again. This demo must use the Claude plan login.`);
    process.exit(2);
  }
}

// The child process gets a clean environment: nothing Anthropic- or Claude-specific is
// inherited from whatever shell (or Claude Code session) started this script.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/i.test(k)),
);

const root = new URL("../", import.meta.url);
const plan = await readFile(new URL("data/plans/cornell-shp-2026-27.json", root), "utf8");
const places = await readFile(new URL("data/resources/cornell-tech-care-locations.json", root), "utf8");

// Realistic size on purpose: the real Q&A prompt will carry both data files whole,
// so time to first token here should match what the app will see.
const systemPrompt = [
  "You are Health101, a plan and navigation assistant for Cornell Tech students on the Cornell Student Health Plan.",
  "Answer only from the two JSON documents below. If they do not contain the answer, say you do not have it.",
  "Do not diagnose or give treatment advice. Keep answers under 80 words. No em dashes.",
  "<plan>", plan, "</plan>",
  "<care_locations>", places, "</care_locations>",
].join("\n");

const options = {
  systemPrompt,
  model,
  tools: [],                 // no built-in tools: text only
  mcpServers: {},
  strictMcpConfig: true,     // ignore every MCP server configured on this machine
  settingSources: [],        // do not load user or project settings, CLAUDE.md or memory
  skills: [],                // no skills listed to the model
  plugins: [],
  persistSession: false,     // no transcript written to disk
  includePartialMessages: true,
  thinking: { type: "disabled" },
  maxTurns: 1,
  env,
  cwd: process.cwd(),
  stderr: (line) => { if (args.includes("--debug")) process.stderr.write(line); },
};

const ms = (a, b) => `${Math.round(b - a)} ms`;

async function consume(stream, t0, label) {
  let tInit, tFirst, text = "";
  for await (const m of stream) {
    if (m.type === "system" && m.subtype === "init") {
      tInit = performance.now();
      console.log(
        `[${label}] init after ${ms(t0, tInit)}: model=${m.model} apiKeySource=${m.apiKeySource} ` +
        `cli=${m.claude_code_version} tools=${m.tools.length} mcp=${m.mcp_servers.length} ` +
        `skills=${m.skills?.length ?? "?"} plugins=${m.plugins?.length ?? "?"}`,
      );
    } else if (m.type === "stream_event") {
      const e = m.event;
      if (e.type === "content_block_delta" && e.delta.type === "text_delta") {
        if (tFirst === undefined) {
          tFirst = performance.now();
          console.log(`[${label}] FIRST TOKEN after ${ms(t0, tFirst)}`);
        }
        text += e.delta.text;
        if (!quiet) process.stdout.write(e.delta.text);
      }
    } else if (m.type === "result") {
      const tDone = performance.now();
      if (!quiet) process.stdout.write("\n");
      console.log(
        `[${label}] done after ${ms(t0, tDone)}: subtype=${m.subtype} turns=${m.num_turns} ` +
        `chars=${text.length} in=${m.usage?.input_tokens} cache_read=${m.usage?.cache_read_input_tokens} ` +
        `cache_write=${m.usage?.cache_creation_input_tokens} out=${m.usage?.output_tokens}`,
      );
      if (m.subtype !== "success") console.log(`[${label}] result detail: ${JSON.stringify(m).slice(0, 600)}`);
      return { first: tFirst === undefined ? null : tFirst - t0, total: tDone - t0, text };
    }
  }
  return { first: null, total: performance.now() - t0, text };
}

const Q1 = "How much does an ambulance cost?";
const Q2 = "I twisted my ankle. Where should I go and what will it cost?";

if (mode === "cold") {
  const t0 = performance.now();
  await consume(query({ prompt: Q1, options }), t0, "cold");
} else if (mode === "warm") {
  const tW = performance.now();
  const warm = await startup({ options });
  console.log(`[warm] startup() resolved after ${ms(tW, performance.now())} (this happens before the student asks)`);
  const t0 = performance.now();
  await consume(warm.query(Q1), t0, "warm");
} else if (mode === "session") {
  // One long-lived process. Each question is pushed in when the previous answer is done.
  const turnOptions = { ...options, maxTurns: undefined };
  let release;
  const gate = () => new Promise((r) => { release = r; });
  const stamps = [];
  async function* questions() {
    for (const q of [Q1, Q2]) {
      const wait = gate();
      stamps.push(performance.now());
      yield { type: "user", message: { role: "user", content: q }, parent_tool_use_id: null };
      await wait;
    }
  }
  const tStart = performance.now();
  const stream = query({ prompt: questions(), options: turnOptions });
  const it = stream[Symbol.asyncIterator]();
  const once = { [Symbol.asyncIterator]: () => ({ next: () => it.next() }) };
  for (let i = 0; i < 2; i++) {
    // consume() returns at each "result" message; the shared iterator keeps the stream open
    await consume(once, i === 0 ? tStart : stamps[i] ?? performance.now(), `session q${i + 1}`);
    const next = performance.now();
    release();
    await new Promise((r) => setTimeout(r, 0));
    stamps[i + 1] = stamps[i + 1] ?? next;
  }
  await it.return?.();
} else {
  console.error(`unknown --mode ${mode}`);
  process.exit(2);
}
process.exit(0);
