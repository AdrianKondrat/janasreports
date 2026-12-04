const BASE = "https://openrouter.ai/api/v1";

/**
 * Embeds texts through OpenRouter's embeddings endpoint (OpenAI-compatible).
 * @param {string[]} texts
 * `dimensions` is applied client-side (keep the first N values; the index/query code L2-normalises afterwards),
 * because OpenRouter does not list `dimensions` as a supported parameter for every embedding model.
 * `prefix` is prepended to every text (asymmetric models such as NVIDIA Nemotron want "query: " / "passage: ").
 * @param {{apiKey: string, model: string, dimensions?: number, prefix?: string, batch?: number, site?: string, baseUrl?: string}} o
 * @returns {Promise<number[][]>}
 */
export async function embed(texts, { apiKey, model, dimensions, prefix = "", batch = 48, site = "https://janasreports.eu", baseUrl }) {
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set");
  const out = [];
  for (let i = 0; i < texts.length; i += batch) {
    const input = texts.slice(i, i + batch).map((t) => prefix + t);
    const body = { model, input, encoding_format: "float" };
    const res = await fetch(`${baseUrl || BASE}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": site,
        "X-Title": "Janas Reports chatbot",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`OpenRouter embeddings ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const json = await res.json();
    const data = [...json.data].sort((a, b) => a.index - b.index);
    if (data.length !== input.length) throw new Error("OpenRouter returned a different number of embeddings than inputs");
    for (const d of data) out.push(dimensions && d.embedding.length > dimensions ? d.embedding.slice(0, dimensions) : d.embedding);
  }
  return out;
}

/**
 * Streaming chat completion through OpenRouter, with model fallback ("models" array) and, by default,
 * `provider.data_collection: "deny"` so prompts are only sent to providers that do not store/train on them.
 * Calls onToken(delta) for every piece of text; resolves with the full text and token usage when present.
 * @param {{apiKey: string, model: string, fallbackModel?: string, messages: object[], maxTokens?: number,
 *          temperature?: number, allowDataCollection?: boolean, reasoningEffort?: string, site?: string,
 *          onToken?: (t: string) => void, signal?: AbortSignal}} o
 */
export async function chatStream({
  apiKey, model, fallbackModel, messages, maxTokens = 1200, temperature = 0.2,
  allowDataCollection = false, reasoningEffort = "low", site = "https://janasreports.eu", baseUrl, onToken, signal,
}) {
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not set");
  if (!model) throw new Error("CHAT_MODEL is not set");
  const body = {
    messages, stream: true, temperature, max_tokens: maxTokens,
    provider: { data_collection: allowDataCollection ? "allow" : "deny" },
    ...(reasoningEffort ? { reasoning: { effort: reasoningEffort } } : {}),
    ...(fallbackModel ? { models: [model, fallbackModel] } : { model }),
  };
  const res = await fetch(`${baseUrl || BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "HTTP-Referer": site, "X-Title": "Janas Reports chatbot" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`OpenRouter chat ${res.status}: ${(await res.text()).slice(0, 400)}`);

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", text = "", usage = null, usedModel = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue; // also skips ": OPENROUTER PROCESSING" keep-alives
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      let j;
      try { j = JSON.parse(data); } catch { continue; }
      if (j.error) throw new Error(`OpenRouter stream error: ${JSON.stringify(j.error).slice(0, 300)}`);
      usedModel = j.model ?? usedModel;
      if (j.usage) usage = j.usage;
      const delta = j.choices?.[0]?.delta?.content;
      if (delta) { text += delta; onToken?.(delta); }
    }
  }
  return { text, usage, model: usedModel };
}
