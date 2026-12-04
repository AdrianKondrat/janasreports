import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Minus, Plus, Search, X } from "lucide-react";

/**
 * Knowledge graph of interviews, videos and topics. Dependency-free canvas renderer.
 * The layout is precomputed at build time (scripts/build-graph.mjs), so this only draws fixed
 * coordinates and handles pan / zoom / hover / selection.
 */

type Lang = "pl" | "en";
type L = { pl: string; en: string };
type NodeType = "cat" | "int" | "vid" | "ext" | "tag";
/** Copy key for a node: Instagram videos have their own label and "open" text. */
const kindKey = (n: { t: NodeType; p?: "tt" | "ig" }): NodeType | "vig" => (n.t === "vid" && n.p === "ig" ? "vig" : n.t);
type GNode = {
  id: string;
  t: NodeType;
  /** Platform of a video node: tt = TikTok, ig = Instagram. */
  p?: "tt" | "ig";
  c: string | null;
  l: L;
  who?: string | null;
  d?: string;
  u?: Partial<L>;
  s?: L | null;
  kw?: string;
  x: number;
  y: number;
  r: number;
};
type Graph = {
  size: [number, number];
  categories: { id: string; l: L; fill: string; stroke: string }[];
  neutral: [string, string];
  nodes: GNode[];
  edges: [number, number, 0 | 1 | 2 | 3, number][];
};

const INK = "#1a1b1f";
const PAPER = "#f7f4ed";
const FONT = '"Roboto Condensed Variable", "Arial Narrow", sans-serif';

const T = {
  pl: {
    search: "Szukaj osoby, tematu, instytucji…",
    all: "Wszystkie",
    kinds: { cat: "Temat", int: "Wywiad", vid: "Wideo · TikTok", vig: "Wideo · Instagram", ext: "Wywiad · LinkedIn", tag: "Hasło" } as Record<NodeType | "vig", string>,
    legend: { int: "Wywiad", vid: "Wideo", ext: "Zewnętrzny", tag: "Hasło" },
    open: { int: "Czytaj wywiad", vid: "Oglądaj na TikToku", vig: "Oglądaj na Instagramie", ext: "Czytaj na LinkedIn" } as Record<string, string>,
    related: "Powiązane",
    inTopic: "W tym temacie",
    withTag: "Wywiady z tym hasłem",
    hint: "Przeciągnij, aby przesuwać · Ctrl + scroll, aby przybliżać",
    hintTouch: "Przeciągnij i uszczypnij, aby przesuwać i przybliżać",
    empty: "Kliknij węzeł, aby zobaczyć szczegóły i powiązania.",
    zoomIn: "Przybliż",
    zoomOut: "Oddal",
    reset: "Resetuj widok",
    clear: "Wyczyść",
    close: "Zamknij",
    aria: "Graf wiedzy: wywiady, wideo i tematy połączone podobieństwem treści. Ta sama zawartość jest dostępna jako lista poniżej.",
    loading: "Ładowanie grafu…",
    failed: "Nie udało się wczytać grafu. Lista poniżej zawiera tę samą zawartość.",
    matches: (n: number) => `${n} ${n === 1 ? "wynik" : "wyników"}`,
  },
  en: {
    search: "Search a person, topic, institution…",
    all: "All",
    kinds: { cat: "Topic", int: "Interview", vid: "Video · TikTok", vig: "Video · Instagram", ext: "Interview · LinkedIn", tag: "Keyword" } as Record<NodeType | "vig", string>,
    legend: { int: "Interview", vid: "Video", ext: "External", tag: "Keyword" },
    open: { int: "Read the interview", vid: "Watch on TikTok", vig: "Watch on Instagram", ext: "Read on LinkedIn" } as Record<string, string>,
    related: "Related",
    inTopic: "In this topic",
    withTag: "Interviews with this keyword",
    hint: "Drag to pan · Ctrl + scroll to zoom",
    hintTouch: "Drag and pinch to pan and zoom",
    empty: "Select a node to see details and connections.",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    reset: "Reset view",
    clear: "Clear",
    close: "Close",
    aria: "Knowledge graph: interviews, videos and topics linked by content similarity. The same content is available as a list below.",
    loading: "Loading graph…",
    failed: "Could not load the graph. The list below has the same content.",
    matches: (n: number) => `${n} ${n === 1 ? "match" : "matches"}`,
  },
};

const mix = (hex: string, w: number) => {
  // blend a #rrggbb colour toward white by w (0..1)
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * w));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

export default function KnowledgeGraph({ lang }: { lang: Lang }) {
  const t = T[lang];
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [graph, setGraph] = useState<Graph | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [coarse, setCoarse] = useState(false);

  // mutable render state (kept out of React state so panning does not re-render)
  const view = useRef({ k: 1, tx: 0, ty: 0, w: 0, h: 0, dpr: 1 });
  const hover = useRef<number | null>(null);
  const clock = useRef({ start: 0, reduced: false });
  const live = useRef<{ x: number; y: number; a: number }[]>([]);
  const running = useRef(false); // true while the animation loop is drawing every frame
  const raf = useRef(0);
  const ui = useRef({ selected: null as number | null, query: "", cat: null as string | null });
  ui.current = { selected, query: query.trim().toLowerCase(), cat };

  // ---- data ----
  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    fetch("/knowledge-graph.json")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((g: Graph) => setGraph(g))
      .catch(() => setFailed(true));
  }, []);

  const derived = useMemo(() => {
    if (!graph) return null;
    const adj: number[][] = graph.nodes.map(() => []);
    for (const [a, b] of graph.edges) (adj[a].push(b), adj[b].push(a));
    const colors = new Map(graph.categories.map((c) => [c.id, c]));
    // Appearance schedule: topic hubs first, then interviews, then the rest, all in by ~3 s.
    // Pseudo-random but deterministic, so every visit builds up the same way.
    const rnd = (i: number, k: number) => {
      const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    let hubN = 0;
    const at = graph.nodes.map((n, i) => {
      if (n.t === "cat") return 0.05 * hubN++;
      if (n.t === "int") return 0.35 + rnd(i, 1) * 0.9;
      if (n.t === "ext") return 0.8 + rnd(i, 2) * 1.0;
      if (n.t === "tag") return 0.9 + rnd(i, 3) * 1.2;
      return 0.9 + rnd(i, 4) * 1.5;
    });
    // a node grows out of its parent (its topic hub when it has one)
    const parent = graph.nodes.map((n, i) => {
      if (n.t === "cat") return -1;
      const hub = adj[i].find((j) => graph.nodes[j].t === "cat");
      return hub ?? adj[i][0] ?? -1;
    });
    // slow, individual drift: amplitude in px, angular speeds in rad/s (periods of roughly 7-16 s)
    const amp = { cat: 4, int: 6, ext: 7, vid: 7.5, tag: 6 } as Record<NodeType, number>;
    const drift = graph.nodes.map((n, i) => ({
      ax: amp[n.t] * (0.6 + rnd(i, 5) * 0.6),
      ay: amp[n.t] * (0.6 + rnd(i, 6) * 0.6),
      wx: 0.4 + rnd(i, 7) * 0.5,
      wy: 0.4 + rnd(i, 8) * 0.5,
      px: rnd(i, 9) * Math.PI * 2,
      py: rnd(i, 10) * Math.PI * 2,
    }));
    return { adj, colors, at, parent, drift };
  }, [graph]);

  const colorOf = useCallback(
    (n: GNode) => {
      const c = n.c ? derived?.colors.get(n.c) : null;
      return c ? ([c.fill, c.stroke] as const) : ([graph!.neutral[0], graph!.neutral[1]] as const);
    },
    [derived, graph],
  );

  const text = useCallback((n: GNode) => n.l[lang] || n.l.pl, [lang]);
  const shortLabel = useCallback(
    (n: GNode) => (n.t === "int" || n.t === "ext" ? (n.who?.split(" · ")[0] ?? text(n)) : n.t === "tag" ? `#${text(n)}` : text(n)),
    [text],
  );

  // ---- active (highlighted) set ----
  const highlight = useCallback((): Set<number> | null => {
    if (!graph || !derived) return null;
    const { selected, query, cat } = ui.current;
    const focus = hover.current ?? selected;
    if (focus != null) return new Set([focus, ...derived.adj[focus]]);
    if (!query && !cat) return null;
    const out = new Set<number>();
    graph.nodes.forEach((n, i) => {
      const inCat = !cat || n.c === cat || n.id === `cat:${cat}`;
      const hay = (n.kw ?? `${n.l.pl} ${n.l.en}`.toLowerCase()) + (n.t === "cat" || n.t === "tag" ? ` ${n.l.pl} ${n.l.en}`.toLowerCase() : "");
      if (inCat && (!query || hay.includes(query))) out.add(i);
    });
    if (cat) // tags that belong to interviews of the active topic stay visible
      graph.nodes.forEach((n, i) => {
        if (n.t === "tag" && derived.adj[i].some((j) => out.has(j))) out.add(i);
      });
    return out;
  }, [graph, derived]);

  // ---- drawing ----
  const draw = useCallback((now: number = performance.now()) => {
    raf.current = 0;
    const cv = canvas.current;
    if (!cv || !graph || !derived) return;
    const ctx = cv.getContext("2d")!;
    const v = view.current;
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    ctx.clearRect(0, 0, v.w, v.h);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, v.w, v.h);

    const set = highlight();
    const dim = (i: number) => (set && !set.has(i) ? 0.14 : 1);
    const t = clock.current.reduced ? 99 : (now - clock.current.start) / 1000;
    const prog = (i: number) => Math.max(0, Math.min(1, (t - derived.at[i]) / 0.6));
    const easeOut = (q: number) => 1 - Math.pow(1 - q, 3);
    const backOut = (q: number) => 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2);
    const still = clock.current.reduced;
    const base = (i: number) => ({ x: graph.nodes[i].x * v.k + v.tx, y: graph.nodes[i].y * v.k + v.ty });
    const pos = graph.nodes.map((_, i) => {
      const b = base(i);
      const q = prog(i);
      const e = easeOut(q);
      const par = derived.parent[i];
      const from = par >= 0 ? base(par) : b;
      const d = derived.drift[i];
      const f = still ? 0 : Math.min(1, q * 1.5); // drift fades in with the node
      return {
        x: from.x + (b.x - from.x) * e + Math.sin(t * d.wx + d.px) * d.ax * f,
        y: from.y + (b.y - from.y) * e + Math.cos(t * d.wy + d.py) * d.ay * f,
        a: q,
      };
    });
    live.current = pos;
    const rad = (n: GNode, i = -1) => Math.max(n.t === "tag" ? 3 : 3.5, n.r * Math.sqrt(v.k)) * (i >= 0 ? 0.45 + 0.55 * backOut(prog(i)) : 1);

    // edges
    for (const [a, b, kind, w] of graph.edges) {
      const A = graph.nodes[a], B = graph.nodes[b];
      const alpha = Math.min(dim(a), dim(b)) * Math.min(pos[a].a, pos[b].a) ** 2;
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(pos[a].x, pos[a].y);
      ctx.lineTo(pos[b].x, pos[b].y);
      ctx.setLineDash(kind === 1 ? [3, 4] : []);
      if (kind === 0 || kind === 1) {
        const hub = A.t === "cat" ? A : B;
        ctx.strokeStyle = colorOf(hub)[1];
        ctx.globalAlpha = alpha * (kind === 0 ? 0.55 : 0.4);
        ctx.lineWidth = 1.4;
      } else if (kind === 2) {
        ctx.strokeStyle = "#8e8a7e";
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = 1;
      } else {
        ctx.strokeStyle = INK;
        ctx.globalAlpha = alpha * (0.1 + (w - 0.4) * 0.5);
        ctx.lineWidth = 0.8 + (w - 0.4) * 2.4;
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // nodes: back to front (small first) so hubs and interviews stay on top
    const order = graph.nodes.map((_, i) => i).sort((a, b) => graph.nodes[a].r - graph.nodes[b].r);
    const active = hover.current ?? ui.current.selected;
    for (const i of order) {
      const n = graph.nodes[i];
      const [fill, stroke] = colorOf(n);
      const r = rad(n, i);
      if (pos[i].a <= 0.01) continue;
      ctx.globalAlpha = dim(i) * Math.min(1, pos[i].a * 1.6);
      ctx.beginPath();
      if (n.t === "ext") {
        const s = r * 1.15;
        ctx.moveTo(pos[i].x, pos[i].y - s);
        ctx.lineTo(pos[i].x + s, pos[i].y);
        ctx.lineTo(pos[i].x, pos[i].y + s);
        ctx.lineTo(pos[i].x - s, pos[i].y);
        ctx.closePath();
      } else ctx.arc(pos[i].x, pos[i].y, r, 0, Math.PI * 2);
      ctx.fillStyle = n.t === "vid" ? mix(fill, 0.25) : n.t === "cat" ? fill : fill;
      ctx.fill();
      ctx.lineWidth = n.t === "cat" ? 2.2 : n.t === "int" ? 1.8 : 1.2;
      ctx.strokeStyle = n.t === "vid" ? mix(stroke, 0.1) : stroke;
      ctx.stroke();
      if (i === ui.current.selected) {
        ctx.beginPath();
        ctx.arc(pos[i].x, pos[i].y, r + 5, 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    }

    // labels
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    const hot = set;
    const label = (i: number, size: number, weight: number, upper: boolean) => {
      const n = graph.nodes[i];
      let s = shortLabel(n);
      if (upper) s = s.toUpperCase();
      if (s.length > 34) s = s.slice(0, 33).trimEnd() + "…";
      ctx.font = `${weight} ${size}px ${FONT}`;
      if (upper) (ctx as any).letterSpacing = "0.06em";
      else (ctx as any).letterSpacing = "0px";
      const y = pos[i].y + rad(n) + 4;
      ctx.globalAlpha = dim(i) * Math.max(0, (pos[i].a - 0.4) / 0.6);
      ctx.lineWidth = 4;
      ctx.strokeStyle = PAPER;
      ctx.strokeText(s, pos[i].x, y);
      ctx.fillStyle = INK;
      ctx.fillText(s, pos[i].x, y);
    };
    // most important labels first; a label is skipped when it would overlap one already placed
    const placed: [number, number, number, number][] = [];
    const tryLabel = (i: number, size: number, weight: number, upper: boolean) => {
      const n = graph.nodes[i];
      const s = shortLabel(n);
      const w = Math.min(s.length, 34) * size * (upper ? 0.62 : 0.5);
      const x0 = pos[i].x - w / 2, y0 = pos[i].y + rad(n) + 4;
      if (pos[i].a < 0.5) return;
      const box: [number, number, number, number] = [x0, y0, x0 + w, y0 + size + 2];
      if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) return;
      placed.push(box);
      label(i, size, weight, upper);
    };
    const focused = hover.current != null || ui.current.selected != null || !!ui.current.query || !!ui.current.cat;
    const want = (n: GNode, i: number): [number, number, number, boolean, number] | null => {
      const inSet = !!hot?.has(i);
      if (n.t === "cat") return [v.w < 640 ? 11 : 13, 700, 0, true, 0];
      if (n.t === "int") return [v.w < 640 ? 11.5 : 12.5, 600, 0, false, 1];
      if (n.t === "ext" && (v.k > 1.5 || inSet)) return [11.5, 500, 0, false, 2];
      if (n.t === "tag" && (v.k > 1.25 || inSet)) return [11, 500, 0, false, 3];
      if (n.t === "vid" && (v.k > 2.4 || (inSet && focused))) return [11, 500, 0, false, 4];
      return null;
    };
    const queue = graph.nodes
      .map((n, i) => ({ i, w: want(n, i) }))
      .filter((q): q is { i: number; w: [number, number, number, boolean, number] } => q.w !== null)
      .sort((a, b) => (a.i === (hover.current ?? ui.current.selected) ? -1 : b.i === (hover.current ?? ui.current.selected) ? 1 : a.w[4] - b.w[4]));
    for (const { i, w } of queue) if (!set || set.has(i) || graph.nodes[i].t === "cat") tryLabel(i, w[0], w[1], w[3]);
    (ctx as any).letterSpacing = "0px";
    ctx.globalAlpha = 1;
  }, [graph, derived, highlight, colorOf, shortLabel]);

  // While the loop runs it redraws every frame anyway; otherwise (reduced motion, off-screen) redraw on demand.
  const invalidate = useCallback(() => {
    if (running.current || raf.current) return;
    raf.current = requestAnimationFrame((ts) => draw(ts));
  }, [draw]);

  // fitted view: room at the sides for the topic labels, which are wider than their circles
  const fitted = useCallback(() => {
    const v = view.current, g = graph!;
    const padX = v.w < 640 ? 70 : 110, padY = v.w < 640 ? 44 : 56;
    const k = Math.min((v.w - padX * 2) / g.size[0], (v.h - padY * 2) / g.size[1]);
    return { k, tx: (v.w - g.size[0] * k) / 2, ty: (v.h - g.size[1] * k) / 2 };
  }, [graph]);
  const fit = useCallback(() => {
    if (graph) Object.assign(view.current, fitted());
  }, [graph, fitted]);

  // size + fit + intro
  useEffect(() => {
    const el = wrap.current, cv = canvas.current;
    if (!el || !cv || !graph) return;
    let first = true;
    const resize = () => {
      const r = el.getBoundingClientRect();
      const v = view.current;
      v.w = r.width;
      v.h = r.height;
      v.dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * v.dpr);
      cv.height = Math.round(r.height * v.dpr);
      if (first) fit();
      invalidate();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    first = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    clock.current = { start: performance.now(), reduced };
    document.fonts?.load(`700 13px ${FONT}`).then(() => invalidate());

    // One rAF loop drives the build-up and the idle drift. It pauses when the map is off-screen or the tab is hidden.
    let id = 0, visible = true;
    const loop = (ts: number) => {
      draw(ts);
      id = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduced || id || !visible || document.hidden) return;
      running.current = true;
      id = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(id);
      id = 0;
      running.current = false;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      visible ? start() : stop();
    });
    io.observe(el);
    const vis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", vis);
    start();
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [graph, fit, invalidate, draw]);

  useEffect(() => invalidate(), [selected, query, cat, invalidate]);

  // ---- interaction ----
  const tween = useRef(0);
  const animateTo = useCallback(
    (k: number, tx: number, ty: number) => {
      cancelAnimationFrame(tween.current);
      const v = view.current;
      const from = { k: v.k, tx: v.tx, ty: v.ty };
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        Object.assign(v, { k, tx, ty });
        return invalidate();
      }
      const start = performance.now();
      const step = (now: number) => {
        const q = Math.min(1, (now - start) / 320);
        const e = 1 - Math.pow(1 - q, 3);
        v.k = from.k + (k - from.k) * e;
        v.tx = from.tx + (tx - from.tx) * e;
        v.ty = from.ty + (ty - from.ty) * e;
        invalidate();
        if (q < 1) tween.current = requestAnimationFrame(step);
      };
      tween.current = requestAnimationFrame(step);
    },
    [invalidate],
  );

  const zoomAt = useCallback(
    (factor: number, px: number, py: number, animate = false) => {
      const v = view.current;
      const k = Math.max(0.5, Math.min(6, v.k * factor));
      const f = k / v.k;
      const tx = px - (px - v.tx) * f, ty = py - (py - v.ty) * f;
      if (animate) animateTo(k, tx, ty);
      else Object.assign(v, { k, tx, ty }), invalidate();
    },
    [animateTo, invalidate],
  );

  const focusNode = useCallback(
    (i: number) => {
      if (!graph) return;
      const v = view.current, n = graph.nodes[i];
      const k = v.k; // pan only; zoom is the reader's choice
      // on wide screens the detail panel covers the right side: aim the node at the left-centre
      const cxs = v.w >= 768 ? (v.w - 340) / 2 : v.w / 2;
      animateTo(k, cxs - n.x * k, v.h / 2 - n.y * k);
    },
    [graph, animateTo],
  );

  const select = useCallback(
    (i: number | null) => {
      setSelected(i);
      if (i != null) focusNode(i);
    },
    [focusNode],
  );

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !graph) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0, last = { x: 0, y: 0 }, pinch = 0;

    const local = (e: PointerEvent | WheelEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const hit = (px: number, py: number) => {
      const v = view.current;
      let best: number | null = null, bd = Infinity;
      graph.nodes.forEach((n, i) => {
        const lp = live.current[i];
        if (lp && lp.a < 0.5) return;
        const x = lp ? lp.x : n.x * v.k + v.tx, y = lp ? lp.y : n.y * v.k + v.ty;
        const r = Math.max(n.t === "tag" ? 3 : 3.5, n.r * Math.sqrt(v.k)) + (coarse ? 10 : 5);
        const d = Math.hypot(px - x, py - y);
        if (d <= r && d - r < bd) (best = i), (bd = d - r);
      });
      return best;
    };
    const down = (e: PointerEvent) => {
      cv.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, local(e));
      moved = 0;
      last = local(e);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
      cancelAnimationFrame(tween.current);
    };
    const move = (e: PointerEvent) => {
      const p = local(e);
      if (pointers.has(e.pointerId)) {
        pointers.set(e.pointerId, p);
        if (pointers.size === 2) {
          const [a, b] = [...pointers.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch) zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
          pinch = d;
          moved = 99;
        } else {
          const dx = p.x - last.x, dy = p.y - last.y;
          moved += Math.abs(dx) + Math.abs(dy);
          if (moved > 6) {
            view.current.tx += dx;
            view.current.ty += dy;
            cv.style.cursor = "grabbing";
            invalidate();
          }
          last = p;
        }
        return;
      }
      const h = hit(p.x, p.y);
      if (h !== hover.current) {
        hover.current = h;
        cv.style.cursor = h != null ? "pointer" : "grab";
        invalidate();
      }
    };
    const up = (e: PointerEvent) => {
      const wasClick = moved <= 6 && pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      cv.style.cursor = hover.current != null ? "pointer" : "grab";
      if (wasClick) {
        const p = local(e);
        const h = hit(p.x, p.y);
        select(h);
      }
    };
    const leave = () => {
      if (hover.current != null) ((hover.current = null), invalidate());
    };
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return; // plain scroll keeps scrolling the page
      e.preventDefault();
      const p = local(e);
      zoomAt(Math.exp(-e.deltaY * 0.01), p.x, p.y);
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("pointerleave", leave);
    cv.addEventListener("wheel", wheel, { passive: false });
    return () => {
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("pointerleave", leave);
      cv.removeEventListener("wheel", wheel);
    };
  }, [graph, coarse, select, zoomAt, invalidate]);

  // Escape closes the panel
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const matchCount = useMemo(() => {
    if (!graph || (!query.trim() && !cat)) return null;
    const q = query.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (n.t === "cat" || n.t === "tag") return false;
      const inCat = !cat || n.c === cat;
      return inCat && (!q || (n.kw ?? "").includes(q));
    }).length;
  }, [graph, query, cat]);

  // ---- panel content ----
  const sel = graph && selected != null ? graph.nodes[selected] : null;
  const related = useMemo(() => {
    if (!graph || !derived || selected == null) return [];
    const n = graph.nodes[selected];
    const idx = derived.adj[selected].filter((j) => graph.nodes[j].t !== "cat" || n.t !== "cat");
    const order: Record<NodeType, number> = { int: 0, ext: 1, vid: 2, tag: 3, cat: 4 };
    return idx.sort((a, b) => order[graph.nodes[a].t] - order[graph.nodes[b].t] || graph.nodes[a].l.pl.localeCompare(graph.nodes[b].l.pl));
  }, [graph, derived, selected]);

  const link = sel && (sel.u?.[lang] ?? sel.u?.pl);
  const external = link?.startsWith("http");
  const selCat = sel?.c && derived?.colors.get(sel.c);

  return (
    <div>
      {/* controls */}
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <label className="relative block min-w-[220px] flex-1 md:max-w-sm">
          <span className="sr-only">{t.search}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/50" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="h-10 w-full rounded-sm border border-ink/20 bg-white pr-3 pl-9 font-condensed text-[16px] outline-none placeholder:text-ink/45 focus:border-eu-deep focus:ring-2 focus:ring-eu/30"
          />
        </label>
        {matchCount != null && (
          <span className="font-condensed text-[14px] text-ink/65" aria-live="polite">
            {t.matches(matchCount)}
            {(query || cat) && (
              <button
                type="button"
                onClick={() => (setQuery(""), setCat(null))}
                className="ml-2 font-bold text-ink underline underline-offset-2 hover:text-eu-deep"
              >
                {t.clear}
              </button>
            )}
          </span>
        )}
      </div>

      {/* topic filter chips */}
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label={t.kinds.cat}>
        <button
          type="button"
          onClick={() => setCat(null)}
          aria-pressed={cat === null}
          className={`rounded-full border px-3 py-1 font-condensed text-[14px] transition-colors ${cat === null ? "border-ink bg-ink text-white" : "border-ink/25 bg-white text-ink/80 hover:border-ink/60"}`}
        >
          {t.all}
        </button>
        {graph?.categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(cat === c.id ? null : c.id)}
            aria-pressed={cat === c.id}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-condensed text-[14px] transition-colors"
            style={{
              borderColor: cat === c.id ? c.stroke : "rgb(26 27 31 / .22)",
              background: cat === c.id ? c.fill : "#fff",
              color: INK,
            }}
          >
            <span className="size-2.5 rounded-full border" style={{ background: c.fill, borderColor: c.stroke }} aria-hidden="true" />
            {c.l[lang]}
          </button>
        ))}
      </div>

      {/* canvas + panel */}
      <div className="relative overflow-hidden rounded-sm border border-ink/15" style={{ background: PAPER }}>
        <div ref={wrap} className="relative h-[460px] w-full md:h-[640px]">
          <canvas ref={canvas} className="absolute inset-0 size-full cursor-grab touch-none" role="img" aria-label={t.aria} />
          {!graph && (
            <p className="absolute inset-0 grid place-items-center font-condensed text-[15px] text-ink/60">
              {failed ? t.failed : t.loading}
            </p>
          )}
          {graph && (
            <>
              <div className="absolute bottom-3 left-3 flex flex-col overflow-hidden rounded-sm border border-ink/20 bg-white shadow-sm">
                <button type="button" aria-label={t.zoomIn} onClick={() => zoomAt(1.4, view.current.w / 2, view.current.h / 2, true)} className="grid size-9 place-items-center hover:bg-mist">
                  <Plus className="size-4" />
                </button>
                <button type="button" aria-label={t.zoomOut} onClick={() => zoomAt(1 / 1.4, view.current.w / 2, view.current.h / 2, true)} className="grid size-9 place-items-center border-t border-ink/15 hover:bg-mist">
                  <Minus className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={t.reset}
                  onClick={() => {
                    const f = fitted();
                    animateTo(f.k, f.tx, f.ty);
                    setSelected(null);
                  }}
                  className="grid h-9 place-items-center border-t border-ink/15 px-2 font-condensed text-[12px] font-bold tracking-wide uppercase hover:bg-mist"
                >
                  1:1
                </button>
              </div>
              <p className="pointer-events-none absolute bottom-3 left-16 hidden font-condensed text-[12.5px] text-ink/55 sm:block">
                {coarse ? t.hintTouch : t.hint}
              </p>
              <ul className="pointer-events-none absolute top-3 left-3 hidden gap-x-3 font-condensed text-[12.5px] text-ink/70 sm:flex" aria-hidden="true">
                <li className="flex items-center gap-1.5"><span className="size-3.5 rounded-full border-2 border-ink/60 bg-white" />{t.legend.int}</li>
                <li className="flex items-center gap-1.5"><span className="size-2 rounded-full border border-ink/60 bg-white" />{t.legend.vid}</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rotate-45 border border-ink/60 bg-white" />{t.legend.ext}</li>
                <li className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-ink/40" />{t.legend.tag}</li>
              </ul>
            </>
          )}
        </div>

        <aside
          aria-live="polite"
          className={`border-t border-ink/15 bg-white md:absolute md:top-3 md:right-3 md:bottom-3 md:w-[320px] md:overflow-y-auto md:rounded-sm md:border md:shadow-[0_12px_32px_-16px_rgba(0,0,0,.35)] ${sel ? "" : "hidden md:hidden"}`}
        >
          {sel && (
            <div className="p-4">
              <div className="mb-2 flex items-start justify-between gap-3">
                <p className="kicker flex items-center gap-2 text-[11.5px] text-ink/70">
                  <span
                    className="size-2.5 rounded-full border"
                    style={{ background: selCat ? selCat.fill : graph!.neutral[0], borderColor: selCat ? selCat.stroke : graph!.neutral[1] }}
                    aria-hidden="true"
                  />
                  {t.kinds[kindKey(sel)]}
                  {selCat && sel.t !== "cat" && <span className="font-normal text-ink/50 normal-case tracking-normal">· {selCat.l[lang]}</span>}
                </p>
                <button type="button" aria-label={t.close} onClick={() => setSelected(null)} className="-mt-1 -mr-1 grid size-7 place-items-center rounded-sm text-ink/60 hover:bg-mist hover:text-ink">
                  <X className="size-4" />
                </button>
              </div>
              <h3 className="font-serif text-[19px] leading-snug font-semibold text-balance">{sel.t === "tag" ? `#${text(sel)}` : text(sel)}</h3>
              {sel.who && <p className="mt-1.5 font-condensed text-[15px] font-bold text-eu-deep">{sel.who}</p>}
              {sel.d && <p className="font-condensed text-[13.5px] text-ink/60">{new Date(sel.d).toLocaleDateString(lang === "pl" ? "pl-PL" : "en-GB", { year: "numeric", month: "long", day: "numeric" })}</p>}
              {sel.s?.[lang] && <p className="mt-3 line-clamp-6 font-serif text-[15px] leading-relaxed text-ink/80">{sel.s[lang]}</p>}
              {link && (
                <a
                  href={link}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="mt-3 inline-flex items-center gap-1 font-condensed text-[15px] font-bold text-ink underline decoration-eu decoration-2 underline-offset-4 hover:text-eu-deep"
                >
                  {t.open[kindKey(sel)]} <ArrowUpRight className="size-4" />
                </a>
              )}
              {related.length > 0 && (
                <div className="mt-4 border-t border-ink/15 pt-3">
                  <p className="kicker mb-2 text-[11.5px] text-ink/70">{sel.t === "cat" ? t.inTopic : sel.t === "tag" ? t.withTag : t.related}</p>
                  <ul className="space-y-0.5">
                    {related.map((j) => {
                      const n = graph!.nodes[j];
                      const [fill, stroke] = colorOf(n);
                      return (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => select(j)}
                            className="flex w-full items-start gap-2 rounded-sm px-1.5 py-1 text-left font-condensed text-[14.5px] leading-snug hover:bg-mist"
                          >
                            <span className="mt-[5px] size-2.5 shrink-0 rounded-full border" style={{ background: fill, borderColor: stroke }} aria-hidden="true" />
                            <span className="min-w-0">
                              {n.who && (n.t === "int" || n.t === "ext") ? (
                                <>
                                  <span className="block truncate font-bold">{n.who.split(" · ")[0]}</span>
                                  <span className="block truncate text-[13px] text-ink/60">{text(n)}</span>
                                </>
                              ) : (
                                <span className="line-clamp-2">{n.t === "tag" ? `#${text(n)}` : text(n)}</span>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
      {!sel && graph && <p className="mt-2 font-condensed text-[14px] text-ink/60 md:hidden">{t.empty}</p>}
    </div>
  );
}
