import { getCollection } from "astro:content";
import type { ImageMetadata } from "astro";
import { Marked } from "marked";
import { getImage } from "astro:assets";
import { interviews as legacy } from "@/data/content";
import { categoryLabel, type CategorySlug } from "@/data/taxonomy";

export type Lang = "pl" | "en";
const LANGS: Lang[] = ["pl", "en"];

/** Photos uploaded through Pages CMS live in src/assets/interviews so Astro can optimise them. */
const images = import.meta.glob<{ default: ImageMetadata }>("/src/assets/interviews/*.{jpg,jpeg,png,webp,avif}");

export type Interview = {
  id: string;
  lang: Lang;
  /** Languages this interview is available in (has a transcript). */
  available: Lang[];
  title: string;
  /** Short headline for cards. */
  short: string;
  dek?: string;
  role?: string;
  interviewee: string;
  organization?: string;
  interviewer: string;
  date: Date;
  iso: string;
  photo?: ImageMetadata;
  photoUrl?: string;
  photoAlt?: string;
  categories: CategorySlug[];
  tags: string[];
  sourceUrl?: string;
  markdown: string;
  draft: boolean;
};

const clean = (s?: string) => (s && s.trim() ? s.trim() : undefined);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

async function resolvePhoto(path?: string): Promise<Pick<Interview, "photo" | "photoUrl">> {
  if (!path) return {};
  const key = path.startsWith("/") ? path : `/${path}`;
  const loader = images[key];
  if (loader) return { photo: (await loader()).default };
  return { photoUrl: path };
}

/** Interviews that have a transcript in `lang`, newest first. Drafts are visible only in `astro dev`. */
export async function getInterviews(lang: Lang): Promise<Interview[]> {
  const entries = await getCollection("interviews", ({ data }) => import.meta.env.DEV || !data.draft);
  const out: Interview[] = [];
  for (const e of entries) {
    const d = e.data;
    const markdown = clean(d.transcript[lang]);
    if (!markdown) continue;
    const other: Lang = lang === "pl" ? "en" : "pl";
    const title = clean(d.title[lang]) ?? clean(d.title[other]) ?? e.id;
    out.push({
      id: e.id,
      lang,
      available: LANGS.filter((l) => clean(d.transcript[l])),
      title,
      short: clean(d.short[lang]) ?? title,
      dek: clean(d.dek[lang]),
      role: clean(d.role[lang]),
      interviewee: d.interviewee,
      organization: d.organization,
      interviewer: d.interviewer,
      date: d.date,
      iso: isoDate(d.date),
      ...(await resolvePhoto(d.photo)),
      photoAlt: clean(d.photo_alt[lang]),
      categories: d.categories,
      tags: d.tags,
      sourceUrl: clean(d.source_url[lang]),
      markdown,
      draft: d.draft,
    });
  }
  return out.sort((a, b) => b.date.valueOf() - a.date.valueOf());
}

export const interviewPath = (lang: Lang, id: string) =>
  lang === "pl" ? `/wywiady/${id}/` : `/en/interviews/${id}/`;

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Markdown -> HTML. Images inserted in the CMS (stored as /src/assets/interviews/…) are optimised
 * with Astro; an image on its own line becomes a <figure>, and its title (if any) the caption.
 */
export async function renderMarkdown(md: string): Promise<string> {
  const optimised = new Map<string, { src: string; width?: number; height?: number }>();
  const paths = new Set([...md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]));
  for (const p of paths) {
    const loader = images[p.startsWith("/") ? p : `/${p}`];
    if (!loader) continue;
    const meta = (await loader()).default;
    const img = await getImage({ src: meta, width: Math.min(1280, meta.width), format: "webp" });
    optimised.set(p, { src: img.src, width: img.attributes.width, height: img.attributes.height });
  }
  const marked = new Marked({
    gfm: true,
    renderer: {
      image({ href, title, text }) {
        const o = optimised.get(href);
        const dims = o?.width && o?.height ? ` width="${o.width}" height="${o.height}"` : "";
        const img = `<img src="${esc(o?.src ?? href)}" alt="${esc(text)}"${dims} loading="lazy" decoding="async">`;
        return title ? `<figure>${img}<figcaption>${esc(title)}</figcaption></figure>` : `<figure>${img}</figure>`;
      },
      paragraph({ tokens }) {
        if (tokens.length === 1 && tokens[0].type === "image") return this.parser.parseInline(tokens);
        return false;
      },
    },
  });
  return marked.parse(md, { async: false }) as string;
}

// ---- Cards (homepage + archives) -------------------------------------------------------------

export type InterviewCard = {
  slug: string;
  title: string;
  person: string;
  topic: string;
  date: string;
  href: string;
  external: boolean;
  photo?: ImageMetadata;
  photoUrl?: string;
};

/** Cards for the homepage/archive. Polish also includes LinkedIn-only editions without a hosted page. */
export async function getInterviewCards(lang: Lang): Promise<InterviewCard[]> {
  const hosted: InterviewCard[] = (await getInterviews(lang)).map((i) => ({
    slug: i.id,
    title: i.short,
    person: [i.interviewee, i.organization].filter(Boolean).join(", "),
    topic: i.categories.length ? categoryLabel(i.categories[0], lang) : lang === "pl" ? "Wywiad" : "Interview",
    date: i.iso,
    href: interviewPath(lang, i.id),
    external: false,
    photo: i.photo,
    photoUrl: i.photoUrl,
  }));
  const linked: InterviewCard[] =
    lang === "pl"
      ? legacy.map((l) => ({
          slug: l.slug,
          title: l.title,
          person: `${l.person}, ${l.affiliation}`,
          topic: l.topic,
          date: l.date,
          href: l.url,
          external: true,
        }))
      : [];
  return [...hosted, ...linked].sort((a, b) => b.date.localeCompare(a.date));
}

// ---- Transcript as structured data (for the JSON feed / agents) ------------------------------

export type Turn = { speaker: "intro" | "interviewer" | "interviewee"; text: string };

const stripMd = (s: string) =>
  s
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1$2")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\\([\\`*_{}\[\]()#+\-.!>])/g, "$1")
    .trim();

/**
 * Splits a transcript into question/answer turns. Convention: a paragraph that is entirely bold
 * is a question; everything after it (until the next question) is the interviewee's answer.
 * A fully italic first paragraph is the intro.
 */
export function parseTranscript(body: string): Turn[] {
  const turns: Turn[] = [];
  for (const block of body.split(/\n\s*\n/)) {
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
