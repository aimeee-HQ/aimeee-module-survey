# Aimeee 媽媽功能心願單

Public mobile survey: https://aimeee-hq.github.io/aimeee-module-survey/

This site runs on GitHub Pages. Submissions are stored privately in a separate Cloudflare D1 database through a Cloudflare Worker. No ChatGPT account, domain, hosting, API or assets are required. The survey includes 16 features, a maximum of five favourites, optional feedback and local draft recovery.

## Build

Run `npm ci`, set `SURVEY_API_URL=https://aimeee-feature-wishlist-api.agnes-iff.workers.dev`, then run `npm run build`. Commit the updated `docs` directory. GitHub Pages serves `main` → `/docs`.

## Backend

The Worker source is `api/worker.ts` and its configuration is `api/wrangler.json`. Authenticate with Cloudflare and run `npx wrangler deploy --config api/wrangler.json`. The existing database is already initialized; do not rerun schema creation against it. For a fresh installation, create a separate D1 database, update its ID in the configuration and execute `api/schema.sql` once.

The endpoint accepts POST requests only; it does not expose saved answers. It validates feature IDs, selection limits, field lengths, overlap, and UUIDs. Retried response IDs are idempotent. CORS permits the GitHub Pages origin. For exporting responses, use the authenticated Cloudflare D1 dashboard or Wrangler; never commit exports to this public repository.

Brand artwork belongs to Aimeee. Feature cards are simplified concept illustrations rather than production app screenshots.

## Admin results

Open https://aimeee-feature-wishlist-api.agnes-iff.workers.dev/admin and use the separately supplied administrator password. Results include module rankings, individual replies, and all-response CSV export. Design-preview selections are not submitted and will not appear here. Existing responses from the earlier ChatGPT-hosted site are not migrated into this independent database.

Admin authentication is stored in the Cloudflare ADMIN_AUTH secret (salted password digest and random session-signing key), never in this repository. Sessions expire after eight hours. Login attempts are limited to ten per IP per fifteen-minute window. Apply api/admin-schema.sql once when installing on a new database. Rotating the secret invalidates existing sessions. Keep downloaded CSV files private.
