import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { categorySlugs } from "./data/taxonomy";

/**
 * Interviews, one YAML file per interview holding BOTH languages (edited in Pages CMS, see
 * `.pages.yml`). Translated fields are `{ pl, en }` objects; everything else is shared.
 * `transcript` is Markdown: every question is a fully bold paragraph, answers are normal paragraphs.
 * An interview shows up on the Polish / English site only when its transcript exists in that language.
 */
const localized = z.object({ pl: z.string().optional(), en: z.string().optional() }).default({});

const interviews = defineCollection({
  loader: glob({ pattern: "*.yml", base: "./src/content/interviews" }),
  schema: z.object({
    interviewee: z.string(),
    organization: z.string().optional(),
    interviewer: z.string().default("Jakub Janas"),
    date: z.coerce.date(),
    /** Path to the photo, e.g. /src/assets/interviews/name.jpg (uploaded through Pages CMS). */
    photo: z.string().optional(),
    categories: z.array(z.enum(categorySlugs)).default([]),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // translated
    title: localized,
    short: localized,
    dek: localized,
    role: localized,
    photo_alt: localized,
    source_url: localized,
    transcript: localized,
  }),
});

export const collections = { interviews };
