import { tokenize } from "./text.js";
import { decodeVec, dot, toUnit } from "./vec.js";

const K1 = 1.4;
const B = 0.75;
const RRF_K = 60;

/** Builds the in-memory search structures from the JSON written by scripts/build-rag-index.mjs. */
export function loadIndex(raw) {
  const chunks = raw.chunks;
  const tf = [];
  const df = new Map();
  const len = [];
  for (const c of chunks) {
    const toks = tokenize(`${c.heading ?? ""} ${c.text}`);
    const m = new Map();
    for (const t of toks) m.set(t, (m.get(t) ?? 0) + 1);
    tf.push(m);
    len.push(toks.length);
    for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const avg = len.reduce((a, b) => a + b, 0) / Math.max(1, len.length);
  const vecs = chunks.map((c) => (c.v ? decodeVec(c.v) : null));
  return { meta: { model: raw.model, dimensions: raw.dimensions, queryPrefix: raw.queryPrefix ?? "", generated: raw.generated }, chunks, tf, df, len, avg, vecs, hasVectors: vecs.some(Boolean) };
}

function bm25Scores(ix, query) {
  const q = [...new Set(tokenize(query))];
  const N = ix.chunks.length;
  const scores = new Float32Array(N);
  for (const t of q) {
    const n = ix.df.get(t);
    if (!n) continue;
    const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
    for (let i = 0; i < N; i++) {
      const f = ix.tf[i].get(t);
      if (!f) continue;
      scores[i] += (idf * f * (K1 + 1)) / (f + K1 * (1 - B + (B * ix.len[i]) / ix.avg));
    }
  }
  return scores;
}

const rankOf = (scores, pool) =>
  [...scores.keys()]
    .filter((i) => scores[i] > 0)
    .sort((a, b) => scores[b] - scores[a])
    .slice(0, pool);

/**
 * Hybrid search: BM25 + cosine over embeddings, fused with reciprocal rank fusion.
 * Works with BM25 only when no query vector is given (or the index has no vectors).
 *
 * @param {ReturnType<typeof loadIndex>} ix
 * @param {{query: string, queryVec?: ArrayLike<number>, lang?: "pl"|"en", k?: number, perItem?: number,
 *          types?: string[], pool?: number, langBoost?: number}} o
 * @returns {{chunk: object, score: number, cosine: number|null, bm25: number, itemScore: number}[]}
 */
export function search(ix, { query, queryVec, lang, k = 6, perItem = 2, types, pool = 40, langBoost = 1.15 }) {
  const N = ix.chunks.length;
  const allowed = (i) => !types || types.includes(ix.chunks[i].type);

  const bm = bm25Scores(ix, query);
  for (let i = 0; i < N; i++) if (!allowed(i)) bm[i] = 0;

  let cos = null;
  if (queryVec && ix.hasVectors) {
    const qv = toUnit(queryVec);
    cos = new Float32Array(N).fill(-1);
    for (let i = 0; i < N; i++) if (ix.vecs[i] && allowed(i)) cos[i] = dot(qv, ix.vecs[i]);
  }

  const fused = new Float32Array(N);
  rankOf(bm, pool).forEach((i, r) => (fused[i] += 1 / (RRF_K + r + 1)));
  if (cos) {
    const pos = Float32Array.from(cos, (x) => (x > 0 ? x : 0));
    rankOf(pos, pool).forEach((i, r) => (fused[i] += 1 / (RRF_K + r + 1)));
  }
  if (lang) for (let i = 0; i < N; i++) if (ix.chunks[i].lang === lang) fused[i] *= langBoost;

  const order = [...fused.keys()].filter((i) => fused[i] > 0).sort((a, b) => fused[b] - fused[a]);
  const out = [];
  const perCount = new Map();
  for (const i of order) {
    const c = ix.chunks[i];
    const n = perCount.get(c.itemId) ?? 0;
    if (n >= perItem) continue;
    perCount.set(c.itemId, n + 1);
    out.push({ chunk: c, score: fused[i], cosine: cos ? cos[i] : null, bm25: bm[i] });
    if (out.length >= k) break;
  }
  return out;
}

/**
 * Item-level ranking for "what should I read/watch?": best chunk score per item, interviews first,
 * videos/external items as fallback. Returns items with the best cosine/BM25 seen, so callers can
 * apply thresholds (see the fallback rule in docs/chatbot-plan.md section 14).
 */
export function rankItems(ix, opts) {
  const hits = search(ix, { ...opts, k: 60, perItem: 1 });
  return hits.map((h) => ({ itemId: h.chunk.itemId, type: h.chunk.type, score: h.score, cosine: h.cosine, bm25: h.bm25, chunkId: h.chunk.id }));
}
