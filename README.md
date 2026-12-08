# TechDrop

TechDrop is a tech-only marketplace for Pakistan. The storefront displays only
active seller-created listings. There is no demo catalog, seeded account,
fabricated review, stock counter or sample supply; an empty marketplace is
expected until sellers publish real devices.

## Stack

- Next.js App Router, TypeScript, React and Tailwind CSS
- Supabase Auth, Postgres and Storage
- PostgreSQL RLS and structured listing columns
- Zod request-boundary validation
- Playwright and axe end-to-end/accessibility checks

## Configure Supabase

1. Create a Supabase project and enable email authentication in its Auth
   settings. Configure a trusted email provider, redirect URLs for the local
   and deployed origins, and a magic-link template that also renders the
   six-digit code (`{{ .Token }}`), as in `supabase/templates/magic_link.html`.
2. Apply migrations `202612050001_marketplace.sql` through
   `202612080001_email_verified_gate.sql` in order. They create profile,
   seller, listing, search, trust and reference-catalog tables; RLS policies;
   image storage; aliases; and the structured search, moderation and
   image-fingerprint functions. The device catalog is reference taxonomy, not
   listing inventory. Review the SQL and back up any existing project before
   applying them.
3. Copy `.env.example` to `.env.local` and set
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the
   Supabase project API settings, plus `NEXT_PUBLIC_SITE_URL` to the canonical
   app origin (`http://localhost:3000` locally; HTTPS in production). Never
   expose a service-role key to the browser or commit credentials.
4. Install dependencies and start the app:

   ```sh
   npm install
   npm run dev
   ```

Without these settings, browsing shows a clear marketplace setup state and
publishing stays disabled. Supabase auth providers and production database
access are required to exercise signup and real listing submissions.

## Marketplace behavior

- A confirmed email is the publishing and contacting verification path.
  Sign-in delivers a link and a six-digit code; an unconfirmed account can
  browse but cannot publish, upload listing photos or contact sellers.
- Listings require structured device fields and device type, a Pakistan
  city/area, PKR price, condition, PTA status for phones, and 1–10
  seller-uploaded images.
- The server generates listing titles from brand/model/variant, stores only an
  optional last-four IMEI suffix, and submits new listings in
  `pending_review`. Seller notes are not used in search.
- Listing images must be JPEG, PNG or WebP up to 5 MB each. They upload to a
  private quarantine bucket, are decoded and re-encoded as WebP on the server,
  then stored in the public `listing-images` bucket. The pipeline strips
  metadata, caps dimensions and records perceptual fingerprints. Uploads
  require a confirmed email and a server-only service role key.
- Search results and public details include only `active` listings. New
  submissions enter `pending_review` and require administrator approval.
- Browse search parses Unicode-normalized brand/model/category/device type,
  variant, PTA, city/area and PKR price terms. Explicit brand/model filters
  are hard constraints; model typo fallback stays within the selected brand.
  Search uses Postgres full-text and `pg_trgm`, returns database-derived facets
  and counts, and records minimized query/zero-result events. Model alias
  coverage is intentionally limited to the curated entries in the migration.
- Signed-in users can save zero-result searches. Saved alerts are stored
  privately, but notification delivery is not active yet.
- Moderators can review pending listings and reports at `/admin`. The initial
  administrator must be granted explicitly by a trusted database operator in
  `admin_users`; no administrator account is seeded. Actions require a reason
  and are recorded in moderation history.
- Active listings expose a report control and participant-only messaging.
  Chat blocks email addresses and strings containing ten or more digits, with
  per-user message limits. Listing status changes close related conversations.
  These database controls take effect only after the third migration is
  applied; the application has not been connected to a production database.
- No escrow/card payment is integrated or promised. Buyers and sellers must
  agree on a safe local transaction.

## Commands

```sh
npm run lint
npm run build
npm run test:api
npm run test:e2e
npm run test:a11y
npm run security:client-bundle
npm run test:unit
npm run test:staging-security
```

The Vercel build runs `next build` only. It does not create schema, seed
records, delete data, or mutate the production database. Apply reviewed SQL
migrations explicitly and only after checking project ownership and backups.
The client bundle scanner needs a completed build and checks configured
server-only secret values against emitted browser assets.
- Global response headers are configured in `next.config.ts`; listing photos
  use Next.js image optimization and allow only the configured Supabase
  `listing-images` path. Private app routes are excluded from search crawling.
- Production API requests require Upstash Redis configuration; limits fail
  closed if the shared store is absent or unavailable. Sign-in link and code
  requests use generic responses to reduce account enumeration.
- Vercel schedules orphan-upload reaping daily at 03:00 UTC, within the Hobby
  cron limit. This cleanup schedule does not replace expiry or retention
  policies for marketplace listings and analytics.
- The optional staging-security Playwright test requires a dedicated Supabase
  project, HTTPS Vercel preview, Upstash Redis and four test accounts. Set the
  `STAGING_*` variables in `.env.example` and explicitly confirm the
  non-production project before running `npm run test:staging-security`.
  User A and B must have confirmed email addresses, User A's seller profile
  must be pending, the unverified user must have an unconfirmed email, and the
  admin must already have an explicit `admin_users` grant.
  Listings, images, reports, messages and test conversation data are cleaned
  up; append-only moderation history and minimized anonymous search events
  intentionally remain. Never run this test against production.
- The `database` and `marketplace-local` GitHub Actions jobs use the pinned
  Supabase CLI and a fresh local database; they need no hosted Supabase,
  Upstash or Vercel credentials. The local production-mode suite
  creates temporary `e2e-` accounts and listings, checks upload ownership,
  expiry, search, moderation and orphan-image reaping, then verifies fixture
  cleanup. Its isolated local-only teardown truncates the append-only
  moderation table. `TEST_TARGET=local` rejects non-local app/database
  addresses and requires an explicit non-production confirmation. These CI
  assertions are not evidence until the corresponding workflow run passes.

## Audit and logs

`AUDIT.md` records the repository and deployed homepage audit, with unknown
production facts called out. `PLAN.md` describes the target schema, phases,
search requirements and launch gates. `.agent-logs/` and its capture hooks are
preserved.
