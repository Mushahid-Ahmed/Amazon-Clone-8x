import type { Metadata } from "next";
import ListingCard from "../../components/marketplace/ListingCard";
import { getActiveListings } from "../../lib/marketplace-server";
import { hasSupabaseConfig } from "../../lib/supabase/server";

export const metadata: Metadata = {
  title: "Browse tech listings",
  description: "Search real seller-created technology listings in Pakistan.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = first(params.q).trim();
  const configured = hasSupabaseConfig();
  const listings = configured ? await getActiveListings(query) : [];

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">Browse tech listings</h1>
        <p className="mt-2 text-sm text-text-secondary">
          {configured ? `${listings.length} active ${listings.length === 1 ? "listing" : "listings"}` : "Marketplace search is not configured."}
        </p>
      </header>
      <form action="/search" className="mb-8 flex max-w-xl">
        <label htmlFor="listing-query" className="sr-only">Search listings</label>
        <input id="listing-query" name="q" defaultValue={query} placeholder="Brand, model or device" className="min-w-0 flex-1 rounded-l-xl border border-border px-4 py-3 outline-none focus:border-accent-secondary" />
        <button className="rounded-r-xl bg-accent px-5 font-semibold text-white">Search</button>
      </form>

      {!configured ? (
        <EmptyState title="Marketplace setup is incomplete" body="Supabase configuration is required to search live listings." />
      ) : listings.length === 0 ? (
        <EmptyState
          title={query ? "No active listings found" : "No active listings yet"}
          body={query ? "Try another brand or model. Only active seller-created listings are shown." : "There are no seller-created listings available right now."}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
        </div>
      )}
    </section>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
      <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm text-text-secondary">{body}</p>
    </div>
  );
}
