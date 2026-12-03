import { getCollection } from "astro:content";
import type { ImageMetadata } from "astro";
import { interviews as legacy } from "@/data/content";

export type InterviewCard = {
  slug: string;
  title: string;
  person: string;
  topic: string;
  date: string;
  href: string;
  external: boolean;
  photo?: ImageMetadata;
};

/** Every interview, newest first: full-text pieces hosted here plus LinkedIn-only editions. */
export async function getInterviewCards(): Promise<InterviewCard[]> {
  const entries = await getCollection("interviews");
  const hosted: InterviewCard[] = entries.map((e) => ({
    slug: e.id,
    title: e.data.short ?? e.data.title,
    person: e.data.person,
    topic: e.data.topic,
    date: e.data.date,
    href: `/wywiady/${e.id}/`,
    external: false,
    photo: e.data.photo,
  }));
  const linked: InterviewCard[] = legacy.map((l) => ({
    slug: l.slug,
    title: l.title,
    person: `${l.person}, ${l.affiliation}`,
    topic: l.topic,
    date: l.date,
    href: l.url,
    external: true,
  }));
  return [...hosted, ...linked].sort((a, b) => b.date.localeCompare(a.date));
}
