// One command for demo day:  npm run demo
//
//   1. builds the front end
//   2. makes sure Tailscale Serve (tailnet only) points at the app, without touching any other entry
//   3. asks Windows not to sleep while the demo runs
//   4. starts the app and waits until the Q&A has answered a test call
//
//   npm run demo -- --restart    stop a copy that is already running, then start
//   npm run demo -- --no-build   skip the build
//
// This script never turns on Tailscale Funnel and refuses to start if Funnel is on for the app's port.

import { execFile, spawn } from "node:child_process";
import { createServer } from "node:net";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../server/env.mjs";

const run = promisify(execFile);
const args = process.argv.slice(2);
const root = fileURLToPath(new URL("..", import.meta.url));
process.chdir(root);
loadEnv();

const PORT = Number(process.env.HEALTH101_PORT ?? 5180);
const SERVE_PORT = process.env.HEALTH101_SERVE_PORT ?? "8443";
const local = `http://127.0.0.1:${PORT}`;
const target = `http://127.0.0.1:${PORT}`;
const say = (line = "") => console.log(line);
const stop = (line) => {
  console.error(`\n${line}\n`);
  process.exit(1);
};

async function health() {
  try {
    const res = await fetch(`${local}/api/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const portFree = () =>
  new Promise((resolve) => {
    const probe = createServer();
    probe.once("error", () => resolve(false));
    probe.listen(PORT, "127.0.0.1", () => probe.close(() => resolve(true)));
  });

// --- 1. Is something already on the port? -------------------------------------------------
if (!(await portFree())) {
  const running = await health();
  if (!running) stop(`Port ${PORT} is in use by another program. Close it, or set HEALTH101_PORT in .env.local.`);
  if (!args.includes("--restart")) {
    stop(`Health101 is already running on ${local}/ . Close that window first, or run:  npm run demo -- --restart`);
  }
  if (process.platform !== "win32") stop("--restart only knows how to stop the old copy on Windows. Stop it by hand.");
  const { stdout } = await run("netstat", ["-ano", "-p", "tcp"]);
  const row = stdout.split(/\r?\n/).find((l) => l.includes(`127.0.0.1:${PORT} `) && /LISTENING/.test(l));
  const pid = row?.trim().split(/\s+/).pop();
  if (!pid) stop("Could not find the old copy. Close its window and try again.");
  await run("taskkill", ["/PID", pid, "/F"]);
  for (let i = 0; i < 20 && !(await portFree()); i++) await new Promise((r) => setTimeout(r, 250));
  say("Stopped the copy that was running.");
}

// --- 2. Build -----------------------------------------------------------------------------
if (!args.includes("--no-build")) {
  const { build } = await import("vite");
  await build({ logLevel: "warn" });
  say("Front end built.");
}

// --- 3. Tailscale Serve ---------------------------------------------------------------------
let embedUrl = process.env.HEALTH101_PUBLIC_URL || null;
if (SERVE_PORT && SERVE_PORT !== "off") {
  try {
    const readServe = async () => {
      const { stdout } = await run("tailscale", ["serve", "status", "--json"]);
      const status = stdout.trim() ? JSON.parse(stdout) : {};
      return { status, key: Object.keys(status.Web ?? {}).find((k) => k.endsWith(`:${SERVE_PORT}`)) };
    };
    const { status, key } = await readServe();
    const funnelOn = Object.entries(status.AllowFunnel ?? {}).some(([k, on]) => on && k.endsWith(`:${SERVE_PORT}`));
    if (funnelOn) {
      stop(
        `Tailscale Funnel is ON for port ${SERVE_PORT}. That would put the app on the public internet.\n` +
          `Turn it off first:  tailscale funnel --https=${SERVE_PORT} off`,
      );
    }
    const current = key ? status.Web[key].Handlers?.["/"]?.Proxy : null;
    if (current === target) {
      say(`Tailscale Serve already points port ${SERVE_PORT} at the app (your devices only).`);
    } else if (current) {
      say(`WARNING: Tailscale Serve port ${SERVE_PORT} points at ${current}, not at this app. Left as it is.`);
      say(`         Pick another port with HEALTH101_SERVE_PORT in .env.local, or fix it by hand.`);
      embedUrl = null;
    } else {
      await run("tailscale", ["serve", "--bg", `--https=${SERVE_PORT}`, target]);
      say(`Tailscale Serve now points port ${SERVE_PORT} at the app (your devices only).`);
    }
    if (current === target || !current) {
      const host = key ?? (await readServe()).key;
      embedUrl ??= host ? `https://${host}/` : null;
    }
  } catch (err) {
    say(`WARNING: could not check Tailscale Serve (${String(err.message).split("\n")[0]}).`);
    say("         The app will still run on this laptop. Open Tailscale, make sure it is connected, and run this again.");
    embedUrl = null;
  }
}

// --- 4. Keep Windows awake while this runs ------------------------------------------------
if (process.platform === "win32" && process.env.HEALTH101_KEEP_AWAKE !== "0") {
  // A request that lasts only as long as the helper lives; it ends when this script ends.
  const ps = [
    `$sig = '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'`,
    `$t = Add-Type -MemberDefinition $sig -Name Awake -Namespace Health101 -PassThru`,
    `[void]$t::SetThreadExecutionState([uint32]2147483649)`,
    `while (Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue) { Start-Sleep -Seconds 5 }`,
  ].join("; ");
  const helper = spawn(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(ps, "utf16le").toString("base64")],
    { stdio: "ignore", windowsHide: true },
  );
  helper.on("error", () => {});
  helper.unref();
  process.on("exit", () => helper.kill());
  say("Asked Windows not to sleep while the demo runs. Closing the lid can still put it to sleep.");
}

// --- 5. Start the app and wait for the Q&A ------------------------------------------------
await import("../server/index.mjs");

let state = null;
for (let i = 0; i < 60; i++) {
  state = await health();
  if (state && state.qa !== "starting") break;
  await new Promise((r) => setTimeout(r, 1000));
}

say();
say("=".repeat(64));
if (state?.qa === "ready") {
  say("  Health101 is ready.");
} else {
  say("  Health101 is running, but the Q&A is NOT ready.");
  say(`  ${state?.detail ?? "The test call did not finish in 60 seconds."}`);
  say("  Fix: open a terminal, run  claude auth status . If it says logged out,");
  say("  run  claude  and sign in. Make sure ANTHROPIC_API_KEY is not set.");
  say("  Then run:  npm run demo -- --restart");
}
say(`  On this laptop:   ${local}/`);
say(`  Inside Canvas:    ${embedUrl ?? "(Tailscale Serve is not set up, see the warning above)"}`);
say("  Leave this window open. Press Ctrl+C to stop.");
say("=".repeat(64));
say();
