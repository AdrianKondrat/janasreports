/**
 * Fixed list of categories for English interviews.
 * Keep in sync with the `categories` select in `.pages.yml` — the slug is what is stored in
 * each interview's front matter, the label is what readers see.
 */
export const categories = {
  lobbying: "Lobbying & advocacy",
  "eu-institutions": "EU institutions",
  defence: "Defence & security",
  finance: "Finance & banking",
  "energy-climate": "Energy & climate",
  "digital-tech": "Digital & tech",
  trade: "Trade & competitiveness",
  labour: "Labour & social affairs",
  geopolitics: "Geopolitics",
} as const;

export type CategorySlug = keyof typeof categories;
export const categorySlugs = Object.keys(categories) as [CategorySlug, ...CategorySlug[]];
