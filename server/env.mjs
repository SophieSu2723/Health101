// Settings come from an untracked .env.local (see .env.example). Values already in the
// environment win, so a one-off override on the command line still works.

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function loadEnv() {
  const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
  if (!existsSync(envFile)) return;
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trimStart().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
