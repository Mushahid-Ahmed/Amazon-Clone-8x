import Image from "next/image";
import Link from "next/link";
import { getListingImageUrl } from "../../lib/marketplace";
import ModerationActionButton from "./ModerationActionButton";

type PendingListing = {
  id: string;
  title: string;
  brand: string;
  model: string;
  subcategory: string;
  condition: string;
  price_pkr: number;
  city: string;
  area: string;
  pta_status: string;
  variant: string | null;
  requires_manual_review: boolean;
  seller_id: string;
  images: string[];
  created_at: string;
};

type OpenReport = {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: string;
  details: string;
  created_at: string;
};

type SearchSummary = {
  searches_24h: number;
  zero_results_24h: number;
  top_zero_result_queries: { query: string; count: number }[];
};

export default function AdminDashboard({
  listings,
  reports,
  searchSummary,
}: {
  listings: PendingListing[];
  reports: OpenReport[];
  searchSummary: SearchSummary;
}) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Trust and safety</h1>
      <p className="mt-2 text-sm text-text-secondary">Moderator actions require an audit reason and are recorded.</p>

      <section className="mt-8 rounded-2xl border border-border p-5">
        <h2 className="text-xl font-semibold">Search activity · last 24 hours</h2>
        <p className="mt-2 text-sm text-text-secondary">{searchSummary.searches_24h} searches · {searchSummary.zero_results_24h} returned no listings</p>
        {searchSummary.top_zero_result_queries.length > 0 && (
          <ul className="mt-4 divide-y divide-border">
            {searchSummary.top_zero_result_queries.map((entry) => (
              <li key={entry.query} className="flex justify-between gap-4 py-2 text-sm">
                <span>{entry.query}</span><span className="text-text-secondary">{entry.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Pending listings ({listings.length})</h2>
        {listings.length === 0 ? <p className="mt-3 text-sm text-text-secondary">No listings are waiting for review.</p> : (
          <div className="mt-4 space-y-4">
            {listings.map((listing) => (
              <article key={listing.id} className="rounded-2xl border border-border p-5">
                <h3 className="font-semibold">{listing.title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{listing.subcategory} · {listing.condition} · {listing.price_pkr} PKR · {listing.area}, {listing.city}</p>
                {listing.variant && <p className="mt-1 text-sm text-text-secondary">Variant: {listing.variant}</p>}
                {listing.subcategory === "Smartphone" && <p className="mt-1 text-sm text-text-secondary">PTA: {listing.pta_status}</p>}
                {listing.requires_manual_review && <p className="mt-2 text-sm font-semibold text-danger">Possible duplicate image — manual review required</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {listing.images.map((path, index) => (
                    <div key={path} className="relative h-24 w-24 overflow-hidden rounded-lg bg-surface">
                      <Image src={getListingImageUrl(path)} alt={`${listing.title}, photo ${index + 1}`} fill className="object-cover" />
                    </div>
                  ))}
                </div>
                <p className="mt-1 break-all text-xs text-text-muted">Seller ID: {listing.seller_id}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ModerationActionButton action="approve_listing" targetId={listing.id} label="Approve listing" />
                  <ModerationActionButton action="reject_listing" targetId={listing.id} label="Reject listing" />
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ModerationActionButton action="verify_seller" targetId={listing.seller_id} label="Verify seller" />
                  <ModerationActionButton action="suspend_seller" targetId={listing.seller_id} label="Suspend seller" />
                  <ModerationActionButton action="ban_user" targetId={listing.seller_id} label="Ban account" />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Open reports ({reports.length})</h2>
        {reports.length === 0 ? <p className="mt-3 text-sm text-text-secondary">No open reports.</p> : (
          <div className="mt-4 space-y-4">
            {reports.map((report) => (
              <article key={report.id} className="rounded-2xl border border-border p-5">
                <h3 className="font-semibold">{report.reason.replaceAll("_", " ")}</h3>
                <p className="mt-2 text-sm text-text-secondary">{report.details || "No additional details."}</p>
                <p className="mt-2 break-all text-xs text-text-muted">Listing {report.listing_id} · reporter {report.reporter_id}</p>
                <Link href={`/listing/${report.listing_id}`} className="mt-3 inline-block text-sm text-accent-secondary underline">View listing if still active</Link>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ModerationActionButton action="resolve_report" targetId={report.id} label="Resolve report" />
                  <ModerationActionButton action="dismiss_report" targetId={report.id} label="Dismiss report" />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
