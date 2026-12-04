#!/usr/bin/env node
/**
 * Builds the knowledge-graph data for /wiedza/ and /en/knowledge/:
 *   src/generated/graph.json   nodes (with a precomputed x/y layout) + edges
 *
 * No LLM and no network. Everything comes from files the RAG indexer already produced:
 *   src/generated/catalog.json    items, categories, tags, summaries, URLs
 *   src/generated/rag-index.json  chunk embeddings (averaged per item -> item vectors)
 *
 * Nodes:  category hubs, interviews, videos, external articles, tags
 * Edges:  item -> category          (interviews: from the CMS; videos/externals: inferred from nearest interviews)
 *         interview -> tag          (from the CMS)
 *         item <-> item             (embedding similarity, top-K neighbours above a threshold)
 *
 * The force layout runs here once (d3-force, deterministic) so the browser only draws fixed coordinates.
 * Run order matters: `npm run rag:index` first, then this. `npm run build` does both.
 * Flags: --dry  print stats, write nothing
 */
import { readFileSync, writeFileSync } from "node:fs";
import { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } from "d3-force";
import { decodeVec, dot, toUnit } from "../src/lib/rag/vec.js";

const DRY = process.argv.includes("--dry");
const catalog = JSON.parse(readFileSync("src/generated/catalog.json", "utf8"));
const rag = JSON.parse(readFileSync("src/generated/rag-index.json", "utf8"));
const { categories: categoryLabels } = await import("../src/data/taxonomy.ts");

const NEIGHBOURS = 3; // semantic edges kept per item
const MIN_SIM = 0.4; // weaker links are noise; the top-K rule caps the rest
const SITE_ORIGIN = /^https?:\/\/(www\.)?janasreports\.eu/;

/** Pastel fill + a deeper stroke of the same hue, one pair per category. */
const palette = {
  lobbying: ["#F1A9A0", "#B9574B"],
  "eu-institutions": ["#A9C6F2", "#4F78B8"],
  defence: ["#B7D99B", "#6A9448"],
  finance: ["#F4DE8B", "#B39A32"],
  "energy-climate": ["#93D8CA", "#3E9B89"],
  "digital-tech": ["#CDB9EF", "#8566C2"],
  trade: ["#F7C28F", "#BF8240"],
  labour: ["#F3B2D0", "#B95C8B"],
  geopolitics: ["#BFC9D6", "#6C7C93"],
};
const NEUTRAL = ["#E4E1D8", "#8E8A7E"];

const items = catalog.items;
const interviews = items.filter((i) => i.type === "interview");
const usedCats = [...new Set(interviews.flatMap((i) => i.categories ?? []))].filter((c) => categoryLabels[c]);

// ---- item vectors: mean of the item's chunk vectors, re-normalised -----------------------------------------
const byItem = new Map();
for (const c of rag.chunks) {
  if (!c.v) continue;
  (byItem.get(c.itemId) ?? byItem.set(c.itemId, []).get(c.itemId)).push(decodeVec(c.v));
}
const vecs = new Map();
for (const [id, list] of byItem) {
  const sum = new Float32Array(list[0].length);
  for (const v of list) for (let k = 0; k < sum.length; k++) sum[k] += v[k];
  vecs.set(id, toUnit(sum));
}
const sim = (a, b) => (vecs.has(a) && vecs.has(b) ? dot(vecs.get(a), vecs.get(b)) : 0);

// ---- helpers ------------------------------------------------------------------------------------------------
const path = (u) => (u ? u.replace(SITE_ORIGIN, "") || "/" : null);
const pair = (obj, fallback = "") => ({ pl: obj?.pl ?? obj?.en ?? fallback, en: obj?.en ?? obj?.pl ?? fallback });
const nodes = [];
const index = new Map();
const add = (n) => (index.set(n.id, nodes.length), nodes.push(n), n);
const edges = []; // [from, to, kind, weight]  kind: 0 category, 1 inferred category, 2 tag, 3 semantic

// category hubs
for (const c of usedCats)
  add({ id: `cat:${c}`, t: "cat", c, l: categoryLabels[c], r: 22 });

// items
const itemCategory = new Map(); // item id -> primary category
for (const it of interviews) itemCategory.set(it.id, it.categories?.find((c) => usedCats.includes(c)) ?? null);

// Infer a category for videos and external pieces: compare each one with a centroid per category.
// Vectors are centred on the corpus mean first, otherwise every short text looks "close" to the same generic topic.
const dim = vecs.values().next().value.length;
const mean = new Float32Array(dim);
for (const v of vecs.values()) for (let k = 0; k < dim; k++) mean[k] += v[k] / vecs.size;
const CENTRE = Number(process.env.CENTRE ?? 0.6); // 0 = raw, 1 = fully centred on the corpus mean
const centred = (id) => toUnit(vecs.get(id).map((x, k) => x - CENTRE * mean[k]));
const centroids = new Map();
for (const c of usedCats) {
  const members = interviews.filter((iv) => iv.categories?.includes(c) && vecs.has(iv.id));
  const sum = new Float32Array(dim);
  for (const iv of members) { const v = centred(iv.id); for (let k = 0; k < dim; k++) sum[k] += v[k]; }
  centroids.set(c, toUnit(sum));
}
const MIN_CAT_SCORE = Number(process.env.MIN_CAT ?? 0.05); // below this a piece stays uncoloured instead of being forced into a topic
const inferred = new Map(); // item id -> category
const scores = [];
for (const it of items.filter((i) => i.type !== "interview")) {
  if (!vecs.has(it.id)) continue;
  const v = centred(it.id);
  const ranked = [...centroids].map(([c, cv]) => [c, dot(v, cv)]).sort((a, b) => b[1] - a[1]);
  scores.push(ranked[0][1]);
  if (ranked[0][1] >= MIN_CAT_SCORE) inferred.set(it.id, ranked[0][0]);
}
console.log(`inferred topic for ${inferred.size}/${scores.length} videos+external; best-score median ${scores.sort((a, b) => a - b)[scores.length >> 1]?.toFixed(3)}`);

for (const it of items) {
  const primary = it.type === "interview" ? itemCategory.get(it.id) : inferred.get(it.id) ?? null;
  const isInterview = it.type === "interview";
  const who = [it.interviewee, it.organization].filter(Boolean).join(" · ");
  const kw = [
    it.interviewee,
    it.organization,
    ...(it.tags ?? []),
    ...(it.topics ?? []),
    ...Object.values(it.titles ?? {}),
    ...(it.categories ?? []).flatMap((c) => Object.values(categoryLabels[c] ?? {})),
  ]
    .filter(Boolean)
    .join(" | ")
    .toLowerCase();
  add({
    id: it.id,
    t: it.type === "interview" ? "int" : it.type === "video" ? "vid" : "ext",
    c: primary,
    l: pair(it.titles),
    who: who || null,
    p: it.type === "video" ? (it.platform === "instagram" ? "ig" : "tt") : undefined,
    d: it.date,
    u: Object.fromEntries(Object.entries(it.urls ?? {}).map(([l, u]) => [l, it.type === "video" || it.type === "external" ? u : path(u)])),
    s: it.summaries ? pair(it.summaries, "") : null,
    kw,
    r: isInterview ? 12 : it.type === "external" ? 8 : 5.5,
  });
  if (isInterview) {
    for (const c of it.categories ?? []) if (usedCats.includes(c)) edges.push([index.get(it.id), index.get(`cat:${c}`), 0, 1]);
  } else if (primary) {
    edges.push([index.get(it.id), index.get(`cat:${primary}`), 1, 1]);
  }
}

// tags (interviews only; a tag node exists once)
for (const it of interviews)
  for (const tag of it.tags ?? []) {
    const id = `tag:${tag.toLowerCase()}`;
    if (!index.has(id)) add({ id, t: "tag", c: null, l: { pl: tag, en: tag }, r: 4 });
    edges.push([index.get(it.id), index.get(id), 2, 1]);
  }

// semantic neighbours
const seen = new Set();
const sims = [];
for (const a of items) {
  const near = items
    .filter((b) => b.id !== a.id)
    .map((b) => [b, sim(a.id, b.id)])
    .sort((x, y) => y[1] - x[1])
    .slice(0, NEIGHBOURS);
  for (const [b, s] of near) {
    sims.push(s);
    if (s < MIN_SIM) continue;
    const key = [a.id, b.id].sort().join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push([index.get(a.id), index.get(b.id), 3, +s.toFixed(3)]);
  }
}
sims.sort((x, y) => x - y);
const q = (p) => sims[Math.floor(p * (sims.length - 1))]?.toFixed(3);
console.log(`semantic top-${NEIGHBOURS} similarity  min ${q(0)}  p25 ${q(0.25)}  median ${q(0.5)}  p75 ${q(0.75)}  max ${q(1)}`);

// ---- layout -------------------------------------------------------------------------------------------------
const sx = nodes.map((n) => ({ ...n }));
const links = edges.map(([s, t, kind, w]) => ({ source: s, target: t, kind, w }));
const linkDist = { 0: 85, 1: 100, 2: 34, 3: 80 };
const linkStr = { 0: 0.35, 1: 0.25, 2: 0.9, 3: 0.06 };
// topic hubs are pinned on a ring so the map is balanced and readable; everything else settles between them
const hubs = sx.filter((n) => n.t === "cat");
hubs.forEach((h, i) => {
  const a = (i / hubs.length) * Math.PI * 2 - Math.PI / 2;
  h.fx = Math.cos(a) * 330;
  h.fy = Math.sin(a) * 270;
});
const sim2 = forceSimulation(sx)
  .force("link", forceLink(links).distance((l) => linkDist[l.kind] * (l.kind === 3 ? 1.5 - l.w : 1)).strength((l) => linkStr[l.kind]))
  .force("charge", forceManyBody().strength((n) => (n.t === "cat" ? -300 : n.t === "int" ? -260 : n.t === "tag" ? -40 : -70)))
  .force("collide", forceCollide((n) => n.r + (n.t === "cat" ? 42 : n.t === "int" ? 22 : n.t === "tag" ? 14 : 6)).iterations(3))
  .force("x", forceX(0).strength(0.07))
  .force("y", forceY(0).strength(0.09))
  .stop();
for (let i = 0; i < 600; i++) sim2.tick();

// normalise into a 0..1000 wide box, keep aspect
const xs = sx.map((n) => n.x), ys = sx.map((n) => n.y);
const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
const scale = 1000 / Math.max(maxX - minX, maxY - minY);
nodes.forEach((n, i) => {
  n.x = +((sx[i].x - minX) * scale).toFixed(1);
  n.y = +((sx[i].y - minY) * scale).toFixed(1);
  n.r = +(n.r * Math.min(1, scale * 1.6)).toFixed(1);
});

const out = {
  generated: new Date().toISOString(),
  size: [Math.round((maxX - minX) * scale), Math.round((maxY - minY) * scale)],
  categories: usedCats.map((c) => ({ id: c, l: categoryLabels[c], fill: palette[c]?.[0] ?? NEUTRAL[0], stroke: palette[c]?.[1] ?? NEUTRAL[1] })),
  neutral: NEUTRAL,
  nodes,
  edges,
};

const count = (t) => nodes.filter((n) => n.t === t).length;
console.log(
  `graph: ${nodes.length} nodes (cat ${count("cat")}, interview ${count("int")}, video ${count("vid")}, external ${count("ext")}, tag ${count("tag")}), ${edges.length} edges`,
);
if (DRY) process.exit(0);
const json = JSON.stringify(out);
writeFileSync("src/generated/graph.json", json);
console.log(`wrote src/generated/graph.json (${(json.length / 1024).toFixed(1)} KB)`);
