// Plain ESM (no TS, no path aliases) so the same code runs in Node scripts, Vite/Astro and Workers.

/** Markdown -> plain text for one paragraph (same rules as stripMd in src/lib/interviews.ts). */
export const stripMd = (s) =>
  s
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1$2")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\\([\\`*_{}\[\]()#+\-.!>])/g, "$1")
    .trim();

/**
 * Transcript Markdown -> turns. Convention (see .pages.yml): a fully bold paragraph is a question,
 * a fully italic first paragraph is the intro, everything else is the answer.
 * Mirrors parseTranscript() in src/lib/interviews.ts; consecutive answer paragraphs are merged.
 * @returns {{speaker: "intro"|"interviewer"|"interviewee", text: string}[]}
 */
export function parseTurns(md) {
  const turns = [];
  for (const block of String(md || "").split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || /^#{1,6}\s/.test(text) || /^!\[/.test(text)) continue;
    const isQuestion = /^\*\*[^*].*\*\*$/s.test(text) && !text.slice(2, -2).includes("**");
    const isIntro = turns.length === 0 && /^\*[^*].*\*$/s.test(text);
    const speaker = isQuestion ? "interviewer" : isIntro ? "intro" : "interviewee";
    const last = turns[turns.length - 1];
    if (!isQuestion && last && last.speaker === "interviewee") last.text += "\n\n" + stripMd(text);
    else turns.push({ speaker, text: stripMd(text) });
  }
  return turns;
}

/** Lowercase, strip diacritics (incl. Polish ł) so "Gałązka" matches "galazka". */
export const normalize = (s) =>
  String(s)
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const STOP = new Set(
  (
    "i w we z ze na do o od po za u a ale oraz lub albo ze ze to ta ten te tym tej tego jest sa byl byla bylo by sie nie tak jak co czy " +
    "jakie jaki jaka ktory ktora ktore ktorzy czym kto gdzie kiedy dlaczego przez dla ich jego jej nas nam wy my on ona ono oni " +
    "the a an of to in on for and or is are was were be been it this that these those with as at by from what which who how why when " +
    "do does did about tell me you your can could would should any there their they he she we our"
  ).split(" "),
);

/** Crude prefix "stemmer": good enough for Polish inflection (bank/banki/banków) and English plurals. */
const stem = (t) => (t.length > 5 ? t.slice(0, 5) : t);

export function tokenize(s) {
  return normalize(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map(stem);
}
