# Aimeee 媽媽功能心願單

Public mobile survey: https://aimeee-hq.github.io/aimeee-module-survey/

This site runs on GitHub Pages. Submissions are stored privately in a separate Cloudflare D1 database through a Cloudflare Worker. No ChatGPT account, domain, hosting, API or assets are required. The survey includes 16 illustrated features, optional 1–10 heart ratings and comments for each feature, optional feedback, local draft recovery and a public aggregate leaderboard.

## Build

Run `npm ci`, set `SURVEY_API_URL=https://aimeee-feature-wishlist-api.agnes-iff.workers.dev`, then run `npm run build`. Commit the updated `docs` directory. GitHub Pages serves `main` → `/docs`.

## Backend

The Worker source is `api/worker.ts` and its configuration is `api/wrangler.json`. Authenticate with Cloudflare and run `npx wrangler deploy --config api/wrangler.json`. The existing database is already initialized; do not rerun schema creation against it. For a fresh installation, create a separate D1 database, update its ID in the configuration and execute `api/schema.sql` once.

The response endpoint accepts POST requests only. The rankings endpoint exposes aggregate v3 scores only, never individual saved answers. The API validates feature IDs, score ranges, field lengths and UUIDs; legacy submissions retain their selection-limit and overlap checks. Retried response IDs are idempotent. CORS permits the GitHub Pages origin. For exporting responses, use the authenticated Cloudflare D1 dashboard or Wrangler; never commit exports to this public repository.

Brand artwork belongs to Aimeee. Feature cards are simplified concept illustrations rather than production app screenshots.

## Admin results

Open https://aimeee-feature-wishlist-api.agnes-iff.workers.dev/admin and use the separately supplied administrator password. Results include module rankings, individual replies, and all-response CSV export. Design-preview scores are not submitted and will not appear here. Existing responses from the earlier ChatGPT-hosted site are not migrated into this independent database.

Admin authentication is stored in the Cloudflare ADMIN_AUTH secret (salted password digest and random session-signing key), never in this repository. Sessions expire after eight hours. Login attempts are limited to ten per IP per fifteen-minute window. Apply api/admin-schema.sql once when installing on a new database. Rotating the secret invalidates existing sessions. Keep downloaded CSV files private.

## AI illustration review branch

Branch: `aimeee-module-illustrations`, based on `main`. Each of the 16 survey modules has a dedicated AI-generated illustration in `public/modules/`; the exact generation prompts are in `module-image-prompts.json`. Images use a consistent warm editorial style and are optimized as 768 × 512 WebP files.

Run `npm ci`, then `SURVEY_PREVIEW=1 npm run build` and `python3 -m http.server 4173 --directory preview --bind 127.0.0.1`. Open http://localhost:4173. This local preview uses a separate browser draft and never submits answers. It writes to ignored `preview/`, leaving `docs/` for the approved production build.

After preview approval, use the existing production build command above and open a pull request. Merging to `main` publishes `docs/`; do not merge before approval. The illustration assets are preserved in the ten-heart rating update described below.

## Ten-heart ratings and public rankings (review only)

The survey displays optional scores from 1 to 10 for every module. Ten filled hearts means very useful. Historical explicit 0 scores remain intact and continue to count in averages; unrated modules do not affect averages. There is no five-module limit. Preview rankings are clearly marked sample data and never read or write the production database. Production rankings use only submitted v3 ratings and show averages and rating counts, not individual feedback or demographics. Counts represent submitted responses, not authenticated unique people.

`GET /api/rankings` returns only `{ modules: [{ id, average, count }], totalResponses }`; an unrated module has `average: null, count: 0`. The client orders by average descending, then rating count descending. Exact ties share a rank.

After approval, deployment order is: back up the existing database, apply `api/ratings-migration.sql` once to the existing database, deploy the updated Worker, then rebuild `docs/` and open the frontend PR. Do not rerun `api/schema.sql` against the existing database. The migration adds an empty JSON ratings column and retains all old answers. Fresh installations use the updated schema directly and skip the migration. Legacy POST clients remain supported. The authenticated admin view and CSV export include new ratings while keeping legacy selection rankings separate. None of these production steps have been performed for the preview.

Validation: Node.js 22.16+ with `node --test tests/ratings.test.mjs tests/draft.test.mjs` exercises migration/legacy compatibility, full-module scoring, invalid input rejection, retry idempotency, aggregate privacy, admin/CSV compatibility and ranking failures using an in-memory SQLite database.

## Compact sequential flow

Only one module is mounted at a time. Choosing a heart score stays on the module so the visitor can add an optional comment, then choose Next. The last module opens optional feedback and score review. Previous/next navigation and review edits preserve both scores and comments. Completing a review edit returns to feedback. Ratings, comments and module position are saved locally; feedback and public rankings have separate hash routes. The compact layout replaces the long hero, grid and sticky selection bar. All ten hearts remain on one row.

## Welcome and answer protection

The default entry opens a brief branded welcome screen using the official website background and 3D cat. Visitors start or resume the questionnaire with one button. Modules begin with family activities, competitions and school search. The survey rates proposed features; no quiz or task must be completed.

Existing scores cannot be cleared by the no-fit option: it is available only with zero rated modules and never deletes ratings. Draft restoration preserves valid scores even if a stale no-fit flag is present. Draft module IDs keep the same question open after reordering, including migration of older index-based drafts.

## Per-module comments

Each module has an optional 500-character comment field in place of the explicit zero-score option. Visitors may submit comments without ratings; comment-only modules do not affect leaderboard averages. Comments are stored by stable module ID, restored with drafts, and shown only in the authenticated admin reply view and CSV export. Older v2/v3 clients without comments remain supported.

The production comments migration was applied on 2026-12-09 after a private backup. Do not rerun `api/module-comments-migration.sql` on the existing database. The additive migration preserves every existing response and rating. Fresh installations use `api/schema.sql` and skip this migration. Deploy the Worker before publishing frontend builds that submit comments; retain the existing secrets.

## Family survey copy and artwork

The survey imports the 16 proposed titles, complete descriptions and embedded illustrations from the supplied `Family_Survey_精簡版.pdf`. The page-to-module mapping and source checksum are recorded in `module-content-source.json`. The original generation prompts in `module-image-prompts.json` describe the earlier artwork. PDF images retain their original dimensions and are converted to WebP for the website.

Descriptions initially show up to three lines, with an expand/collapse control when the text is longer. The full wording remains available. Stable module IDs, order, heart ratings, comments and draft recovery are unchanged; no database migration is required. Module image URLs include an artwork version so returning visitors receive the new illustrations. Rebuild `docs/` after approved updates; preview builds remain separate.

## Small response total on rankings

The ranking header shows only the total number of successfully stored survey responses, without a visible label. The API counts all stored submissions, including legacy, partial-rating, comment-only and no-fit answers; repeated response IDs remain idempotent. This is a response count rather than a count of authenticated unique people. Previews use the sample total 38 alongside the existing sample rankings. Only the aggregate total is public; individual replies remain private. No database migration is needed.
