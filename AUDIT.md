# TechDrop production rebuild audit

Audit date: 2026-12-05

## Summary

The deployed site is branded TechDrop but is an Amazon-style retail demo, not
a Pakistan peer-to-peer technology marketplace. Its live homepage visibly
claims 48 products, six categories, best sellers, reviews, discounts, Prime,
fast/free delivery, secure payments, and order tracking. Those claims and
catalog records are not evidence of real sellers or user-created supply. The
repository has a static 48-product catalog, remote Unsplash images, seeded
fictional review authors and user rows, and stock defaults of 50. It uses
USD/United States checkout assumptions and email/password authentication.
There is no seller/listing, OTP, image upload, moderation, chat, or admin
workflow.

The deployed URL was inspected in the browser after approval. Its title is
“TechDrop — Premium Tech Marketplace”; the rendered homepage matches the
claims above, showing specific product names, images, ratings/review counts,
prices/discounts, free-delivery labels, and add-to-cart controls. Only `/` was
visually inspected live. Production API data, database provenance, other live
routes, credentials, deployment configuration and runtime health have not
been independently verified.

## Routes and behavior

### Pages

| Route | Current behavior and findings |
|---|---|
| `/` | Static products rendered as “Best Sellers” and “New This Week”; product/category counts and max discount; claims about reviews, fast delivery, secure payments and tracking. Live page confirms these claims are user-visible. |
| `/search` | Filters `data/products.ts` in memory with substring matching against title, description, brand and category. No structured marketplace parser or DB-backed listing search. |
| `/deals` | Displays seeded `isDeal` flags, fake discounts and sort controls. |
| `/categories` | Counts the static product catalog and states what is stocked. |
| `/product/[id]` | Static product details, remote images, rating/review summaries, retail buy box and reviews. |
| `/auth` | Client email/password registration/login. Claims agreement to Terms and Privacy but links to no corresponding policy routes. |
| `/account` | Authenticated consumer profile, address book, Prime toggle, cart and order links; not a seller profile. |
| `/delivery` | Authenticated delivery-address management with US-style state/postal-code fields. |
| `/cart` | Guest/user consumer retail cart. |
| `/checkout` | Authenticated consumer checkout with saved/inline address, mock card/COD payment, USD shipping/tax model. |
| `/orders` | Consumer retail order history and tracking. |
| `/order-confirmation/[orderId]` | Authenticated retail order confirmation/tracking. |
| `/not-found` | Generic not-found page. |

### APIs

| Route / methods | Current capability |
|---|---|
| `/api/auth/register` POST; `/api/auth/login` POST; `/api/auth/logout` POST; `/api/auth/me` GET | bcrypt email/password accounts, DB sessions and httpOnly cookie; no verified phone OTP, magic link or seller verification. |
| `/api/products` GET; `/api/products/[id]` GET | Retail catalog. Both can call `ensureSeeded()`, which inserts demo products. Search is substring matching. |
| `/api/products/[id]/reviews` GET/POST; `/api/reviews/[id]/helpful` POST | Public and authenticated retail reviews, ratings and helpful votes. Seeded reviews are fictional. |
| `/api/cart` GET/POST; `/api/cart/[productId]` PATCH/DELETE; `/api/cart/[productId]/save` POST; `/api/cart/[productId]/move-to-cart` POST | Guest/user retail cart persistence and merge. |
| `/api/orders` GET/POST; `/api/orders/[id]` GET; `/api/orders/[id]/cancel` POST | Authenticated retail checkout, mock payment/stock updates and tracking. Not a marketplace transaction or escrow service. |
| `/api/addresses` GET/POST; `/api/addresses/[id]` PATCH/DELETE | Authenticated consumer address CRUD. |
| `/api/users/me` GET/PATCH | Consumer profile and Prime toggle. |
| `/api/health` GET | Calls `ensureSeeded()` and reports provider/product/user counts; health read can mutate DB and expose counts. |

No seller/listing CRUD, image upload, saved-search/alert, chat, report,
moderation, admin, event/audit-log or seller-contact endpoint exists. The
legacy static `index.html`/`app.js` includes `href="#"` and `#about` anchors
without matching content, and checkout only shows a toast. Internal Next page
links found in the app target existing routes; product review anchor is local.

## Data, claims and trust

- `data/products.ts`: 48 fixed demo product records with prices/specs, fake
  aggregate ratings/review counts, Prime/bestseller/deal/new flags, and four
  Unsplash image URLs per product. Not real user-created listings.
- `lib/server/seed-data.ts` and `lib/server/seed.ts`: fictional review text,
  names, dates, helpful counts, `@reviews.demo` accounts and stock=50.
  `ensureSeeded()` can invoke the seed on API requests and health checks.
- `prisma/schema.prisma`: retail `User`, `Session`, `Address`, `Product`,
  `Review`, `CartItem`, `Order`, `OrderItem`, `TrackingEvent`; no seller,
  listing, phone verification, moderation, message, city/area or search model.
- Legacy `index.html`/`app.js` is a separate Shopday home/style/beauty mock
  containing Unsplash photography, fake ratings/reviews and a “12,000+”
  shopper claim. It is not the inspected deployed homepage, but remains stale
  misleading source. It must not be used as evidence of real supply.
- Unsupported visible claims include best sellers, real reviews, ratings,
  discount/urgency, inventory, Prime, fast/free delivery, secure payment,
  order tracking, and account/customer volume. Remove absent evidence claims.
- No Terms, Privacy, seller, report, contact, or admin pages were found.

## Search, auth, seller and safety capability

- Search is in-memory over broad product text. No canonical aliases, model or
  variant precision, hard brand guard, PTA/city/condition/price extraction,
  result facets/counts, saved alerts, or query analytics exist.
- Email/password auth and hashed opaque DB sessions exist. It does not verify
  a phone or authorize publishing. Existing app-memory rate limits are not
  distributed/shared.
- No seller onboarding, user-created listing provenance, real image storage,
  buyer/seller contact protections, chat, moderation, reports, bans, expiry,
  or audited admin actions exist.
- `lib/server/payment.ts` implements hard-coded mock cards and COD; Stripe is
  an unimplemented placeholder. No escrow or real payment processor exists.

## Dependencies and deployment

- Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Prisma 6 and
  Zod. Playwright/axe are test dependencies. Supabase, OTP/email providers,
  image storage, Sentry and distributed rate limiting are not configured.
- `.env.example` documents SQLite, Postgres and an optional Stripe test key;
  no secrets or live credentials were read or inferred.
- `scripts/prepare-db.mjs` supports Vercel/Postgres, deletes ownerless legacy
  orders, runs `prisma db push --accept-data-loss`, generates the PG client,
  and runs `prisma/seed.ts` during `vercel-build`. These schema-mutation and
  seeding behaviors must be disabled before marketplace production deploy.
- No `vercel.json` or Supabase config was found in the repository root.
  Vercel build integration is described in README/package scripts, but active
  project settings, live DB, deployment env and domain ownership are unknown.
- `.agent-logs/` contains three JSONL transcripts. `.github/hooks/capture.json`
  and `capture.ps1` capture prompts/responses; keep the directory and logs.

## Git and evidence state

- At initial inspection `git status --short --branch` showed only the branch
  header and no modified/untracked entries. Required branch rename changed
  `mushahid-ahmed-jubilant-invention` to
  `mushahid-ahmed-techdrop-marketplace-rebuild`.
- Root inventory confirmed app, tests, Prisma schema/seeds, scripts and
  `.agent-logs/`. No separate staged 162-line attachment file was present;
  the task body supplied the brief's requirements and key acceptance examples.
- Live evidence is the browser text/element snapshot of `/` after approval.
  No production DB query, non-homepage route, live API, deployment settings,
  restore test or performance measurement has been done.

## Phase 0 conclusion

Do not relabel or repurpose the fabricated catalog as marketplace supply.
Preserve legacy DB and source until provenance and backup/restore are verified;
stop runtime/build seed paths before release. Start from an honestly empty
marketplace and make only real, verified, moderated user listings discoverable.
