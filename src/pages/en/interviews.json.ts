import type { APIRoute } from "astro";
import { categories } from "@/data/taxonomy";
import { getEnglishInterviews, isoDate, parseTranscript } from "@/lib/interviews-en";
import { site } from "@/data/content";

/**
 * Machine-readable index of the English interviews — one record per interview with metadata,
 * categories, tags and the transcript split into question/answer turns.
 * Served at /en/interviews.json for agents, search indexes and other tooling.
 */
export const GET: APIRoute = async () => {
  const entries = await getEnglishInterviews();
  const body = {
    generated: new Date().toISOString(),
    language: "en",
    count: entries.length,
    categories: Object.entries(categories).map(([slug, label]) => ({ slug, label })),
    interviews: entries
      .filter((e) => !e.data.draft)
      .map((e) => {
        const d = e.data;
        return {
          id: e.id,
          url: `${site.url}/en/interviews/${e.id}/`,
          title: d.title,
          summary: d.dek ?? null,
          date: isoDate(d.date),
          interviewee: { name: d.interviewee, role: d.role ?? null, organization: d.organization ?? null },
          interviewer: d.interviewer,
          categories: d.categories,
          tags: d.tags,
          sourceUrl: d.source_url ?? null,
          photo: d.photo ? `${site.url}${d.photo}` : null,
          transcript: parseTranscript(e.body ?? ""),
        };
      }),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
