#!/usr/bin/env node
/**
 * Retrieval eval: for each question in eval/questions.json, checks that an expected item shows up in the
 * top item ranks and in the top chunk hits. Uses vectors when the index has them and OPENROUTER_API_KEY is set.
 *   npm run rag:eval            (exit code 1 if item recall@3 < 0.85)
 */
import { readFileSync } from "node:fs";
import { embed } from "../src/lib/rag/openrouter.js";
import { loadIndex, rankItems, search } from "../src/lib/rag/retrieve.js";

const ix = loadIndex(JSON.parse(readFileSync("src/generated/rag-index.json", "utf8")));
const { questions } = JSON.parse(readFileSync("eval/questions.json", "utf8"));
const useVec = ix.hasVectors && process.env.OPENROUTER_API_KEY;
console.log(`mode: ${useVec ? "hybrid" : "BM25 only"} | ${questions.length} questions | ${ix.chunks.length} chunks\n`);

let itemHit = 0;
let chunkHit = 0;
const missed = [];
for (const { q, lang, expect } of questions) {
  const queryVec = useVec
    ? (await embed([q], { apiKey: process.env.OPENROUTER_API_KEY, model: ix.meta.model, dimensions: ix.meta.dimensions || undefined, prefix: ix.meta.queryPrefix }))[0]
    : undefined;
  const items = rankItems(ix, { query: q, queryVec, lang }).slice(0, 3).map((r) => r.itemId);
  const chunks = search(ix, { query: q, queryVec, lang, k: 6 }).map((h) => h.chunk.itemId);
  const okItem = expect.some((e) => items.includes(e));
  const okChunk = expect.some((e) => chunks.includes(e));
  itemHit += okItem;
  chunkHit += okChunk;
  console.log(`${okItem ? "✓" : "✗"} items@3  ${okChunk ? "✓" : "✗"} chunks@6  [${lang}] ${q}`);
  if (!okItem) missed.push({ q, expect, got: items });
}
const r3 = itemHit / questions.length;
console.log(`\nitem recall@3: ${(r3 * 100).toFixed(0)}%   chunk recall@6: ${((chunkHit / questions.length) * 100).toFixed(0)}%`);
for (const m of missed) console.log(`  missed: "${m.q}"  expected ${m.expect.join("|")}  got ${m.got.join(", ")}`);
process.exit(r3 >= 0.85 ? 0 : 1);
