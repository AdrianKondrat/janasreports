import type { APIRoute } from "astro";
import { categories } from "@/data/taxonomy";
import { getInterviews, interviewPath, parseTranscript, type Interview } from "@/lib/interviews";
import { site } from "@/data/content";

/**
 * Machine-readable index of every interview: shared metadata once, plus one block per language
 * with translated fields and the transcript split into question/answer turns.
 * Served at /interviews.json for agents, search indexes and other tooling.
 */
export const GET: APIRoute = async () => {
  const [pl, en] = await Promise.all([getInterviews("pl"), getInterviews("en")]);
  const byId = new Map<string, Partial<Record<"pl" | "en", Interview>>>();
  for (const i of pl) byId.set(i.id, { ...byId.get(i.id), pl: i });
  for (const i of en) byId.set(i.id, { ...byId.get(i.id), en: i });

  const language = (i?: Interview) =>
    i && {
      url: `${site.url}${interviewPath(i.lang, i.id)}`,
      title: i.title,
      summary: i.dek ?? null,
      role: i.role ?? null,
      sourceUrl: i.sourceUrl ?? null,
      transcript: parseTranscript(i.markdown),
    };

  const interviews = [...byId.entries()]
    .map(([id, v]) => {
      const base = (v.en ?? v.pl)!;
      return {
        id,
        date: base.iso,
        interviewee: base.interviewee,
        organization: base.organization ?? null,
        interviewer: base.interviewer,
        categories: base.categories,
        tags: base.tags,
        photo: base.photo?.src || base.photoUrl ? `${site.url}${base.photo?.src ?? base.photoUrl}` : null,
        languages: Object.fromEntries(
          (["pl", "en"] as const).flatMap((l) => (v[l] ? [[l, language(v[l])]] : [])),
        ),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const body = {
    generated: new Date().toISOString(),
    count: interviews.length,
    categories: Object.entries(categories).map(([slug, label]) => ({ slug, ...label })),
    interviews,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
