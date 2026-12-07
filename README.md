# Pronoia — Freelance LLC under Jingtix

Marketing site mockup for **Pronoia LLC**, the freelance operating company linked to **Jingtix**, the parent brand established in 2026.

**Branch:** `cursor/pronoia-0d8e` — local develop / preview only. Do not merge to `main` (production is the Oriana portfolio).

## Stack

- [Astro](https://astro.build/) 5
- Tailwind CSS v4
- React islands (available when needed)
- Node **22+** (see `.nvmrc`)

## Local develop environment

This is a Node project — `node_modules` is the local isolate (same role as a Python `venv`).

```bash
# one-time / when deps change
npm run setup

# hot-reload develop server
npm run develop
```

Then open [http://127.0.0.1:4321](http://127.0.0.1:4321).

`npm run setup` will:

1. Prefer Node from `.nvmrc` (via nvm when available)
2. Install dependencies with `npm ci`
3. Create `.env` from `.env.example` if missing

### Environment variables

Copy `.env.example` → `.env` and adjust:

| Variable | Purpose |
| --- | --- |
| `PUBLIC_SITE_URL` | Canonical site URL for Astro |
| `PUBLIC_CONTACT_EMAIL` | Contact page mailto + display |
| `PUBLIC_FORMSPREE_ENDPOINT` | Contact form POST target |

`.env` is gitignored. Production values can be set in Vercel project settings.

### Other commands

```bash
npm run build     # production build → dist/
npm run preview   # serve the production build locally
```

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Pronoia hero + Jingtix relationship + offerings |
| `/about` | Brand story and company structure |
| `/services` | Freelance services and engagement process |
| `/contact` | Inquiry form + email |

`/work` redirects to `/services`.

## Production

Vercel deploys from `main`. Production homepage (existing project): [oriana-portfolio.vercel.app](https://oriana-portfolio.vercel.app).
