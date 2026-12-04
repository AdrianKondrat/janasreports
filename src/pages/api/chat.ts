import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { site } from "@/data/content";
import catalogJson from "@/generated/catalog.json";
import indexJson from "@/generated/rag-index.json";
import { checkLimits } from "@/lib/rag/limits.js";
import { answer, loadIndex } from "@/lib/rag/pipeline.js";

/**
 * POST /api/chat  { messages: [{role: "user"|"assistant", content}], lang: "pl"|"en" }
 * -> text/event-stream with JSON events:
 *    {type:"token", t}                      streamed answer text
 *    {type:"final", sources, recommend, action, brief, booking}   cards for the UI, validated server-side
 *    {type:"error", code}                   "rate_limited" | "not_configured" | "upstream"
 * Runs in the Worker; every other page stays prerendered.
 */
export const prerender = false;

const raw = env as unknown as Record<string, string | undefined>;
// Cloudflare does not let the same name be used for a build secret and a runtime secret, so production uses
// OPENROUTER_RUNTIME_KEY here; locally (.dev.vars) the plain OPENROUTER_API_KEY still works.
const cfg: Record<string, string | undefined> = { ...raw, OPENROUTER_API_KEY: raw.OPENROUTER_RUNTIME_KEY || raw.OPENROUTER_API_KEY };
let ix: ReturnType<typeof loadIndex> | undefined;
const getIndex = () => (ix ??= loadIndex(indexJson as any));
const catalog = (catalogJson as { items: any[] }).items;

const MAX_BODY = 8_000;
const MAX_QUESTION = 500;
const MAX_ANSWER_ECHO = 1_500;

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return !import.meta.env.PROD; // browsers always send Origin on POST; allow bare curl only in dev
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function bookingFor(brief: Record<string, string> | null) {
  const email = site.email || null;
  const subject = brief?.type ? `Collaboration: ${brief.type}` : "Collaboration enquiry";
  const body = brief ? Object.entries(brief).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n") : "";
  return {
    url: site.bookingUrl || null,
    mailto: email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null,
    linkedin: site.linkedinUrl,
  };
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!sameOrigin(request)) return json(403, { error: "forbidden" });
  if (!cfg.OPENROUTER_API_KEY || !cfg.CHAT_MODEL) return json(503, { error: "not_configured" });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { error: "too_large" });
  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "bad_json" });
  }
  const lang = body?.lang === "en" ? "en" : "pl";
  const msgs = Array.isArray(body?.messages) ? body.messages : [];
  const clean = msgs
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m: any) => ({ role: m.role as "user" | "assistant", content: String(m.content).trim().slice(0, m.role === "user" ? MAX_QUESTION : MAX_ANSWER_ECHO) }))
    .filter((m: any) => m.content);
  const last = clean[clean.length - 1];
  if (!last || last.role !== "user") return json(400, { error: "no_question" });
  if (String(msgs[msgs.length - 1]?.content ?? "").trim().length > MAX_QUESTION) return json(400, { error: "too_long", max: MAX_QUESTION });
  const history = clean.slice(0, -1).slice(-6);

  const ip = request.headers.get("cf-connecting-ip") ?? clientAddress ?? "unknown";
  const limit = checkLimits(ip, { perDay: Number(cfg.CHAT_DAILY_LIMIT) || 2000 });
  if (!limit.ok) return json(429, { error: "rate_limited" }, { "Retry-After": String(limit.retryAfter) });

  const enc = new TextEncoder();
  const started = Date.now();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(o)}\n\n`));
      try {
        const r = await answer({
          ix: getIndex(),
          catalog,
          env: cfg,
          question: last.content,
          history,
          lang,
          signal: request.signal,
          onText: (t: string) => send({ type: "token", t }),
          onWarn: (m: string) => console.warn("[chat]", m),
        });
        send({ type: "final", sources: r.sources, recommend: r.recommend, action: r.action, brief: r.brief, booking: r.action === "booking" ? bookingFor(r.brief) : null });
        // Privacy: no IP, no question text (set CHAT_LOG_QUESTIONS=1 to log it while tuning).
        console.log("[chat]", JSON.stringify({
          ms: Date.now() - started, model: r.model, retrieval: r.retrieval, hits: r.hits.map((h: any) => h.chunk.id),
          cites: r.sources.length, recs: r.recommend.length, action: r.action, footerOk: r.footerOk, badQuotes: r.badQuotes.length,
          usage: r.usage ?? null, ...(cfg.CHAT_LOG_QUESTIONS === "1" ? { q: last.content } : {}),
        }));
      } catch (e: any) {
        if (!request.signal.aborted) {
          console.error("[chat] upstream error:", String(e?.message ?? e).slice(0, 400));
          send({ type: "error", code: "upstream" });
        }
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
};

// Anything but POST: no cached or indexed responses, no information.
export const ALL: APIRoute = () => json(405, { error: "method_not_allowed" }, { Allow: "POST" });
