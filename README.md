# Aimeee 媽媽功能心願單

Public mobile survey: https://questexwebteam.github.io/aimeee-feature-wishlist/

This site runs on GitHub Pages. Submissions are stored privately in a separate Cloudflare D1 database through a Cloudflare Worker. No ChatGPT account, domain, hosting, API or assets are required. The survey includes 16 features, a maximum of five favourites, optional feedback and local draft recovery.

## Build

Run `npm ci`, set `SURVEY_API_URL=https://aimeee-feature-wishlist-api.agnes-iff.workers.dev`, then run `npm run build`. Commit the updated `docs` directory. GitHub Pages serves `main` → `/docs`.

## Backend

The Worker source is `api/worker.ts` and its configuration is `api/wrangler.json`. Authenticate with Cloudflare and run `npx wrangler deploy --config api/wrangler.json`. The existing database is already initialized; do not rerun schema creation against it. For a fresh installation, create a separate D1 database, update its ID in the configuration and execute `api/schema.sql` once.

The endpoint accepts POST requests only; it does not expose saved answers. It validates feature IDs, selection limits, field lengths, overlap, and UUIDs. Retried response IDs are idempotent. CORS permits the GitHub Pages origin. For exporting responses, use the authenticated Cloudflare D1 dashboard or Wrangler; never commit exports to this public repository.

Brand artwork belongs to Aimeee. Feature cards are simplified concept illustrations rather than production app screenshots.
