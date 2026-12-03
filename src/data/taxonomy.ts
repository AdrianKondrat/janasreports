/**
 * Fixed list of interview categories, with labels in both site languages.
 * Keep the slugs in sync with the `categories` select in `.pages.yml` — the slug is what is
 * stored in each interview file, the label is what readers see.
 */
export const categories = {
  lobbying: { en: "Lobbying & advocacy", pl: "Lobbing i rzecznictwo" },
  "eu-institutions": { en: "EU institutions", pl: "Instytucje UE" },
  defence: { en: "Defence & security", pl: "Obronność i bezpieczeństwo" },
  finance: { en: "Finance & banking", pl: "Finanse i bankowość" },
  "energy-climate": { en: "Energy & climate", pl: "Energia i klimat" },
  "digital-tech": { en: "Digital & tech", pl: "Cyfryzacja i technologie" },
  trade: { en: "Trade & competitiveness", pl: "Handel i konkurencyjność" },
  labour: { en: "Labour & social affairs", pl: "Rynek pracy i sprawy społeczne" },
  geopolitics: { en: "Geopolitics", pl: "Geopolityka" },
} as const;

export type CategorySlug = keyof typeof categories;
export const categorySlugs = Object.keys(categories) as [CategorySlug, ...CategorySlug[]];
export const categoryLabel = (slug: CategorySlug, lang: "pl" | "en") => categories[slug][lang];
