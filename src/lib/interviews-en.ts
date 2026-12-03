import { getCollection, type CollectionEntry } from "astro:content";

export type EnglishInterview = CollectionEntry<"interviewsEn">;

/** Published interviews, newest first. Drafts are visible only in `astro dev`. */
export async function getEnglishInterviews(): Promise<EnglishInterview[]> {
  const all = await getCollection("interviewsEn", ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export type Turn = { speaker: "intro" | "interviewer" | "interviewee"; text: string };

const stripMd = (s: string) =>
  s
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1$2")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\\([\\`*_{}\[\]()#+\-.!>])/g, "$1")
    .trim();

/**
 * Turns the Markdown body into question/answer turns (plus an optional italic intro).
 * Convention used in the CMS: a paragraph that is entirely bold is a question;
 * everything else (until the next question) is the interviewee's answer.
 */
export function parseTranscript(body: string): Turn[] {
  const turns: Turn[] = [];
  for (const block of body.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || /^#{1,6}\s/.test(text)) continue;
    const isQuestion = /^\*\*[^*].*\*\*$/s.test(text) && !text.slice(2, -2).includes("**");
    const isIntro = turns.length === 0 && /^\*[^*].*\*$/s.test(text);
    const speaker = isQuestion ? "interviewer" : isIntro ? "intro" : "interviewee";
    const clean = stripMd(text);
    const last = turns[turns.length - 1];
    if (!isQuestion && last && last.speaker === "interviewee") last.text += "\n\n" + clean;
    else turns.push({ speaker, text: clean });
  }
  return turns;
}
