#!/usr/bin/env node
/**
 * Builds the chatbot's search data from the site content:
 *   src/generated/catalog.json   one entry per recommendable item (interview, video, external article)
 *   src/generated/rag-index.json chunks (+ int8 embeddings when an API key is available)
 *
 * Sources: src/content/interviews/*.yml (published only, per language with a transcript),
 *          TikTok videos + Instagram posts/reels (only those with an entry in video-topics.json) + external LinkedIn interviews/articles from src/data/content.ts,
 *          draft topic keywords for videos from src/data/video-topics.json.
 *
 * Embeddings are cached by content hash, so a run only pays for chunks that changed.
 *
 * Env (read from .env if present):
 *   OPENROUTER_API_KEY   needed for embeddings; without it (or with --no-embed) the index is BM25-only
 *   EMBED_MODEL          OpenRouter embedding model slug (required for embeddings, no default on purpose)
 *   EMBED_DIMENSIONS     optional; keep only the first N dimensions (applied client-side, then re-normalised)
 *   EMBED_DOC_PREFIX / EMBED_QUERY_PREFIX  prefixes for asymmetric models, e.g. "passage: " / "query: " (Nemotron)
 * Flags: --no-embed  skip embeddings;  --dry  print stats, write nothing
 *
 * Build-safe by design (this runs as part of `npm run build` on Cloudflare): if the API key is missing or the embedding
 * call keeps failing, the build does NOT fail. Vectors already in the committed index are reused (matched by content
 * hash) and any new chunks fall back to keyword search until the next successful build. Set RAG_STRICT=1 to fail instead.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { chunkInterview, chunkLight } from "../src/lib/rag/chunk.js";
import { embed } from "../src/lib/rag/openrouter.js";
import { encodeVec } from "../src/lib/rag/vec.js";

const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry");
const NO_EMBED = args.has("--no-embed");
const API_KEY = (process.env.OPENROUTER_API_KEY ?? "").trim();
const MODEL = (process.env.EMBED_MODEL ?? "").trim();
const DIMS = Number(process.env.EMBED_DIMENSIONS) || undefined;
const DOC_PREFIX = process.env.EMBED_DOC_PREFIX ?? "";
const QUERY_PREFIX = process.env.EMBED_QUERY_PREFIX ?? "";
const OUT = "src/generated";
const DIR = "src/content/interviews";
const LANGS = ["pl", "en"];

const content = await import("../src/data/content.ts");
const { categories: categoryLabels } = await import("../src/data/taxonomy.ts");
const SITE = content.site.url.replace(/\/$/, "");
const videoTopics = JSON.parse(readFileSync("src/data/video-topics.json", "utf8"));
const sha = (s) => createHash("sha1").update(s).digest("hex").slice(0, 16);

const catalog = [];
const chunks = [];

// ---- interviews hosted on the site -------------------------------------------------------------
for (const file of readdirSync(DIR).filter((f) => f.endsWith(".yml")).sort()) {
  const id = file.replace(/\.yml$/, "");
  const doc = parse(readFileSync(join(DIR, file), "utf8")) ?? {};
  if (doc.draft !== false && doc.draft !== undefined) continue; // same rule as the live site: drafts are hidden
  const langs = LANGS.filter((l) => typeof doc.transcript?.[l] === "string" && doc.transcript[l].trim());
  if (!langs.length) continue;
  const date = new Date(doc.date).toISOString().slice(0, 10);
  const primary = langs.includes("pl") ? "pl" : langs[0];
  catalog.push({
    id,
    type: "interview",
    interviewee: doc.interviewee,
    organization: doc.organization ?? null,
    date,
    categories: doc.categories ?? [],
    tags: doc.tags ?? [],
    langs,
    titles: Object.fromEntries(langs.map((l) => [l, doc.title?.[l] ?? doc.title?.[primary]])),
    summaries: Object.fromEntries(langs.map((l) => [l, doc.dek?.[l] ?? null])),
    urls: Object.fromEntries(langs.map((l) => [l, `${SITE}${l === "pl" ? `/wywiady/${id}/` : `/en/interviews/${id}/`}`])),
  });
  for (const lang of langs)
    chunks.push(
      ...chunkInterview({
        id,
        lang,
        interviewee: doc.interviewee,
        organization: doc.organization,
        title: doc.title?.[lang] ?? doc.title?.[primary],
        dek: doc.dek?.[lang],
        role: doc.role?.[lang],
        tags: doc.tags,
        categories: (doc.categories ?? []).flatMap((c) => [categoryLabels[c]?.pl, categoryLabels[c]?.en]).filter(Boolean),
        transcript: doc.transcript[lang],
      }),
    );
}

// ---- TikTok videos -------------------------------------------------------------------------------
for (const v of content.videos) {
  const id = v.url.split("/video/")[1];
  const topics = videoTopics[id] ?? [];
  catalog.push({ id, type: "video", platform: "tiktok", date: v.date, langs: ["pl"], titles: { pl: v.title }, topics, urls: { pl: v.url } });
  chunks.push(chunkLight({ id, type: "video", title: v.title, topics }));
}

// ---- Instagram posts and reels --------------------------------------------------------------------------
// Indexed only when video-topics.json has an "ig-<shortcode>" entry, so personal posts and the Instagram copy of a
// TikTok video stay out of the chatbot and the graph. They count as type "video" (no transcript, title + topics only).
let igSkipped = 0;
for (const p of content.instagramPosts) {
  const id = `ig-${p.url.split("/p/")[1].replace(/\/$/, "")}`;
  const topics = videoTopics[id];
  if (!topics) {
    igSkipped++;
    continue;
  }
  const lang = p.lang ?? "pl";
  catalog.push({ id, type: "video", platform: "instagram", date: p.date, langs: [lang], titles: { [lang]: p.title }, topics, urls: { [lang]: p.url } });
  chunks.push(chunkLight({ id, type: "video", lang, title: p.title, topics }));
}
if (igSkipped) console.log(`instagram: ${igSkipped} item(s) skipped (no entry in video-topics.json)`);

// ---- external LinkedIn interviews / articles (no transcript on the site) --------------------------------
for (const e of [content.featured, ...content.interviews]) {
  catalog.push({
    id: e.slug,
    type: "external",
    interviewee: e.person,
    organization: e.affiliation,
    date: e.date,
    langs: ["pl"],
    titles: { pl: e.title },
    topics: e.topic ? [e.topic] : [],
    urls: { pl: e.url },
  });
  chunks.push(chunkLight({ id: e.slug, type: "external", title: e.title, extra: `${e.person}, ${e.affiliation}`, topics: e.topic ? [e.topic] : [] }));
}
for (const a of content.analyses) {
  const id = `analysis-${a.part.replace(/\D/g, "")}`;
  catalog.push({ id, type: "external", date: null, langs: ["pl"], titles: { pl: a.title }, topics: [], urls: { pl: a.url } });
  chunks.push(chunkLight({ id, type: "external", title: a.title }));
}

// ---- embeddings (cached by hash) ----------------------------------------------------------------------
const STRICT = process.env.RAG_STRICT === "1";
const indexPath = join(OUT, "rag-index.json");
const previous = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, "utf8")) : null;
const wantEmbed = !NO_EMBED && Boolean(API_KEY && MODEL);
if (!NO_EMBED && !wantEmbed) console.warn("! OPENROUTER_API_KEY or EMBED_MODEL missing: reusing vectors from the existing index where possible.");

// Which embedding setup do the vectors in this index use? The new one if we can embed, otherwise whatever the old index used.
const cfg = wantEmbed
  ? { model: MODEL, dims: DIMS ?? null, docPrefix: DOC_PREFIX, queryPrefix: QUERY_PREFIX }
  : previous?.embedConfig ?? { model: previous?.model ?? null, dims: previous?.dimensions ?? null, docPrefix: previous?.docPrefix ?? "", queryPrefix: previous?.queryPrefix ?? "" };
const cache = new Map();
if (previous?.model && previous.model === cfg.model) for (const c of previous.chunks) if (c.v) cache.set(c.hash, c.v);
for (const c of chunks) c.hash = sha(`${cfg.model}|${cfg.dims ?? ""}|${cfg.docPrefix}|${c.embedText}`);

let embedded = 0;
let dimensions = previous?.dimensions ?? null;
let failure = null;
if (wantEmbed) {
  const todo = chunks.filter((c) => !cache.has(c.hash));
  if (DRY) console.log(`would embed ${todo.length} of ${chunks.length} chunks with ${MODEL}`);
  else if (todo.length) {
    // Embed in small batches. If the provider rejects a batch with HTTP 422 (content safety screening), split it until the
    // offending chunk is isolated: only that chunk stays keyword-only, everything else still gets a vector.
    const rejected = [];
    let rateWaits = 0;
    const embedBatch = async (list) => {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const vecs = await embed(list.map((c) => c.embedText), { apiKey: API_KEY, model: MODEL, dimensions: DIMS, prefix: DOC_PREFIX, site: SITE });
          list.forEach((c, i) => cache.set(c.hash, encodeVec(vecs[i])));
          dimensions = vecs[0].length;
          embedded += list.length;
          return;
        } catch (e) {
          if (/ 422:/.test(String(e.message))) {
            if (list.length === 1) {
              rejected.push(list[0]);
              console.warn(`! rejected by the embedding provider (HTTP 422), kept keyword-only: ${list[0].id} | ${list[0].embedText.slice(0, 100).replace(/\s+/g, " ")}…`);
              return;
            }
            const mid = list.length >> 1;
            await embedBatch(list.slice(0, mid));
            await embedBatch(list.slice(mid));
            return;
          }
          if (/ 429:/.test(String(e.message)) && rateWaits < 12) {
            // free models allow ~20 requests a minute: wait for the window to reset instead of burning attempts
            rateWaits++;
            console.warn(`! rate limited (HTTP 429), waiting 62 s (${rateWaits}/12)…`);
            await new Promise((r) => setTimeout(r, 62000));
            attempt--;
            continue;
          }
          console.warn(`! embedding attempt ${attempt}/3 failed: ${String(e.message).slice(0, 200)}`);
          if (attempt === 3) throw e;
          await new Promise((r) => setTimeout(r, 2000 * attempt));
        }
      }
    };
    try {
      for (let i = 0; i < todo.length; i += 32) await embedBatch(todo.slice(i, i + 32));
    } catch (e) {
      failure = e;
    }
    if (rejected.length && STRICT) failure ??= new Error(`${rejected.length} chunk(s) rejected by the embedding provider`);
    if (failure && STRICT) throw failure;
  }
}

const hasVectors = cache.size > 0;
const rows = chunks.map(({ embedText, ...c }) => ({ ...c, v: cache.get(c.hash) }));
const missing = rows.filter((r) => !r.v).length;
if (failure || (hasVectors && missing)) console.warn(`! DEGRADED: ${missing} of ${chunks.length} chunks have no vector (keyword search only for those). Fix the embedding setup and rebuild.`);
const index = { version: 1, generated: new Date().toISOString(), model: hasVectors ? cfg.model : null, dimensions: hasVectors ? dimensions : null, queryPrefix: cfg.queryPrefix, docPrefix: cfg.docPrefix, embedConfig: cfg, chunks: rows };

const by = (k) => chunks.reduce((m, c) => ((m[c[k]] = (m[c[k]] ?? 0) + 1), m), {});
console.log(`items: ${catalog.length} | chunks: ${chunks.length} | by type ${JSON.stringify(by("type"))} | by lang ${JSON.stringify(by("lang"))}`);
console.log(hasVectors ? `embeddings: ${embedded} new, ${chunks.length - missing - embedded} reused, ${missing} missing (${cfg.model}, ${dimensions} dims)` : "embeddings: none (keyword search only)");

if (!DRY) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(indexPath, JSON.stringify(index));
  writeFileSync(join(OUT, "catalog.json"), JSON.stringify({ generated: index.generated, items: catalog }, null, 2));
  console.log(`wrote ${indexPath} (${(JSON.stringify(index).length / 1024).toFixed(0)} KB) and catalog.json`);
}
