#!/usr/bin/env node
/**
 * Astro's Cloudflare dev server runs in workerd, which reads local secrets from `.dev.vars` (git-ignored), not `.env`.
 * This copies the chatbot settings from .env (and the shell environment) into .dev.vars before `npm run dev`.
 * Values are never printed.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const KEYS = ["OPENROUTER_API_KEY", "CHAT_MODEL", "FALLBACK_MODEL", "OPENROUTER_BASE_URL", "CHAT_DAILY_LIMIT", "CHAT_LOG_QUESTIONS"];
const fromFile = existsSync(".env") ? readEnv(readFileSync(".env", "utf8")) : {};
function readEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return out;
}
// The project's .env wins over variables inherited from the shell: a stale OPENROUTER_API_KEY exported in a terminal or app
// environment would otherwise silently replace the key in .env (Node's --env-file behaves that way too).
const merged = { ...Object.fromEntries(KEYS.filter((k) => process.env[k]).map((k) => [k, process.env[k]])), ...fromFile };
for (const k of KEYS) if (fromFile[k] && process.env[k] && fromFile[k] !== process.env[k]) console.warn(`! ${k} in your shell differs from .env; using .env here (npm run rag:* scripts still prefer the shell value)`);
const lines = KEYS.filter((k) => merged[k]).map((k) => `${k}=${merged[k]}`);
const out = lines.join("\n") + "\n";
writeFileSync(".dev.vars", out);
// `astro preview` runs the built Worker from dist/server, where wrangler looks for .dev.vars next to its config.
if (existsSync("dist/server")) writeFileSync("dist/server/.dev.vars", out);
console.log(`.dev.vars written (${lines.length} values: ${KEYS.filter((k) => merged[k]).join(", ") || "none"})`);
