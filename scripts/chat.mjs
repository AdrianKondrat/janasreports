#!/usr/bin/env node
/**
 * Terminal version of the chatbot: retrieval + one grounded chat-model call, streamed.
 *   npm run rag:chat -- "What did ZPP say about Omnibus?" --lang en     single question
 *   npm run rag:chat -- --lang pl                                        interactive (empty line or Ctrl+C quits)
 * Flags: --lang pl|en (site language, default pl)  --k 6 (excerpts)  --model <slug>  --debug (retrieval, usage)
 *        --show-prompt (print the full prompt once)  --allow-logging (let OpenRouter use providers that may log prompts)
 * Env: OPENROUTER_API_KEY, CHAT_MODEL, FALLBACK_MODEL (+ the EMBED_* settings stored in the index).
 */
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { answer, loadIndex } from "../src/lib/rag/pipeline.js";
import { buildMessages } from "../src/lib/rag/prompt.js";

const argv = process.argv.slice(2);
const flag = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const has = (n) => argv.includes(`--${n}`);
const valueFlags = new Set(["lang", "k", "model"]);
const first = argv.filter((a, i) => !a.startsWith("--") && !valueFlags.has(argv[i - 1]?.replace(/^--/, ""))).join(" ").trim();

const baseUrlNote = process.env.OPENROUTER_BASE_URL ? ` via ${process.env.OPENROUTER_BASE_URL}` : "";
const lang = flag("lang", "pl");
const k = Number(flag("k", 6));
const apiKey = (process.env.OPENROUTER_API_KEY ?? "").trim();
const model = flag("model", (process.env.CHAT_MODEL ?? "").trim());
const fallbackModel = (process.env.FALLBACK_MODEL ?? "").trim() || undefined;
const debug = has("debug");

const ix = loadIndex(JSON.parse(readFileSync("src/generated/rag-index.json", "utf8")));
const catalog = JSON.parse(readFileSync("src/generated/catalog.json", "utf8")).items;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;
const bold = (s) => `\x1b[1m${s}\x1b[0m`;

const history = [];
let promptShown = false;

async function ask(question) {
  console.log("");
  let r;
  try {
    r = await answer({
      ix, catalog, lang, k, question, history: history.slice(-6), allowLogging: has("allow-logging"),
      env: { ...process.env, CHAT_MODEL: model, FALLBACK_MODEL: fallbackModel },
      onText: (t) => process.stdout.write(t),
      onWarn: (m) => console.warn(dim(`\n! ${m}`)),
    });
  } catch (e) {
    console.error(`\n! ${e.message}`);
    if (/data_collection|No endpoints/i.test(e.message)) console.error("  Tip: no provider for this model satisfies data_collection=deny. Try --allow-logging (testing only) or another model.");
    return;
  }
  process.stdout.write("\n\n");

  if (debug || has("show-prompt")) {
    console.log(dim(`retrieval: ${r.retrieval}`));
    r.hits.forEach((h, n) => console.log(dim(`  [${n + 1}] ${h.chunk.id}  score=${h.score.toFixed(4)}${h.cosine != null ? ` cos=${h.cosine.toFixed(3)}` : ""}`)));
    console.log(dim(`  suggested: ${r.suggested.join(", ")}`));
  }
  if (has("show-prompt") && !promptShown) {
    promptShown = true;
    for (const m of r.messages) console.log(dim(`--- ${m.role} ---\n${m.content}\n`));
  }
  if (r.sources.length) {
    console.log(bold("Sources"));
    for (const s of r.sources) console.log(`  [${s.n}] ${s.guest ? `${s.guest}: ` : ""}${s.title}\n      ${dim(s.url ?? "")}`);
  }
  if (r.recommend.length) {
    console.log(bold("Recommended"));
    for (const x of r.recommend) console.log(`  • [${x.type}] ${x.title}\n      ${dim(x.url ?? "")}`);
  }
  if (r.action === "booking") console.log(bold("Action: booking"), dim(JSON.stringify(r.brief)));
  if (!r.footerOk) console.log(dim("! no valid JSON footer from the model (the UI would show the answer without cards)"));
  for (const q of r.badQuotes) console.log(`\x1b[33m! quote not found in the retrieved excerpts: "${q.slice(0, 90)}…"\x1b[0m`);
  if (debug || r.badQuotes.length) console.log(dim(`model: ${r.model}  usage: ${r.usage ? JSON.stringify(r.usage) : "n/a"}`));

  history.push({ role: "user", content: question }, { role: "assistant", content: r.prose });
}

if (!apiKey || !model) {
  console.error("Set OPENROUTER_API_KEY and CHAT_MODEL in .env first.");
  process.exit(1);
}
console.log(dim(`chat: ${model}${fallbackModel ? ` (fallback ${fallbackModel})` : ""} | site language: ${lang} | ${ix.hasVectors ? "hybrid" : "keyword-only"} retrieval | ${ix.chunks.length} chunks`));

if (first) {
  await ask(first);
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log(dim("Type a question. Empty line quits.\n"));
  for (;;) {
    const q = (await rl.question("\n> ")).trim();
    if (!q) break;
    await ask(q);
  }
  rl.close();
}
