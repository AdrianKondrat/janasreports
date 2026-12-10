#!/usr/bin/env node
/**
 * Builds the flat, site-styled maps for the homepage "map of Polish lobbying" section.
 *
 *   npm run map:build
 *
 * Writes public/map/{europe,brussels,warsaw}.svg (the basemaps, loaded as <img>) and
 * src/generated/map-views.json (projected pin / landmark positions in each SVG's viewBox).
 * Both are committed, so the site build never needs the network; re-run only when src/data/map-places.json changes.
 *
 * Sources: Natural Earth via the `world-atlas` package (public domain) and OpenStreetMap (© OpenStreetMap contributors, ODbL),
 * downloaded once from the Overpass API into .cache/map/ (git-ignored).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { geoConicConformal, geoInterpolate, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";

const W = 1200;
const H = 720;
const CACHE = ".cache/map";
const OUT_SVG = "public/map";
const data = JSON.parse(readFileSync("src/data/map-places.json", "utf8"));

// Palette: dark map that sits next to the site's ink masthead; the EU blue is the only accent.
const C = {
  land: "#1e2a36",
  border: "#2f3e4d",
  focusLand: "#1f3a52",
  focusBorder: "#2a9bd8",
  water: "#0b2030",
  green: "#142129",
  building: "#19222b",
  inst: "#1d4b6a",
  instStroke: "#2a9bd8",
  roads: { major: "#4a5968", secondary: "#38454f", tertiary: "#2b3741", minor: "#212b34", pedestrian: "#1d262e" },
};

// ---------- helpers ----------------------------------------------------------------------------------------------

const rad = (d) => (d * Math.PI) / 180;
const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + rad(lat) / 2));

/** Web-Mercator-style projection centred on a view; `lonSpan` degrees of longitude fill the width. */
function cityProjection({ center, lonSpan }) {
  const k = W / rad(lonSpan);
  const [lon0, lat0] = center;
  return ([lon, lat]) => [(rad(lon - lon0)) * k + W / 2, H / 2 - (merc(lat) - merc(lat0)) * k];
}

const r1 = (n) => Math.round(n * 10) / 10;

/** Compact relative path data; points closer than `min` px to the previous kept point are dropped. */
function pathData(points, { close = false, min = 0.5 } = {}) {
  const pts = [];
  for (const p of points) {
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= min) pts.push(p);
  }
  if (pts.length < 2) return "";
  let ax = r1(pts[0][0]);
  let ay = r1(pts[0][1]);
  let d = `M${ax} ${ay}l`;
  const parts = [];
  for (let i = 1; i < pts.length; i++) {
    const x = r1(pts[i][0]);
    const y = r1(pts[i][1]);
    parts.push(`${r1(x - ax)} ${r1(y - ay)}`);
    ax = x;
    ay = y;
  }
  d += parts.join(" ");
  return close ? d + "z" : d;
}

const clamp = ([x, y], pad = 60) => [Math.min(W + pad, Math.max(-pad, x)), Math.min(H + pad, Math.max(-pad, y))];
const inBox = ([x, y], pad) => x > -pad && x < W + pad && y > -pad && y < H + pad;

/** Splits a polyline into the runs that come near the viewport, so long roads do not drag unseen geometry along. */
function clipLine(pts, pad = 40) {
  const runs = [];
  let run = [];
  for (let i = 0; i < pts.length; i++) {
    const near = inBox(pts[i], pad) || (i > 0 && inBox(pts[i - 1], pad)) || (i < pts.length - 1 && inBox(pts[i + 1], pad));
    if (near) run.push(pts[i]);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  return runs;
}

const polyArea = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a / 2);
};

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
/** Joins the member ways of a multipolygon relation into rings (end to end). */
function stitch(ways) {
  const rings = [];
  const pool = ways.map((w) => w.slice());
  while (pool.length) {
    let cur = pool.shift();
    for (let guard = 0; guard < 2000 && !same(cur[0], cur[cur.length - 1]); guard++) {
      const end = cur[cur.length - 1];
      const i = pool.findIndex((w) => same(w[0], end) || same(w[w.length - 1], end));
      if (i < 0) break;
      let w = pool.splice(i, 1)[0];
      if (!same(w[0], end)) w = w.reverse();
      cur = cur.concat(w.slice(1));
    }
    rings.push(cur);
  }
  return rings;
}

// ---------- OSM download (cached) --------------------------------------------------------------------------------

function bboxOf(view) {
  const project = cityProjection(view);
  const k = W / rad(view.lonSpan);
  const dLat = (H / 2 / k) * (180 / Math.PI); // approximate, good enough for an extract margin
  const [lon, lat] = view.center;
  const m = 0.004;
  void project;
  return [lat - dLat * 0.62 - m, lon - view.lonSpan / 2 - m, lat + dLat * 0.62 + m, lon + view.lonSpan / 2 + m];
}

const MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function overpass(name, bb, { buildings }) {
  const file = `${CACHE}/${name}.json`;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const box = bb.map((n) => n.toFixed(4)).join(",");
  const roads = buildings
    ? "motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|pedestrian"
    : "motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link";
  const query = `[out:json][timeout:90];(
    way["highway"~"^(${roads})$"](${box});
    ${buildings ? `way["building"](${box});` : ""}
    way["leisure"~"^(park|garden)$"](${box});
    way["landuse"~"^(grass|forest|recreation_ground|village_green)$"](${box});
    way["natural"="water"](${box});
    way["waterway"~"^(river|canal)$"](${box});
    relation["natural"="water"](${box});
    relation["leisure"="park"](${box});
  );out geom;`;
  for (let attempt = 0; attempt < 6; attempt++) {
    const host = MIRRORS[attempt % MIRRORS.length];
    console.log(`  ${name}: Overpass ${host} (attempt ${attempt + 1})`);
    try {
      const res = await fetch(host, {
        method: "POST",
        headers: { "User-Agent": "janas-reports-map/1.0", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
      });
      if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) {
        mkdirSync(CACHE, { recursive: true });
        const text = await res.text();
        writeFileSync(file, text);
        return JSON.parse(text);
      }
    } catch (e) {
      console.log(`  ${name}: ${e.message}`);
    }
    await sleep(30000 * (attempt + 1));
  }
  throw new Error(`Overpass download for ${name} failed; retry later.`);
}

// ---------- city basemaps -----------------------------------------------------------------------------------------

const roadClass = (h) => {
  if (/^(motorway|trunk|primary)/.test(h)) return "major";
  if (/^secondary/.test(h)) return "secondary";
  if (/^tertiary/.test(h)) return "tertiary";
  if (h === "pedestrian") return "pedestrian";
  return "minor";
};

const ROAD_WIDTH = { major: 5, secondary: 3.6, tertiary: 2.6, minor: 1.6, pedestrian: 1.4 };

async function buildCity(name, { buildings }) {
  const view = data.views[name];
  const osm = await overpass(name, bboxOf(view), { buildings });
  const project = cityProjection(view);
  const toPx = (geom) => geom.map((g) => project([g.lon, g.lat]));

  const roads = { major: [], secondary: [], tertiary: [], minor: [], pedestrian: [] };
  const green = [];
  const water = [];
  const rivers = [];
  const blocks = [];
  const institutions = [];
  const centroids = new Map();

  for (const el of osm.elements) {
    const t = el.tags ?? {};
    if (el.type === "way" && el.geometry) {
      const px = toPx(el.geometry);
      if (t.building) {
        const c = px.reduce((a, p) => [a[0] + p[0] / px.length, a[1] + p[1] / px.length], [0, 0]);
        centroids.set(el.id, c);
        if (data.institutionBuildings.includes(el.id)) institutions.push(px);
        else if (inBox(c, 0) && polyArea(px) > 40) blocks.push(px);
      } else if (t.highway) {
        for (const run of clipLine(px)) roads[roadClass(t.highway)].push(run);
      } else if (t.waterway) {
        for (const run of clipLine(px)) rivers.push(run);
      } else if (t.natural === "water") {
        if (px.some((p) => inBox(p, 60))) water.push(px);
      } else if (px.some((p) => inBox(p, 60)) && polyArea(px) > 120) green.push(px);
    } else if (el.type === "relation") {
      const outers = (el.members ?? []).filter((m) => m.type === "way" && m.role === "outer" && m.geometry);
      const rings = stitch(outers.map((m) => toPx(m.geometry)));
      for (const ring of rings) {
        if (!ring.some((p) => inBox(p, 60)) || polyArea(ring) < 120) continue;
        (t.natural === "water" ? water : green).push(ring);
      }
    }
  }

  const area = (list) => list.map((p) => pathData(p.map((q) => clamp(q)), { close: true, min: 0.7 })).join("");
  const lines = (list) => list.map((p) => pathData(p, { min: 0.7 })).join("");

  const stroke = (cls) =>
    roads[cls].length
      ? `<path d="${lines(roads[cls])}" stroke="${C.roads[cls]}" stroke-width="${ROAD_WIDTH[cls]}"/>`
      : "";

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    `<path d="${area(water)}" fill="${C.water}"/>`,
    rivers.length ? `<path d="${lines(rivers)}" fill="none" stroke="${C.water}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : "",
    `<path d="${area(green)}" fill="${C.green}"/>`,
    blocks.length ? `<path d="${area(blocks)}" fill="${C.building}"/>` : "",
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round">`,
    stroke("pedestrian"),
    stroke("minor"),
    stroke("tertiary"),
    stroke("secondary"),
    stroke("major"),
    `</g>`,
    institutions.length
      ? `<path d="${area(institutions)}" fill="${C.inst}" stroke="${C.instStroke}" stroke-width="1.2" stroke-linejoin="round"/>`
      : "",
    `</svg>`,
  ]
    .filter(Boolean)
    .join("\n");

  mkdirSync(OUT_SVG, { recursive: true });
  writeFileSync(`${OUT_SVG}/${name}.svg`, svg);
  console.log(`  ${OUT_SVG}/${name}.svg  ${(svg.length / 1024).toFixed(0)} kB  (${blocks.length} blocks, ${institutions.length} institutions)`);

  const places = {};
  for (const p of data.places.filter((p) => p.view === name)) places[p.id] = project(p.lonlat).map(r1);
  const landmarks = {};
  for (const l of data.landmarks.filter((l) => l.view === name)) {
    const pos = l.osm ? centroids.get(l.osm) : project(l.lonlat);
    if (!pos) throw new Error(`landmark ${l.id}: OSM way ${l.osm} not in the extract`);
    landmarks[l.id] = pos.map(r1);
  }
  return { w: W, h: H, places, landmarks };
}

// ---------- Europe overview ---------------------------------------------------------------------------------------

function buildEurope() {
  const topo = JSON.parse(readFileSync("node_modules/world-atlas/countries-50m.json", "utf8"));
  const land = feature(topo, topo.objects.land);
  const countries = feature(topo, topo.objects.countries).features;
  const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
  const focus = countries.filter((c) => ["056", "616"].includes(String(c.id).padStart(3, "0")));

  const projection = geoConicConformal()
    .rotate([-15, 0])
    .parallels([42, 60])
    .fitExtent(
      [
        [-10, 30],
        [W + 10, H - 20],
      ],
      { type: "MultiPoint", coordinates: [[-6, 41], [-6, 58], [29, 41], [29, 58], [12, 61]] },
    )
    .clipExtent([
      [-2, -2],
      [W + 2, H + 2],
    ]);
  const path = geoPath(projection).digits(1);

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    `<path d="${path(land)}" fill="${C.land}"/>`,
    `<path d="${focus.map((f) => path(f)).join("")}" fill="${C.focusLand}"/>`,
    `<path d="${path(borders)}" fill="none" stroke="${C.border}" stroke-width="0.9" stroke-linejoin="round"/>`,
    `<path d="${focus.map((f) => path(f)).join("")}" fill="none" stroke="${C.focusBorder}" stroke-opacity="0.55" stroke-width="1.1" stroke-linejoin="round"/>`,
    `</svg>`,
  ].join("\n");
  writeFileSync(`${OUT_SVG}/europe.svg`, svg);
  console.log(`  ${OUT_SVG}/europe.svg  ${(svg.length / 1024).toFixed(0)} kB`);

  const hubs = {};
  for (const [id, h] of Object.entries(data.hubs)) hubs[id] = projection(h.lonlat).map(r1);
  const arc = geoInterpolate(data.hubs.brussels.lonlat, data.hubs.warsaw.lonlat);
  const route = pathData(Array.from({ length: 41 }, (_, i) => projection(arc(i / 40))), { min: 0 });
  return { w: W, h: H, hubs, route };
}

// ---------- run ---------------------------------------------------------------------------------------------------

console.log("Building maps…");
mkdirSync("src/generated", { recursive: true });
mkdirSync(OUT_SVG, { recursive: true });
const views = {
  europe: buildEurope(),
  brussels: await buildCity("brussels", { buildings: true }),
  warsaw: await buildCity("warsaw", { buildings: false }),
};
writeFileSync("src/generated/map-views.json", JSON.stringify(views, null, 1) + "\n");
console.log("Done: src/generated/map-views.json");
