import { parseTurns } from "./text.js";

const MAX_CHARS = 1800; // about 450 tokens of Polish/English text

/** Splits long text at paragraph boundaries into pieces of at most MAX_CHARS. */
function splitParagraphs(text) {
  const pieces = [];
  let cur = "";
  for (const p of text.split(/\n\s*\n/)) {
    if (cur && cur.length + p.length + 2 > MAX_CHARS) {
      pieces.push(cur);
      cur = p;
    } else cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur) pieces.push(cur);
  return pieces;
}

/**
 * One chunk per interview question + answer (split further if the answer is long, repeating the question),
 * plus one "summary" chunk (title, summary, role, tags) and one "intro" chunk if the transcript has an intro.
 * `embedText` is what gets embedded (has the guest/title header); `text` is what the model and the UI show.
 *
 * @param {{id: string, lang: "pl"|"en", interviewee: string, organization?: string, title: string,
 *          dek?: string, role?: string, tags?: string[], categories?: string[] (bilingual labels), transcript: string}} i
 */
export function chunkInterview(i) {
  const who = i.organization ? `${i.interviewee} (${i.organization})` : i.interviewee;
  const header = `${who} — ${i.title}`;
  const base = { itemId: i.id, type: "interview", lang: i.lang, heading: header };
  const chunks = [];

  chunks.push({
    ...base,
    id: `${i.id}:${i.lang}:summary`,
    kind: "summary",
    anchor: null,
    text: [i.title, i.dek, i.role && `${i.interviewee}, ${i.role}`, i.tags?.length && `Tags: ${i.tags.join(", ")}`,
      i.categories?.length && `Categories: ${i.categories.join(", ")}`]
      .filter(Boolean)
      .join("\n"),
    embedText: `${header}\n${i.dek ?? ""}\n${(i.tags ?? []).join(", ")}\n${(i.categories ?? []).join(", ")}`,
  });

  const turns = parseTurns(i.transcript);
  const intro = turns.find((t) => t.speaker === "intro");
  if (intro)
    chunks.push({ ...base, id: `${i.id}:${i.lang}:intro`, kind: "intro", anchor: null, text: intro.text, embedText: `${header}\n${intro.text}` });

  let q = 0;
  for (let n = 0; n < turns.length; n++) {
    if (turns[n].speaker !== "interviewer") continue;
    q++;
    const question = turns[n].text;
    const answer = turns[n + 1]?.speaker === "interviewee" ? turns[n + 1].text : "";
    if (!answer) continue;
    const parts = splitParagraphs(answer);
    parts.forEach((part, pi) => {
      const suffix = parts.length > 1 ? `.${pi + 1}` : "";
      const text = `Q: ${question}\nA: ${part}`;
      chunks.push({
        ...base,
        id: `${i.id}:${i.lang}:q${q}${suffix}`,
        kind: "qa",
        anchor: `q-${q}`,
        text,
        embedText: `${header}\n${text}`,
      });
    });
  }
  return chunks;
}

/** One small chunk per item that has no transcript (TikTok videos, external articles). */
export function chunkLight({ id, type, lang = "pl", title, topics = [], extra = "" }) {
  const text = [title, extra, topics.length && `Topics: ${topics.join(", ")}`].filter(Boolean).join("\n");
  return { itemId: id, type, lang, id: `${id}:${lang}:item`, kind: "item", anchor: null, text, embedText: text };
}
