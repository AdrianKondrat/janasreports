# Janas Reports EU

Website for **Janas Reports EU — Przebijanie brukselskiej bańki**, interviews and analysis from Brussels by Jakub James Janas.

Built with Astro 7, React 19 islands, shadcn/ui (Radix), Tailwind CSS v4 and TypeScript.

## Develop

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

## Where things live

| Path | What |
| --- | --- |
| `src/data/content.ts` | Interviews, analyses, video episodes, links |
| `src/i18n/ui.ts` | PL / EN interface strings |
| `src/components/HomePage.astro` | Page layout and sections |
| `src/components/NewsletterForm.tsx` | Newsletter signup (React island) |
| `src/components/MobileNav.tsx` | Mobile menu (shadcn Sheet) |
| `src/components/ui/` | shadcn/ui components |

Routes: `/` (Polish) and `/en/` (English).

## Newsletter

Set `PUBLIC_NEWSLETTER_ENDPOINT` to a POST endpoint that accepts `{ "email": "..." }`.
Without it, the form sends readers to the LinkedIn newsletter.
