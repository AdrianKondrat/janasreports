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

## Newsletter (MailerLite)

Pages: `/newsletter/` and `/en/newsletter/` (copy in `src/data/newsletter.ts`).

### Sign-up form
In MailerLite create two groups, **Newsletter PL** and **Newsletter EN**, and one *embedded form* per group
(Forms → Embedded forms → enable double opt-in). From each form's code copy the URL inside
`fetch("…/subscribe")` and set it as a build variable on the host (see `.env.example`):
`PUBLIC_MAILERLITE_FORM_PL` and `PUBLIC_MAILERLITE_FORM_EN`. Without them the form falls back to the LinkedIn newsletter.

### Automatic email for every new interview
`.github/workflows/newsletter.yml` runs `scripts/newsletter.mjs` after every Pages CMS save that touches
`src/content/interviews/`. It emails the list only when an interview **becomes public** (new file with
`draft` off, `draft` switched off, or a new language transcript added) — plain edits never send anything.
It waits until the live site serves the page, then builds the email from the CMS fields
(title, summary, photo, link) and creates a MailerLite campaign for the matching language group.
A campaign called `Interview · <id> · <lang>` is never created twice.

GitHub → Settings → Secrets and variables → Actions:

| Name | Kind | Value |
| --- | --- | --- |
| `MAILERLITE_API_KEY` | secret | MailerLite → Integrations → API |
| `NEWSLETTER_FROM_EMAIL` | variable | a sender already verified in MailerLite |
| `NEWSLETTER_FROM_NAME` | variable (optional) | default `Jakub Janas \| Janas Reports EU` |
| `NEWSLETTER_GROUP_PL` / `_EN` | variable (optional) | group names, default `Newsletter PL` / `Newsletter EN` |
| `NEWSLETTER_MODE` | variable | `draft` (default: campaign is created, you press Send) or `send` (sent automatically) |
| `SITE_URL` | variable (optional) | default `https://janasreports.eu` |

Re-announce manually: Actions → *Newsletter* → Run workflow → enter the interview file name.
Preview the email locally: `npm run build`, serve `dist/`, then
`DRY_RUN=1 SITE_URL=http://localhost:8099 BEFORE_SHA=<old> AFTER_SHA=<new> node scripts/newsletter.mjs`
(writes `newsletter-preview/*.html`).
