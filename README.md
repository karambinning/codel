# Codel

The daily ASCII code puzzle. Each day there's a target picture: write `draw(x, y)` to recreate it in 6 runs.
December 2026 is the **Advent Edition**: 25 doors, red/green/white with gold accents. From 26 December it switches to 3 daily puzzles (easy/medium/hard) in the cyan theme. The festive look stays until 6 January.

- `public/`: static site (no build step, no dependencies, no third-party requests)
- `public/js/puzzles.js`: all 25 advent doors + the daily pool. Every target is produced by a reference `draw()`, so every puzzle is solvable
- `api/handler.js`: the API, shared by Cloudflare Pages Functions (`functions/`) and the local Node server (`server.mjs`)
- `schema.sql`: database (Cloudflare D1 / SQLite)
- `marketing/`: launch kit, videos, daily door cards (`scripts/make_assets.py` regenerates them)

## Run locally

```bash
npm run dev          # http://localhost:8787  (Node 22.5+, uses built-in SQLite)
npm test
```

On localhost you can time-travel with `?date=2026-12-14` (ignored on any other host).

## Live (GitHub Pages)

https://karambinning.github.io/codel/ is the static site, published from `public/` by `.github/workflows/pages.yml` on every push to `main`.
GitHub Pages has no backend, so on that mirror the game, studio and local stats all work, but the **global board and community gallery are offline** until an API is connected:

1. Deploy the API to Cloudflare (below). Set `ALLOWED_ORIGIN` to `https://karambinning.github.io`
2. In `public/index.html`, set `<meta name="codel-api" content="https://codel.pages.dev/">` (your Pages URL) and push

## Deploy (Cloudflare Pages + D1, free tier)

```bash
npx wrangler login
npm run db:create                     # copy the database_id into wrangler.toml
npm run db:migrate
npx wrangler pages project create codel --production-branch main
npx wrangler pages secret put ADMIN_KEY --project-name codel    # long random string, 16+ chars
npx wrangler pages secret put IP_SALT --project-name codel      # another random string
npm run deploy
```

Then in the Cloudflare dashboard: **Pages → codel → Custom domains** to add your domain, and set `ALLOWED_ORIGIN` (Settings → Variables) to `https://yourdomain`. Bind the D1 database as `DB` if the dashboard doesn't pick it up from `wrangler.toml`.

## Safety and privacy built in

- Player code runs in a Web Worker. Network/storage APIs are removed, the worker's CSP is `connect-src 'none'`, and it is killed after 1.5s.
- Strict CSP and security headers (`public/_headers`). No inline scripts, no third-party anything.
- The server re-scores every result from the submitted output, so client-side scores are never trusted. Only one result per player per puzzle counts, and future doors are rejected.
- Rate limits use a salted IP hash. Raw IPs are never stored. No accounts or cookies, only a random player id in localStorage.
- Gallery: titles and names go through a profanity filter, art renders as text only and never runs others' code automatically, there's a report button (3 reports auto-hide), and admin endpoints exist:
  - `GET /api/admin/reports`
  - `POST /api/admin/art/:id/hide|show|delete`
  - header `x-admin-key: <ADMIN_KEY>`
- `/privacy` and `/terms` pages (contact goes through GitHub issues).

## Launch checklist

- [x] Static site live on GitHub Pages
- [ ] Optional: custom domain
- [ ] D1 created + migrated, `ADMIN_KEY` and `IP_SALT` secrets set, `ALLOWED_ORIGIN` set
- [ ] `IP_SALT` is a long random secret (without it, IP hashes use a public default and could be reversed)
- [ ] Narrow `connect-src` in `public/index.html` from `https://*.pages.dev` to the real API origin
- [ ] Protect the `main` branch (require the test check) and turn on private vulnerability reporting
- [ ] Add a private contact (email) to `privacy.html` for data requests, and pick a licence for the repo
- [ ] Trademark search on the name "Codel" before any paid or commercial use
- [ ] Play door 1 on the live site on a phone and a laptop; check the share text and global stats
- [ ] Post the teaser + door 1–3 cards (see `marketing/LAUNCH_KIT.md`)
