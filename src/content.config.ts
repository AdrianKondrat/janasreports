import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { categorySlugs } from "./data/taxonomy";

/**
 * Full-text interviews and reports from the "Przebijanie brukselskiej bańki" series,
 * originally published on Euronews. One Markdown file per piece.
 */
const interviews = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/interviews" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Shorter headline for cards; falls back to `title`. */
      short: z.string().optional(),
      dek: z.string(),
      person: z.string(),
      topic: z.string(),
      date: z.string(),
      photo: image(),
      source: z.string().url().optional(),
    }),
});

/**
 * English interview transcripts, edited through Pages CMS (see `.pages.yml`).
 * Body = rich text: every question is a fully bold paragraph, answers are normal paragraphs.
 */
const interviewsEn = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/interviews-en" }),
  schema: z.object({
    title: z.string(),
    dek: z.string().optional(),
    interviewee: z.string(),
    role: z.string().optional(),
    organization: z.string().optional(),
    interviewer: z.string().default("Jakub Janas"),
    date: z.coerce.date(),
    /** Path inside /public, e.g. /interviews/photo.jpg (uploaded via Pages CMS). */
    photo: z.string().optional(),
    photo_alt: z.string().optional(),
    categories: z.array(z.enum(categorySlugs)).default([]),
    tags: z.array(z.string()).default([]),
    source_url: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { interviews, interviewsEn };
