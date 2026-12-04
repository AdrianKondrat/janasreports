import { chatStream, embed } from "./openrouter.js";
import { FOOTER_MARKER, buildMessages, resolveFooter, splitFooter, unverifiedQuotes } from "./prompt.js";
import { loadIndex, rankItems, search } from "./retrieve.js";

export { loadIndex };

/** Hides the JSON footer from streamed text (holds back a tail in case the marker is split across chunks). */
export function footerFilter(rawWrite) {
  // Some models write citations as 【2】 instead of [2]; normalise so the UI can link them.
  const write = (t) => rawWrite(t.replace(/【/g, "[").replace(/】/g, "]"));
  let pending = "";
  let hidden = false;
  return {
    push(delta) {
      if (hidden) return;
      pending += delta;
      const at = pending.indexOf(FOOTER_MARKER);
      if (at !== -1) {
        const out = pending.slice(0, at).trimEnd();
        if (out) write(out);
        hidden = true;
        pending = "";
        return;
      }
      const keep = FOOTER_MARKER.length - 1;
      if (pending.length > keep) {
        write(pending.slice(0, -keep));
        pending = pending.slice(-keep);
      }
    },
    end() {
      if (!hidden && pending) write(pending);
      pending = "";
    },
  };
}

/**
 * One chatbot turn, shared by the terminal CLI and the /api/chat endpoint:
 * retrieve (hybrid when possible) -> one grounded chat call -> parse + validate the footer.
 *
 * @param {{ix: ReturnType<typeof loadIndex>, catalog: object[],
 *          env: {OPENROUTER_API_KEY?: string, CHAT_MODEL?: string, FALLBACK_MODEL?: string, OPENROUTER_BASE_URL?: string},
 *          question: string, history?: {role: string, content: string}[], lang: "pl"|"en", k?: number,
 *          allowLogging?: boolean, onText?: (t: string) => void, onWarn?: (m: string) => void, signal?: AbortSignal}} o
 */
export async function answer({ ix, catalog, env, question, history = [], lang, k = 6, allowLogging = false, onText, onWarn, signal }) {
  const apiKey = (env.OPENROUTER_API_KEY ?? "").trim();
  const baseUrl = env.OPENROUTER_BASE_URL || undefined;
  const prevUser = [...history].reverse().find((m) => m.role === "user")?.content;
  const retrievalQuery = question.length < 40 && prevUser ? `${prevUser} ${question}` : question;

  let queryVec;
  let retrieval = "keyword";
  if (ix.hasVectors && apiKey) {
    try {
      [queryVec] = await embed([retrievalQuery], { apiKey, baseUrl, model: ix.meta.model, dimensions: ix.meta.dimensions || undefined, prefix: ix.meta.queryPrefix });
      retrieval = "hybrid";
    } catch (e) {
      onWarn?.(`query embedding failed, using keyword search only: ${String(e.message).slice(0, 140)}`);
    }
  }
  const hits = search(ix, { query: retrievalQuery, queryVec, lang, k });
  const suggested = rankItems(ix, { query: retrievalQuery, queryVec, lang }).slice(0, 5).map((r) => r.itemId);
  const messages = buildMessages({ catalog, hits, suggested, history: history.slice(-6), question, lang });

  const filter = footerFilter((t) => onText?.(t));
  const result = await chatStream({
    apiKey, baseUrl, model: (env.CHAT_MODEL ?? "").trim(), fallbackModel: (env.FALLBACK_MODEL ?? "").trim() || undefined,
    messages, allowDataCollection: allowLogging, onToken: (t) => filter.push(t), signal,
  });
  filter.end();

  const { prose, meta } = splitFooter(result.text);
  const resolved = resolveFooter(meta, hits, catalog, lang);
  return {
    prose, ...resolved, meta, hits, suggested, messages, retrieval,
    badQuotes: unverifiedQuotes(prose, hits), footerOk: Boolean(meta), model: result.model, usage: result.usage,
  };
}
