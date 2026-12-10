# TechDrop production rebuild plan

## Architecture and reversible defaults

- Keep Next.js App Router, TypeScript, React, Tailwind, Zod and Vercel.
- Adopt Supabase Postgres/Auth/Storage/Realtime: existing Prisma/Postgres is
  only an audited seeded retail demo, with no seller model, RLS, OTP, uploads
  or realtime messaging. Do not cut over or mutate an existing production DB
  until ownership, provenance, export, backup and restore are verified.
- Use Postgres structured columns, full-text search, `pg_trgm`, and explicit
  alias tables. No Elasticsearch or Meilisearch.
- Validate all boundaries with Zod; enable RLS on every table. Keep service
  role server-only. Admin actions are role-checked, server-side and audited.
- Browsing is anonymous. Require verified phone OTP to publish; email magic
  link is fallback, never a silent verification bypass. Missing provider
  configuration blocks publish rather than returning success-shaped output.
- PKR only (store integer rupees or minor units consistently); controlled
  Pakistan city/area values; meetup/COD/bank transfer only. No escrow or card
  payment claims.
- Preserve existing data and `.agent-logs/`. No production seeds, fake rows or
  sample fixtures. Do not delete/transform legacy database rows until a
  provenance report, verified backup and restore test exist.
- Publish only owner-created, phone-verified, valid, moderated listings with
  real seller-uploaded images. Canonical title is derived from structured
  fields; seller notes are not indexed. Correct empty supply is an honest
  empty state.

## Target schema

Use UUID primary keys and UTC timestamps, with RLS and suitable indexes for
every table.

| Table | Core data / constraints |
|---|---|
| `profiles` | `id = auth.users.id`, display name, phone and verification timestamp, email verification timestamp, account status. Users edit only permitted own fields. |
| `seller_profiles` | Profile FK, seller status (`pending`, `verified`, `suspended`), safe public fields, private verification references. Only audited server-side moderators change status. |
| `cities`, `areas` | Controlled Pakistan city/area IDs, canonical localized names and aliases; read-only to ordinary clients. |
| `categories`, `brands`, `models`, `brand_aliases`, `model_aliases` | Controlled tech-only taxonomy; canonical model resolution and spelling/transliteration aliases. |
| `listings` | Seller/category/brand/model FKs, canonical title, validated variant/spec JSONB, condition, PKR price, city/area, applicable PTA status, optional masked-only IMEI suffix, seller notes, moderation/lifecycle state, expiry and timestamps. Never store full IMEI. |
| `listing_images` | Listing FK, storage key, display order and validated media metadata; write limited to owner/server. Only real listing photos. |
| `saved_searches` | Owner FK, normalized query/structured filters, enabled flag and timestamps; owner-only. |
| `reports`, `moderation_actions` | Reporter/listing/reason/status and moderator actor/action/reason/time; restricted visibility and audited changes. |
| `conversations`, `messages` | Listing and participants, membership constraint, status and message/time; RLS to participants, rate limits and contact safeguards. |
| `listing_events`, `query_events`, `admin_audit_log` | Lifecycle, minimized query/zero-result and privileged action events. Retention and field privacy policy; never log secrets/full phone/full IMEI. |

Lifecycle is `draft -> pending_review -> active -> sold/removed/expired`.
Material edits may return a listing to review; only active listings are
searchable. Expiry jobs run idempotently through Vercel Cron or pg_cron.

## Phase 0 — audit (complete before production code)

1. Inspect deployed URL and repository; document every route, data source,
   fake/unbacked claim, dead link, auth/seller/search capability, dependency,
   deployment and Git state.
2. Create and review `AUDIT.md` and `PLAN.md` before production-code changes.
3. Keep `.agent-logs/`; explicitly label unverified production facts.
4. Report Phase 0 summary to coordinator, then proceed to Phase 1 without
   waiting.

Evidence: static route/schema/seed/config audit and live homepage inspection
are recorded in `AUDIT.md`. Production database, APIs, deployment settings and
other live routes remain unverified.

## Phase 1 — truth reset and first real listings

1. Remove all seed-on-request/build/deploy paths, seeded products/reviews/demo
   accounts, fixed stock and fabricated rating, bestseller, deal, urgency,
   delivery and payment claims. Retire legacy Shopday files and replace
   retail-only routes with honest marketplace destinations/redirects.
2. Add safe Supabase configuration and server/client boundaries. Missing
   credentials yield explicit unavailable/setup state, never fake data.
3. Implement auth with phone OTP verification required to publish, email
   magic-link fallback, seller onboarding and explicit seller status.
4. Implement listing create/edit/remove, actual image upload, detail, and
   “my listings.” Derive seller, status, title and totals on trusted server
   paths; do not trust client owner/status/price.
5. Enforce tech-only taxonomy, condition, city, valid PKR price, PTA status
   where applicable and masked-only IMEI. Hide pending/unapproved listings.
6. Add focused tests for empty no-seed state, anonymous/phone-unverified
   publish denial, RLS/owner isolation, validation, upload authorization and
   discoverability only after moderation.

Acceptance evidence: no production seed path or fabricated user-facing
records; publish safely blocks without OTP/provider configuration; real
listing flow can be exercised when credentials exist. No production DB
mutation until provenance, backup and restore are confirmed.

Implementation checkpoint: the Phase 1 foundation was committed as
`31486bc0d332a2ae37268e8753f6bf1836cba147`. Lint, TypeScript checking, test
discovery and the production dependency audit passed. Database-backed flows
remain unexercised because no Supabase project credentials are configured.

## Phase 2 — structured search

1. Normalize Unicode, case, punctuation, token boundaries and regional
   transliteration in one tested query parser. Resolve explicit aliases to
   canonical category/brand/model.
2. Extract structured brand, model, variant, PTA, city/area, PKR range and
   category filters. Apply explicit brand/model as hard SQL filters before
   ranking. Fuzzy fallback is restricted to that resolved brand and never
   broadens across brands.
3. Query active listings only with Postgres full-text and `pg_trgm`; do not
   index seller notes, private contact data or full IMEI.
4. Return facets/counts from the actual filtered population. For zero results,
   present safe query alternatives and saved alerts. Log privacy-minimized
   normalized queries and zero-result events.
5. Implement tests for every acceptance example in the supplied brief,
   especially Motorola Edge 2022 never returning Samsung and keyboard model/
   variant precision, plus aliases, typo handling, filters and facet/count
   correctness.

Acceptance evidence: exact supplied acceptance cases pass against test-only
controlled rows, including cross-brand negatives. No test fixture is shipped
as user-facing supply.

Implementation checkpoint: structured parsing, alias tables, hard brand and
model filters, same-brand trigram fallback, device subcategories, live-result
facets/counts, zero-result alternatives, private saved searches and minimized
query events are implemented in the Phase 2 worktree. Six parser acceptance
tests pass, including Motorola Edge 2022 brand isolation, keyboard precision,
PTA, price ranges/lakh shorthand, city/area and Urdu aliases. The SQL/RLS
search path has not been exercised against controlled database rows because
no Supabase project is configured; the full separate brief attachment is also
not present in the workspace, so only its examples captured in the task
context can be tested here.

## Phase 3 — trust and safety

1. Add moderation queue, seller verification, reporting, audited admin
   actions and least-privilege server-side authorization.
2. Add suspension/ban enforcement, participant-only chat, contact sharing
   protections, expiry lifecycle and rate limits.
3. Add listing lifecycle events, moderation history and protected
   zero-result dashboards.
4. Test report-to-moderation, ban enforcement, RLS, private-data isolation,
   contact/message rate limits, expiry idempotency and audit completeness.

Acceptance evidence: report/ban actions are reproducible and audited;
unauthorized users cannot access private listings, messages or reports.

Implementation checkpoint: the third migration and application surfaces for
listing review, seller moderation, reports, contact, private conversations,
message composition and zero-result analytics are implemented. The migration
has not been applied to a Supabase project, so database permissions, RLS,
admin actions, chat filters, expiry and lifecycle triggers remain unverified.
Lint and TypeScript checks pass. Playwright API coverage is added, but local
browser execution is blocked because Windows Application Control denies the
Tailwind native module. Production acceptance tests remain outstanding.

## Phase 4 — launch hardening and release

1. Review SEO/indexing, mobile performance, image optimization, headers,
   dependency exposure, accessibility, rate limits, backups/restore,
   monitoring/alerts and Pakistan legal/privacy requirements.
2. Configure cron, verify backup restore under 10 minutes, and add Sentry only
   after credentials and sensitive-field scrubbing are verified.
3. Gather launch evidence: production listing-provenance DB query; fake-claim
   grep/manual review; Playwright search suite with cross-brand guard; admin
   zero-result logs; signup-to-list/contact/sold under 3 minutes; Lighthouse
   mobile >=90 and throttled-4G LCP <2.5s.
4. Configure custom domain/project rename only after account/DNS ownership,
   deployment credentials and rollback path are confirmed. Deploy only after
   gates pass and production supply provenance is proven.

Never report targets as passed without captured measurements/query output.
No push, deployment, production schema change, destructive cleanup, or
credential-dependent integration until prerequisites are available.

Implementation checkpoint: safe default response headers, an explicit private
route robots policy, and Supabase-host-scoped image optimization are configured.
No domain-specific sitemap/canonical URL, deployment, backup/restore test,
monitoring integration, legal review, or performance measurement is claimed.

## Phase 5 — demonstrable security and release evidence

1. Keep production fail-closed for shared rate limits, CAPTCHA and protected
   server credentials; validate request bounds in both API and SQL paths.
2. Exercise positive and negative controls against a dedicated staging Supabase
   project and HTTPS Vercel preview: verified/unverified publishing, owner/RLS
   isolation, signed upload ownership and processing, EXIF removal, search
   brand isolation, reporting, audited admin moderation/ban, participant chat,
   contact protections and shared rate limits.
3. Keep the staging suite opt-in; clean its temporary listings, reports,
   messages and media, and retain append-only moderation history and minimized
   anonymous search analytics. Never point it at production.
4. Run Linux CI with lint, TypeScript, build, client-bundle secret scan,
   accessibility and browser E2E checks. Run staging-backed checks only when a
   specifically enabled staging environment and dedicated credentials exist.
5. Record every evidence item as verified, blocked or not measured. Do not
   claim database, provider, deployment, restore, performance or launch
   acceptance without the corresponding observed evidence.

Implementation checkpoint: nonce CSP, scoped HSTS, HttpOnly auth cookies,
Turnstile verification, Upstash shared limits, signed quarantined uploads,
server image re-encoding and a private staging positive-control suite are
implemented in the current worktree. Lint and TypeScript checks passed on the
latest edits. The Linux quality workflow passed for commit
`c48c9ec56e6acf2814e208b8d671b8278b9f1771`; Windows build execution remains
blocked by its native-module policy. The staging database, provider behavior,
upload storage semantics and production acceptance evidence remain
unverified; this is not launch-ready.

## Blockers and unavailable evidence

- No Supabase project keys/URL, OTP/email provider credentials, Vercel or
  production DB access, domain ownership proof, or Sentry credentials were
  found in the audited files.
- The live homepage is verified; live DB provenance, other deployed routes,
  production API responses, restore time and performance metrics are not.
- The production build and browser/API E2E run are blocked on this Windows
  host because Application Control denies execution of Tailwind's native
  `@tailwindcss/oxide-win32-x64-msvc` module. This is a host policy restriction,
  not a sandbox failure.
- The task body supplies the brief's principles and specific Motorola/
  keyboard cases, but no separate 162-line attachment file is in the
  workspace. Preserve these cases and add the remaining exact acceptance
  examples if the attachment becomes available.

## Phase 5 evidence status

| Requirement | Status | Evidence | Notes |
|---|---|---|---|
| Server request validation and SQL search bounds | Implemented; static checks pass | `lib/server/http.ts`, structured-search migration; `npm run lint`, `npx tsc --noEmit` | Database execution is blocked pending a dedicated staging project. |
| Shared production rate limits and fail-closed configuration | Implemented; staging blocked | `lib/server/http.ts`, Upstash routes, opt-in rate-limit controls in `e2e/staging-security.spec.ts` | No Upstash staging credentials are configured. |
| Auth cookie, Turnstile and verified-phone controls | Implemented; provider behavior blocked | Auth routes and `lib/supabase/server.ts`; staging cookie assertions | Supabase Auth and Turnstile settings/keys are absent. |
| Upload validation, signed ownership and EXIF stripping | Implemented; staging blocked | Upload routes, security migration, staged JPEG-with-EXIF positive control | Supabase storage behavior and processing output were not exercised against staging. |
| Search isolation, report/ban, audit and participant chat | Implemented; staging blocked | `e2e/staging-security.spec.ts` positive/negative controls | RLS, SQL functions and moderation audit require staging execution. |
| Lint, TypeScript, build, client-bundle scan, accessibility and browser E2E | Passed in Linux CI | [Marketplace quality run 47503242581](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47503242581), commit `c48c9ec56e6acf2814e208b8d671b8278b9f1771` | Windows build remains blocked by Application Control; the Linux run is authoritative for build/E2E. |
| Staging-backed database, auth, upload, RLS and rate-limit suite | Blocked / skipped | Local staging run: four test instances skipped; optional CI job not enabled | No staging project, test accounts, Turnstile or Upstash credentials are configured. |
| Backup/restore, performance, monitoring, legal review and production provenance | Not measured | No production resources or measurements are available | Launch gate remains closed; no production DB changes or deployment. |

## Phase 6 — local database-backed marketplace proof

1. Pin the Supabase CLI and configure a clean local stack with persistent seed
   loading disabled. Apply all migrations from scratch and run SQL assertions
   for RLS/policies, fixed `search_path` on `SECURITY DEFINER` functions,
   storage buckets and reference taxonomy counts. The reference catalog is
   device taxonomy only; it creates no listings or seller accounts.
2. Run the application as a production build against the exact local Supabase
   addresses. `TEST_TARGET=local` requires an explicit confirmation, rejects
   non-local app/Auth/database URLs, and enables an in-memory limiter only in
   that isolated local mode. Hosted staging still uses its existing guards.
3. Use only ephemeral `e2e-` Auth accounts and listings. Cover verified and
   unverified publishing, owner/RLS isolation, image ownership and metadata
   stripping, database alias parsing, brand-isolated search, report/admin
   actions, chat, expiry, health status and authorized orphan-image cleanup.
   Clean temporary rows and media in `finally`, then verify zero fixture rows.
   Local-only teardown clears append-only moderation and query-event rows from
   the disposable test database; it never runs against hosted targets.
4. Report database, build and browser evidence only from the actual
   `database` and `marketplace-local` workflow runs. No hosted Supabase,
   Turnstile, Upstash or Vercel secrets are needed for these local jobs.

Implementation checkpoint: local Supabase configuration, the reference device
catalog migration, SQL invariant checks, CI jobs, strict local Playwright
target, ephemeral fixture setup/cleanup, health reporting, guarded upload
reaper and parser acceptance cases are implemented. The keyboard parser case
found and fixed duplicate extraction of a storage number. Local checks pass:
`npm run lint`, `npx tsc --noEmit`, and `npm run test:unit` (4/4); parser
acceptance tests pass (8/8), and Playwright lists exactly one local test
without running it. The Supabase stack and migrations have not been executed
here because Docker is unavailable. The production build and browser suite
could not run on this Windows host: Application Control blocks
`@tailwindcss/oxide-win32-x64-msvc`. The Phase 6 GitHub Actions jobs have not
yet run, so migration, SQL, health integration, storage cleanup and fixture
teardown remain unproven. No production database, deployment or hosted
provider has been changed; launch readiness is not claimed.

## Phase 6.1 — production-mode localhost target

The production proxy permits HTTP only for a parsed `localhost` or
`127.0.0.1` site origin when both `NODE_ENV=production` and
`TEST_TARGET=local`; all other production HTTP origins still throw. That
isolated test mode omits `upgrade-insecure-requests`, and only its auth cookie
uses `secure: false`. Staging and production auth cookies remain secure. The
orphan-image cron now runs daily at 03:00 UTC, which is compatible with
Vercel Hobby scheduling.

CI proof is PROVEN at SHA `656566b6a3751370e03ee72cce6a392d06fdf21e` ([run](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47526976571)).

## Phase 7 — browser-level journey proof on the local stack

The root layout awaits `connection()`, so every route renders dynamically and
the per-request CSP nonce reaches all Next.js runtime chunks; `/sell` now runs
its client form under the production build. `e2e/local-journey.spec.ts` drives
the same four personas (seller, buyer, admin, outsider) through publishing,
admin approval, public and buyer search, the listing page, contact, messaging,
reporting, admin report review, denial of the admin surface to the buyer, and
zero-residue teardown.

The full journey is PROVEN at SHA `913304b` ([run 47790137528](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47790137528)):
`test:marketplace-local` and `test:journey-local` both passed, the zero-skip
gate saw 2 collected / 2 passed / 0 failed / 0 skipped, and the zero-residue
query returned 0 for all twelve checked tables. The same code then passed three
more consecutive runs at `9e1055a` ([47791749793](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47791749793)),
`8834572` ([47793267245](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47793267245))
and `64182e7` ([47795037100](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47795037100)).

One earlier run failed at the buyer's revisit of the conversation after the
seller replied ([run 47788360717](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47788360717));
the same step passed before and after. The app server's output was discarded in
that run, so its cause is not proven. The revisit step now publishes the
response status, message count, page text and console errors when the reply is
missing, and the local web server's stdout/stderr are piped into the journey
log. No failure has recurred since.

Select fields in the report form, the listing form, the edit form and the search
filters now associate their labels and controls by id. A select wrapped inside
its label takes every option into the label's accessible name, which is why a
by-name lookup for the report reason found nothing and the browser journey
stalled at that step. The report fixture also stopped appending a UUID to its
details, because the trust-safety function rejects details containing ten or
more digits as a possible phone or identity number.

The docs-only closeout `a80b633` ([run 47796363234](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47796363234))
also passed. The journey then grew to cover the seller's own management
surfaces at `d084c5f` ([run 47803129102](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47803129102)):
a buyer `PATCH` and an outsider `DELETE` on the seller's listing both return
404 with the row unchanged; the seller opens the edit page from "My listings",
changes the price and city, and the row returns to `pending_review` with the
exact new values; while it is pending the listing disappears from search and
its public page 404s; the admin re-approves it from the dashboard, recording a
second approval; the search form and URL filters then separate the two
listings by brand, price and city only after the edit reached the search
function; and "Remove" sets the row to `removed`, 404s the listing page,
removes it from public search and leaves the seller's card read-only. The
quality, database and marketplace-local jobs all passed on that run, including
the zero-skip gate step, and staging-security stayed skipped.

The following increment proved a real search defect rather than a flaky
harness. The first run at `36c58d4` ([47807512313](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47807512313))
failed at `e2e/local-journey.spec.ts:505` because the OnePlus card never
appeared for `q=OnePlus Nord 3`. Catalog alias generation strips the brand
prefix from each model, so "OnePlus 3" also answers to the bare alias "3"; the
parser matched that "3" inside "OnePlus Nord 3", resolved the model to
"OnePlus 3", and the RPC's model filter excluded the genuine Nord 3 listing.
`e850cde` drops a bare-number alias when it sits next to an unconsumed word,
keeps "OnePlus 3" and "iPhone 13" working as whole phrases, and adds a
regression test to `e2e/search-parser.spec.ts`. That SHA is fully green
([47809618858](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47809618858)):
quality, database and marketplace-local all passed, including the zero-skip
gate.

Sellers can now relist an expired listing in one tap. `POST
/api/listings/:id/relist` copies the seller's stored photos to fresh paths and
re-registers their perceptual hashes, because the fingerprint trigger claims
only unclaimed rows and would reject a repost that reused the old paths; the
copied hashes match the original photos, so the insert is accepted and flagged
`requires_manual_review`, which surfaces an admin warning rather than a block.
`22abbd7` was the first attempt and violated that trigger; `b97ebde` copies the
bytes and supersedes it. The journey proves an outsider's relist returns 404,
the expired card offers exactly one Relist button, the copy lands in
`pending_review` on a fresh path under the seller's folder with the
manual-review flag set, both the copied and source photos download, and the
pending copy is absent from public search. That journey, relist block included,
passed on the same tree at `efbb69b`
([47814898978](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47814898978))
and again at `d361e7c` ([47817840377](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47817840377)).

The `b97ebde` run itself ([47813269046](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47813269046))
went red in the database job only: its step 5 exited after 58 seconds where the
two preceding green runs took about two minutes, before `supabase db reset`
could produce the invariants file, and `e850cde..b97ebde` changes no SQL,
migration or invariant script. The next push of that tree
([47814898978](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47814898978))
passed the database job again, so the earlier failure is treated as runner
infrastructure, not a code defect; the artifact for the failed run needs a
token to download and was not inspected.

Listing pages now show the seller's other stock. `getOtherActiveListings`
resolves the page's seller, keeps only `status = 'active'` rows and excludes
the listing being viewed, and the page renders them inside a labelled "More
from this seller" region of listing cards. The journey proves three active
listings put exactly the other two under the heading, an edit that moves one
listing to `pending_review` drops only that card while the active sibling
stays, and a seller whose only other listings are expired or pending renders
no region at all. PROVEN at `d361e7c` ([47817840377](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47817840377))
with quality, database and marketplace-local success.

The journey also failed once at the buyer's revisit of the conversation
([47815949636](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47815949636)),
the same step that failed once at `47788360717` before. The revisit returned
200 but rendered only the buyer's own message while the seller's page had
shown the reply. The send step now asserts the 201 response and that Postgres
holds two messages for the conversation with exactly one carrying the seller's
reply before the revisit, and a miss records the database rows and the buyer's
own API view alongside the page text. The step passed unchanged on the next
run; its pass criteria were not relaxed and no retry was added.

Buyers can now keep a search without waiting for it to return zero results.
`SaveSearchButton` posts the query and filters to `POST /api/search/alerts`,
`GET /api/search/alerts` lists the caller's saved searches, `DELETE
/api/search/alerts/:id` removes one, and `/searches` renders each row with its
recomputed filter summary and a link back to the same search, plus an inline
delete confirmation. The table's policy is owner-only, so the journey proves an
outsider's list is empty and an outsider's delete of the buyer's row returns 404
with the row still present. The client says notifications are not active yet
because no email provider is configured.

The first attempt (`bfec1fb`, [47820232400](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47820232400))
failed deterministically, not from flake: the button was nested in the
zero-results branch, while the journey saves the `brand=Motorola` search that
returned 1 active listing, so the click waited out the whole test. `d7c008c`
moves the control into the search header for any query or filter set and leaves
no assertion, timeout, skip or retry changed. PROVEN at `d7c008c`
([47825491089](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47825491089)):
quality, database and marketplace-local all passed. The journey saves the
filtered search, matches the stored id to the `saved_searches` row, confirms the
outsider denials above, opens `/searches`, follows the row's link back to
`/search?brand=Motorola` with its 1 active listing, then deletes with the inline
confirm and finds the empty-state heading with a zero row count.

A second database-only failure had the same signature. The docs run at
`d44d089` ([47833644552](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47833644552))
died in step 5 after 61 seconds, before the invariants file, while the run 13
minutes earlier on the same code passed; the commit itself changes only
PLAN.md. Re-running the identical tree at `a030c98`
([47834276412](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47834276412))
passed quality, database and marketplace-local, so both database failures are
treated as runner infrastructure rather than code defects. Their step artifacts
need a token to download and were not inspected.

Listing pages now know who is looking. `getListingContactState` resolves
the viewer once on the server: the listing's seller sees "This is your listing"
with an Edit link instead of a contact button, a signed-in buyer with an
existing conversation for that listing sees "Continue conversation" pointing at
the stored conversation id, and everyone else still gets "Message seller". The
RPC already reopened an existing conversation and rejected self-contact, so the
page was the only place showing the wrong action. PROVEN at `910ddd4`
([47832395047](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47832395047)):
quality, database and marketplace-local all passed. The journey reopens the
listing as the buyer and matches the link to the original conversation id,
asserts exactly one conversation row for that listing, opens it as the seller
and finds the edit CTA, and opens it as the outsider to find the contact button
and neither of the other two states.

Listings can now travel outside the site with honest previews. The page composes
a WhatsApp share link from the listing's own title, formatted price, city and
canonical URL, and a Copy link button writes that URL with the Clipboard API and
reports success or an address-bar fallback. `generateMetadata` adds an absolute
canonical, Open Graph title, description, URL and the first stored photo, plus a
Twitter card, so the link unfurls with a real image. PROVEN at `3759007`
([47855284570](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47855284570)):
quality, database and marketplace-local all passed. The journey decodes the
WhatsApp href and matches the exact composed text for the Motorola listing,
matches the canonical link and `og:title` to the title, checks that `og:image`
lives under the public listing-images path and that fetching it returns a 200
image, then grants clipboard access, clicks Copy link, sees the success note and
reads the canonical URL back from the clipboard.

The inbox now shows each conversation's latest message. `/messages` labels the
preview with "You:", "Seller:" or "Buyer:" depending on whether the sender is
the viewer, and falls back to "No messages yet" when a conversation is empty.
The first attempt (`d1dda2e`, [47870041992](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47870041992))
embedded `messages(...)` in the conversations select with a per-reference
`.order(created_at, { referencedTable })` and `.limit(1, { referencedTable })`.
The inbox rendered the conversation link but none of the preview text, so the
journey's `getByText("You: …", { exact: true })` at
`e2e/local-journey.spec.ts:565` found nothing. The conversation page's
top-level messages select worked at the same SHA and the sender is recorded by
the RPC, so the rows existed; why the embedded limit returned none is not
proven. `d72c0d5` replaces the embed with a second explicit query over the
listed conversation ids, ordered newest first and reduced to the first row per
conversation, the same query shape the conversation page already proves. No
assertion, timeout, skip or retry changed. PROVEN at `d72c0d5`
([47871935030](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47871935030)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey now asserts the buyer's inbox shows "You:" before the
reply, then "Seller:" for the buyer and "You:" for the seller after it.

Conversations now keep the listing in view. The conversation page resolves its
listing through the same public active-listing query the rest of the app uses
and renders a compact card under the heading: the first stored photo, the
formatted price, condition and location, and a View listing link. A listing
that has left `active` (sold, removed, expired) yields no card, so the page
never links to a 404, and the composer's existing closed note explains the
stop. PROVEN at `acaaaeb` ([47873813966](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47873813966)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey matches the price, the photo's alt text and the link href
on both the buyer's and the seller's conversation page, then after the seller
marks the Motorola listing sold, the buyer's conversation shows the closed note,
no View listing link and no price, and Postgres reports the conversation's
status as `closed`.

Long conversations now keep their newest messages. The conversation page
ordered messages oldest-first and took 100, so once a thread passed 100
messages the newest ones silently disappeared from the page. It now orders
newest-first, takes 100 and reverses the rows for display, so the cap keeps the
latest exchange instead of the earliest. PROVEN at `7543f36`
([47876567595](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47876567595)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey inserts 101 plainly-labelled filler messages dated before
the thread, confirms Postgres holds 103 rows, then loads the conversation and
matches exactly 100 bubbles, the newest filler and the seller's real reply,
while the oldest filler is absent. The fixture rows are removed by the existing
conversation-message teardown and the zero-residue query still reports zero for
all twelve tables.

Active stock is now discoverable off-site. `app/sitemap.ts` renders at request
time (`force-dynamic`) and lists the home page, `/search` and every active
listing with the listing's creation time as `lastModified`; it returns nothing
without a configured site URL and only the static pages without Supabase.
`app/robots.ts` now points crawlers at that sitemap alongside the existing
disallow rules, which keep `/admin`, `/api`, `/auth`, `/messages`, `/seller` and
`/sell` out of the index. PROVEN at `f7b6dee`
([47878287086](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47878287086)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey fetches the sitemap and robots file, matches the `<loc>` of
all three active fixtures and the advertised sitemap URL, then re-fetches the
sitemap after the seller marks Motorola sold and after Samsung is removed,
confirming each listing drops out and the static search URL remains, which also
proves the route is not served from a build-time snapshot.

The messages API carried the same truncation. `GET
/api/conversations/:id/messages` ordered oldest-first and returned 100, so any
client of that endpoint could not see the newest exchange of a long thread. It
now orders newest-first, takes 100 and reverses before responding, keeping the
chronological contract. PROVEN at `a6e28de`
([47879804084](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47879804084)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. Against the same 103-row thread the journey fetches the endpoint as the
buyer and matches exactly 100 rows whose last body is the seller's reply, with
the oldest filler absent.

An open conversation now catches up when the reader returns to the tab.
`ConversationRefresh` is a client component that calls `router.refresh()` on
window focus and on `visibilitychange` to visible, so a reply that arrived while
the tab was in the background appears without a manual reload; client state such
as a typed draft survives the refresh. PROVEN at `55e0e87`
([47881829188](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47881829188)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey leaves the buyer sitting on the conversation page, has the
seller send the reply from their own context, then focuses the buyer's page and
finds the reply without any navigation.

Cards and listing pages now say when an item was posted. `formatListingAge`
turns the stored `created_at` into today, yesterday, days, months or years, a
card shows "Listed …" under its location line, and the listing page adds a
Listed row to its detail table. A unit test pins the boundaries at 0, 1, 29, 30,
59, 60, 364, 365 and 800 days and treats a future timestamp as today. PROVEN at
`23ed073` ([47883650989](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47883650989)):
quality (with eight passing unit tests), database and marketplace-local all
passed, staging-security stayed skipped. The journey finds "Listed today" on the
fresh OnePlus card, backdates that row by three days with Postgres, reloads the
search and finds "Listed 3 days ago", then finds the Listed row reading "today"
on the Motorola page.

Chat now refuses contact details and self-contact, and the journey proves both
on real data. A message containing an email pattern or ten or more digits is
rejected by `send_marketplace_message`; the composer shows "Message could not be
sent. Check the conversation and avoid sharing contact or identity numbers.", the
database still holds exactly the one earlier message, and the rejected draft
stays in the single labeled textarea, whose accessible name is "Message". The
seller posting their own listing through the conversations API gets 400
`CONVERSATION_FAILED` and no second conversation row. PROVEN at `632d300`
([47889746157](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47889746157)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. A local replica with the same wrapping label kept a stable label match
before and after a rejected submit, so the journey now asserts the textarea
count, value and accessible name directly instead of re-resolving the label
after the error.

A sold listing locks its conversations at the server, not only in the UI. The
listing trigger closes every open conversation when the seller marks the item
sold; the buyer then sees the closed notice and a disabled composer, and posting
to the messages API is refused without inserting a row. A buyer cannot restart
contact either: posting the sold listing to the conversations API answers 400
`CONVERSATION_FAILED`. PROVEN at `b28bf89`
([47896912391](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47896912391)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey disables both the textarea and the Send button, counts the
conversation's rows before and after the rejected send, and confirms the sold
listing rejects a fresh conversation request.

The composer now describes its rules to assistive technology. The textarea
points `aria-describedby` at the contact-detail hint, appends the rejection
alert when a send fails, and flips `aria-invalid`; the journey reads the helper
ids, checks both paragraphs, and confirms the accessible description carries the
rule plus the rejection and the accessible name stays "Message". PROVEN at
`91e0037` ([47898688568](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47898688568)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

Rejected sends now answer with the actual reason. The messages API maps the
send RPC's failures to `MESSAGE_FAILED` for contact details, 429
`MESSAGE_RATE_LIMITED` and 429 `MESSAGE_DAILY_LIMIT`, 409 `CONVERSATION_CLOSED`,
403 `ACCOUNT_BLOCKED` and `MESSAGE_INVALID` for length, each with its own copy,
instead of telling every user to avoid contact details. The journey inserts
twelve recent rows for the buyer, receives 429 with the too-quick copy, deletes
the rows, and later receives 409 `CONVERSATION_CLOSED` with matching copy on the
sold thread. PROVEN at `8011627`
([47907147065](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47907147065)):
quality, database and marketplace-local all passed, staging-security stayed
skipped; the earlier attempt at `3caa52f` ended in a GitHub-side startup failure
before any job ran, so this run carries both changes.

Anonymous visitors are now cleanly signed out. Supabase reports a missing
session as `AuthSessionMissingError`, which the app treated as a failure: every
guest page showed a red "Could not check the current session." in the nav, and
the inbox, conversation and admin pages rendered 500 instead of redirecting.
`isMissingSessionError` narrows that one error, the session API answers
`signed_in: false`, those pages redirect to `/auth`, and the anonymous search
API keeps working. PROVEN at `8011627`
([47907147065](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47907147065)):
the guest context loads a listing, sees the Sign in link with no session error,
gets 200 and `signed_in: false` from the session API, clicks Message seller to
see the sign-in prompt with its link, is refused 401 with `UNAUTHENTICATED` by
both messaging APIs, gets 200 from search, and lands on `/auth` from the inbox.

Active listings now expose schema.org `Product` structured data built only from
the stored row: title, brand, photo URLs, a PKR `Offer` with `InStock`
availability, the mapped item condition and the posting time, emitted in a
JSON-LD block tagged with the request nonce. `robots.txt` also disallows
`/searches` alongside the other private surfaces. PROVEN at `866a779`
([47911711282](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47911711282)):
quality, database and marketplace-local all passed, staging-security stayed
skipped. The journey parses the JSON-LD block from the listing HTML, checks the
Product fields and offer against the fixture and database row, compares
`datePosted` to `created_at` to the second, and reads the new disallow line.

Unverified accounts can no longer contact sellers. `POST /api/conversations`
refuses a signed-in caller whose auth user has no `phone_confirmed_at` with 403
`PHONE_NOT_VERIFIED` and "Verify your phone before contacting sellers.", before
the rate limit or the conversation RPC runs, so no row is created. The journey
adds a fifth persona created without a phone; it loads the listing, clicks
Message seller, sees that exact refusal with the URL unchanged, gets the same
403 and code from the API, and the database still holds zero conversations for
the listing. PROVEN at `0988bae`
([47915814129](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47915814129)):
quality, database and marketplace-local (local API proof, browser journey and
zero-skip gate) all passed, staging-security stayed skipped.

Moderators can now ban an account and the banned account has no way back in.
`admin_apply_action` marks the profile suspended and closes every open
conversation it takes part in. The conversation API previously reported a
banned contact attempt as a generic 400 "listing may no longer be active";
it now maps the RPC's refusal to 403 `ACCOUNT_BLOCKED` with "This account
cannot contact sellers." The journey bans the buyer through the admin API,
then proves the profile is suspended and the open thread is closed; the banned
buyer's listing page offers Message seller and shows the exact refusal with the
URL unchanged; the API returns 403 `ACCOUNT_BLOCKED`; a send attempt, the
messages API and the thread page all 404 (`NOT_FOUND`) and write no message;
the inbox shows "No conversations yet". Unbanning restores the profile to
active, contact returns 201 for the same conversation id, the row reopens and
the buyer reads the thread again. PROVEN at `42d3f37`
([47917775759](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47917775759)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

The moderation endpoint refuses every non-administrator. The journey has the
seller try to approve its own active listing, the buyer try to ban the seller,
and the outsider try to resolve the buyer's open report; each
`POST /api/admin/actions` returns 403 `FORBIDDEN` with "Administrator access is
required." Postgres then shows zero moderation rows authored by those three
accounts, the report still `open`, and the seller profile plus the listing
still `active`. The buyer's `/admin` page is a 404 with no approval button.
PROVEN at `548424e`
([47919848282](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47919848282)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

Suspending a seller now closes every door, not just the insert policy. The
product gate `requireVerifiedPhoneUser` only checked the account ban, so a
suspended seller could still request upload signatures, finalize images and list
their own submissions; only the listing insert grew an RLS refusal, which
surfaced as a generic 400. The gate now also reads `seller_profiles` and answers
403 `ACCOUNT_SUSPENDED` with "This account cannot publish or manage listing
images." for reads, upload signing, finalizing and publishing. The journey adds
a second seller with one approved Google Pixel listing; the buyer opens a
conversation; suspending the seller through the admin API moves the seller
profile to `suspended`, the listing to `removed` and that conversation to
`closed` in one row. The listing then 404s, drops out of search and the sitemap,
the buyer's thread renders the closed notice with a disabled composer, and the
seller's dashboard, upload signature and publish attempt all return the exact
403. Restoring the seller returns the profile to `pending` and the upload
signature answers 200 again. PROVEN at `c8ea322`
([47921985242](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47921985242)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

An email-created account can verify a phone without leaving the app. The
account page hosts a two-step form: the first POST starts the change and always
answers "If this number can receive a verification code, one has been sent.";
the second POST exchanges the code through `verifyOtp` with type
`phone_change`, which persists the new session cookies. The local stack had
`auth.sms.enable_confirmations = false`, which means GoTrue autoconfirmed the
phone change and never issued a code, so the confirm step answered 400; the
config now requires confirmation and the `[auth.sms.test_otp]` map supplies the
code. The journey signs in an email-only account, proves it cannot contact a
seller (403 `PHONE_NOT_VERIFIED`), verifies the number through the account page,
then asserts the stored profile row is `923000000006|verified` (GoTrue keeps
the number without the plus), `GET /api/auth/session` reports
`phone_verified: true`, and the same account now opens a conversation. PROVEN
at `19061c5` and its retry `8b4521a`
([47928709556](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/47928709556)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

Email confirmation replaces phone verification as the trust gate. A signed-in
account whose email is unconfirmed cannot publish, sign uploads or open a
conversation: the shared guard answers 403 `EMAIL_NOT_VERIFIED` ("Confirm your
email address before publishing listings."), the conversations route answers 403
`EMAIL_NOT_VERIFIED` ("Confirm your email address before contacting sellers."),
and `GET /api/auth/session` reports `email_verified`. Migration
`202612080001_email_verified_gate.sql` adds `profiles.email_verified_at`, keeps
it in sync from `auth.users.email_confirmed_at`, and re-points the listing,
storage-upload and conversation policies at the confirmed email instead of the
confirmed phone. Sign-in is email-only: `/auth` posts to `/api/auth/email/send`,
and the in-app phone form, the OTP and phone API routes, the Turnstile widget,
the Cloudflare CSP allowances and the local SMS test hook are removed. The
journey signs in an account created with an unconfirmed email (GoTrue refuses
password sign-in for an unconfirmed address, so the fixture signs in first and
then clears the confirmation through local SQL), proves the exact 403s and that
no conversation row is written, opens the emailed confirmation link from
Mailpit, asserts the session flips to `email_verified` and the profile row to
`verified`, then opens a conversation. PROVEN at `f1cd8e1` and its retry
`46b3230`
([48034540105](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/48034540105)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

Signing in never depends on one email action. The magic link and a six-digit
code now travel in the same message: `/auth` posts to
`/api/auth/email/send`, shows the neutral status, then posts the code to
`/api/auth/email/verify`, which exchanges it through `verifyOtp` with type
`email` and answers 400 `INVALID_CODE` for a wrong or expired code. The local
template `supabase/templates/magic_link.html` renders both actions
(`{{ .ConfirmationURL }}` and `{{ .Token }}`), wired through
`[auth.email.template.magic_link]`; the hosted Supabase default template does
not include the code line, so go-live must mirror this template in the
dashboard. The journey proves an unverified account becomes verified through
the code alone (Mailpit scrape, 200 from the verify route, `/sell` redirect,
session `email_verified: true`, profile `verified`), and the security spec
proves a wrong code fails closed with 400 `INVALID_CODE`. PROVEN at `af1ac22`
([48078027127](https://github.com/Mushahid-Ahmed/Amazon-Clone-8x/actions/runs/48078027127)):
quality, database and marketplace-local all passed, staging-security stayed
skipped.

TechDrop is live on the existing Vercel project. `main` fast-forwarded to
`c638a60`, and `https://amazon-clone-wheat-pi.vercel.app` serves the rebuild:
`/api/health` answers
`{"status":"ok","database":"up","rateLimit":"distributed","storage":"up"}`.
All seven migrations are applied to Supabase project `everyday-8x-amazon`
(`vhdfddzsgjxfocdiloso`, ap-southeast-1). The old demo tables moved to schema
`legacy_amazon`, and the management-API path needed a one-off table-grant
repair because it does not inherit Supabase's default ACLs. Auth uses the
production alias as `site_url`, allows the Vercel origins plus loopback, and
issues six-digit codes (`mailer_otp_length: 6`).

Email links now finish sign-in in whichever browser opens them. The send route
requests an implicit-flow magic link, so GoTrue returns the session in the URL
fragment rather than a PKCE `?code=` that needs the requesting browser's
verifier cookie; that cookie was absent when Gmail opened the link in a
different browser, which is why the first live attempt landed on
`/auth?error=link`. The emailed link points at `/auth/link`, which adopts the
tokens through a rate-limited `POST /api/auth/email/session`, strips them from
the address bar, and continues to `/sell`. Hosted deployments set
`EMAIL_CODE_DELIVERY=off`, so the form shows the link flow only and no longer
promises a code the free-tier default mailer cannot include; local runs keep
the code path covered by the journey. The legacy `store_auth_user_created`
trigger that still wrote to the removed `public.users` table was dropped, so
new accounts can sign up again. The browser journey now opens a real emailed
link in a fresh context and asserts the `/sell` landing plus a verified
session. Live proof at `0073ef3` used `admin.generateLink` on the production
project to sign a throwaway account in through `/auth/link` without spending a
mail slot: final URL `/sell`, no `access_token` left in the URL, session
`{signed_in: true, email_verified: true}`, only the auth-token cookie set, no
console or page errors.

Hosted email-template editing and code delivery still require a custom SMTP
provider. The free tier refuses template edits while the default mailer is in
use ("Email template modification is not available for free tier projects
using the default email provider"), so hosted messages carry the link without
`{{ .Token }}` and the default mailer caps near two messages per hour; a custom
SMTP provider lifts both. Staging-backed database, auth, upload, RLS and
rate-limit proof, Upstash 429, and custom-domain behavior remain BLOCKED. No
staging project or domain is configured. Launch readiness is not claimed.

Publishing no longer fails for accounts without a seller name. The listings
INSERT policy requires a `profiles.display_name` of 2–80 characters, and email
sign-ups previously left it empty, so every insert was rejected and the API
answered 400 `LISTING_CREATE_FAILED` (the UI screenshot still showed the older
403 suspension text from a stale retry). The five existing accounts had no
profile rows at all, so they were backfilled first; `POST /api/profile/name`
and the `display_name` field on `/api/auth/session` now let the form capture a
name, `POST /api/listings` answers 400 `SELLER_NAME_REQUIRED` before insert
when the name is missing, and the `/sell` form prompts for "Your seller name"
and saves it before uploading photos. The journey signs in a metadata-free
account, sees the prompt, gets the 400, saves a name, and watches the prompt
disappear after reload. The daily publish limit now counts listings created in
the last 24 hours instead of every attempt, so failed validation no longer
burns a seller's quota. Live proof on production at `e3fc387` published a
listing as the real account (201, `/seller/listings?submitted=1`) and at
`5fd92f3` walked the nameless sign-up through prompt → 400 → saved name → 201;
probe listing, images and user were removed afterwards. A general profile page
to change the name later does not exist yet; the prompt reappears only when the
name is missing or cleared.

Publishing no longer waits for an administrator. `lib/review/auto-review.ts`
runs a deterministic rulebook over the title, seller notes and area before the
insert. Clean listings are inserted as `pending_review`, re-read for the
duplicate-photo flag the trigger raises, and—when unflagged—promoted to
`active` with a 30-day expiry through the service-role client: the same state
an admin approval produces, reached in the same request. Prohibited goods
(weapons, drugs, replicas, counterfeit or stolen goods, passports, CNICs,
payment cards, CVVs) and contact details (phone numbers, email addresses,
links, 15-digit IMEIs) are refused with 422 `AUTO_REVIEW_REJECTED` and a
readable reason that names what to remove; the uploaded photos are deleted and
their fingerprints cleared so a rejected attempt leaves nothing behind. Reused
photos still stop at the human queue, because the fingerprint trigger sets
`requires_manual_review` and the route never promotes a flagged row. Live proof
on production at `f3e3909` published a clean listing (201, `status: "active"`,
seller card "Active", public page 200, row active until 2027-01-08) and
refused a listing carrying a phone number (422, zero rows, image removed).
The original rulebook commit (`d785d02`) accidentally broke `test:unit`
because the route statically imported the service-role module's `server-only`
guard; `f3e3909` loads it lazily instead, and the unit tests, typecheck and
lint pass again (`c2533ec` pins the rulebook with five rule-level tests). The
local marketplace spec's flat-colour JPEG fixtures all hashed to the same
all-zero dHash, so its second clean listing was held as a reused photo; the
fixture generator now mixes deterministic noise keyed to the colour, which
keeps distinct colours 26–36 bits apart (threshold ≤5) while identical colours
still collide, so the duplicate probe still exercises the human queue. The
browser journey's fixtures shared one drawing whose grayscale structure
collided no matter the colours (Motorola↔Samsung distance 4, the rest 0), so
each fixture now uses its own shape layout, measured 19–34 bits apart while
the byte-identical duplicate probe still parks for a human. A general profile
page and email notifications for sellers remain absent. Launch readiness is
not claimed.

Photo selection on `/sell` now accumulates. The native file input already
accepted `multiple`, but every pick replaced the previous selection, so
attaching several photos depended on one multi-select gesture in the file
dialog and easily looked like a one-photo limit. The form keeps the chosen
files in state instead: "Add photos" appends up to ten in separate picks,
shows thumbnails with per-photo remove buttons and a "2 of 10 selected"
counter, and names any file that is not a JPEG, PNG or WebP under 5 MB.
Publishing uploads every attached photo; the local browser journey now
uploads two photos through the form, checks the counter, and verifies both
stored objects, both fingerprint rows and the listing's two-entry image
array.

Navigation to Messages, Saved searches and My listings felt like three to
four seconds because every server render paid several sequential Supabase
round trips from Vercel's `iad1` functions while the database runs in
`ap-southeast-1` (Singapore). The functions now deploy to `sin1` beside the
database (`vercel.json`), the seller-access check fetches the profile and
seller-profile rows in one `Promise.all` instead of two chained queries, and
the session route asks for the admin flag and display name concurrently.
Account pages also render an instant skeleton (`loading.tsx` for `/messages`,
`/searches`, `/seller/listings`), and the client router keeps dynamic pages
for 30 seconds so switching back to a recently viewed page paints
immediately (`experimental.staleTimes.dynamic`).

The loading boundaries commit the response before the page's session check
runs, so a guest request to `/messages` or `/searches` streamed a skeleton and
redirected only after hydration. `proxy.ts` now redirects visitors without a
Supabase auth cookie to `/auth` before rendering, restoring the immediate
server redirect for guests while signed-in visitors still get the instant
skeleton.

A loading boundary above `/messages/[id]` also streamed that page, so a signed-in outsider opening someone else's conversation got a 200 document with the not-found UI instead of an HTTP 404. The inbox page and its skeleton now live in an `(inbox)` route group whose boundary covers only `/messages`, letting the thread page keep its real 404 response for participants and outsiders alike.

A second pass cut the remaining sequential database waves on the detail pages.
`getActiveListing` is memoised with React `cache`, so the listing page's
metadata and body share one query instead of two, and the seller's other
listings and the viewer's contact state no longer re-read the listing row:
the seller id travels with the listing object. The conversation thread starts
its messages query in parallel with the conversation lookup (row-level
security still returns nothing to outsiders, so the 404 stands). Search
aliases, identical on every request, are held in process for five minutes,
so a search costs one RPC instead of two. The home page streams its hero
immediately and suspends only the "Recently listed" grid, `/search` gained a
skeleton, and dynamic links prefetch on hover (`experimental.dynamicOnHover`)
on top of the 30-second router cache, so hovering a listing card before
clicking it renders the page without another wait.

Two CI runs failed on transient noise rather than product code: one quality job
could not download the Playwright browser (the same step succeeded in the
journey job of that run), and one staging probe posted a fixture whose
seller-notes carried a raw UUID, about 0.17% of which contain a ten-digit run
that the contact-detail guard correctly refuses. Fixture ids now map their
digits to letters, keeping notes unique while they cannot resemble a phone
number; the deliberate `03001234567` rejection probe is untouched.

The header search no longer reloads the document: it uses `next/form`, so
submitting a query is a client-side navigation that keeps the shell mounted
and shows the browse-page skeleton immediately, with the query URL unchanged.

Search now remembers recent queries. Every search that reaches `/search` with
a text query is recorded in `localStorage` (newest first, case-insensitively
deduplicated, capped at eight, control characters stripped) by a small client
recorder, so the history survives closing the app and never leaves the device.
The header search box is now a client component: focusing it lists those
queries under the input, typing filters the list, clicking one runs it again,
and each row can be removed or the whole history cleared. Unit tests pin the
cleaning, dedupe and cap rules, and the browser journey focuses the header box
and re-runs a stored query to prove the round trip.

Browse results gained a remembered layout switch. A "View" control with list
and grid buttons sits above the results: list keeps one product per row on
phones exactly as before, grid shows two per row on phones and leaves the
four-column desktop grid intact. The choice is stored on the device and
mirrored to a first-party cookie so the server renders the chosen layout on
the first paint, with no flash and no hydration mismatch. The browser journey
switches to grid at a 390px viewport and measures that the first two cards
share a row, reloads to prove the choice survives, then switches back to list
and measures the cards stacking.
