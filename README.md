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

1. Create a Supabase project and enable phone authentication/OTP and email
   magic links in its Auth settings. Configure the relevant trusted SMS/email
   providers and redirect URLs for the local and deployed origins.
2. Apply `supabase/migrations/202612050001_marketplace.sql`, then
   `supabase/migrations/202612050002_structured_search.sql`, then
   `supabase/migrations/202612050003_trust_safety.sql` in order. These
   migrations create profile, seller, listing, search and trust tables; RLS
   policies; image storage; aliases; and the structured search and moderation
   functions. Review the SQL and back up any existing project before applying
   them.
3. Copy `.env.example` to `.env.local` and set
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the
   Supabase project API settings. Never expose a service-role key to the
   browser or commit credentials.
4. Install dependencies and start the app:

   ```sh
   npm install
   npm run dev
   ```

Without these settings, browsing shows a clear marketplace setup state and
publishing stays disabled. Supabase auth providers and production database
access are required to exercise signup and real listing submissions.

## Marketplace behavior

- Phone OTP is the publishing verification path. Email magic-link sign-in is
  available as a fallback but does not authorize publishing.
- Listings require structured device fields and device type, a Pakistan
  city/area, PKR price, condition, PTA status for phones, and 1–8
  seller-uploaded images.
- The server generates listing titles from brand/model/variant, stores only an
  optional last-four IMEI suffix, and submits new listings in
  `pending_review`. Seller notes are not used in search.
- Listing images must be JPEG, PNG or WebP up to 5 MB each and use the public
  `listing-images` bucket. Only owner-scoped uploads are allowed.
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
```

The Vercel build runs `next build` only. It does not create schema, seed
records, delete data, or mutate the production database. Apply reviewed SQL
migrations explicitly and only after checking project ownership and backups.
- Global response headers are configured in `next.config.ts`; listing photos
  use Next.js image optimization and allow only the configured Supabase
  `listing-images` path. Private app routes are excluded from search crawling.

## Audit and logs

`AUDIT.md` records the repository and deployed homepage audit, with unknown
production facts called out. `PLAN.md` describes the target schema, phases,
search requirements and launch gates. `.agent-logs/` and its capture hooks are
preserved.
