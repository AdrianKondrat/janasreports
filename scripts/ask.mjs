#!/usr/bin/env node
/**
 * Debug CLI for retrieval: prints what the chatbot would retrieve for a question. No LLM call.
 *   npm run rag:ask -- "Co ZPP mówi o Omnibusie?" --lang pl --k 6 [--items]
 * Uses embeddings for the query when the index has vectors and OPENROUTER_API_KEY is set; otherwise BM25 only.
 */
import { readFileSync } from "node:fs";
import { embed } from "../src/lib/rag/openrouter.js";
import { loadIndex, rankItems, search } from "../src/lib/rag/retrieve.js";

const argv = process.argv.slice(2);
const flag = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const query = argv.filter((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--")).join(" ");
if (!query) {
  console.error('usage: npm run rag:ask -- "question" [--lang pl|en] [--k 6] [--items]');
  process.exit(1);
}

const ix = loadIndex(JSON.parse(readFileSync("src/generated/rag-index.json", "utf8")));
const catalog = new Map(JSON.parse(readFileSync("src/generated/catalog.json", "utf8")).items.map((i) => [i.id, i]));
const lang = flag("lang");
let queryVec;
if (ix.hasVectors && process.env.OPENROUTER_API_KEY) {
  [queryVec] = await embed([query], { apiKey: process.env.OPENROUTER_API_KEY, model: ix.meta.model, dimensions: ix.meta.dimensions || undefined, prefix: ix.meta.queryPrefix });
}
console.log(`mode: ${queryVec ? "hybrid (BM25 + vectors)" : "BM25 only"}\n`);

if (argv.includes("--items")) {
  for (const r of rankItems(ix, { query, queryVec, lang }).slice(0, 8)) {
    const it = catalog.get(r.itemId);
    console.log(`${r.score.toFixed(4)}  [${r.type}] ${it?.titles?.[lang ?? "pl"] ?? it?.titles?.pl ?? r.itemId}  (${r.itemId})`);
  }
} else {
  for (const h of search(ix, { query, queryVec, lang, k: Number(flag("k", 6)) })) {
    console.log(`${h.score.toFixed(4)}  ${h.chunk.id}  bm25=${h.bm25.toFixed(2)}${h.cosine != null ? ` cos=${h.cosine.toFixed(3)}` : ""}`);
    console.log(`   ${h.chunk.text.replace(/\s+/g, " ").slice(0, 170)}…\n`);
  }
}
