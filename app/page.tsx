import Link from "next/link";
import ListingCard from "../components/marketplace/ListingCard";
import { getActiveListings } from "../lib/marketplace-server";
import { hasSupabaseConfig } from "../lib/supabase/server";

export default async function HomePage() {
  const configured = hasSupabaseConfig();
  const listings = configured ? await getActiveListings() : [];

  return (
    <div className="mx-auto max-w-7xl px-6">
      <section className="py-20 sm:py-28">
        <p className="text-sm font-semibold text-accent-secondary">Pakistan&apos;s tech-only marketplace</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-text-primary sm:text-6xl">
          Buy and sell tech, locally.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-text-secondary">
          Find phones, computers, components and accessories listed by people in Pakistan.
          Listings appear only when a seller creates them.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/search" className="rounded-full bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-dark">
            Browse listings
          </Link>
          <Link href="/sell" className="rounded-full border border-border px-6 py-3 font-semibold text-text-primary hover:bg-surface">
            List your device
          </Link>
        </div>
      </section>

      <section className="border-t border-border py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text-primary">Recently listed</h2>
            <p className="mt-1 text-sm text-text-secondary">Active listings from sellers.</p>
          </div>
          <Link href="/search" className="text-sm font-semibold text-accent-secondary hover:underline">Browse all</Link>
        </div>

        {!configured ? (
          <EmptyState
            title="Marketplace setup is incomplete"
            body="Listings are unavailable until the Supabase project is configured."
          />
        ) : listings.length === 0 ? (
          <EmptyState
            title="No listings yet"
            body="There are no active devices listed right now. Check back later or be the first to list one."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listings.slice(0, 8).map((listing) => <ListingCard key={listing.id} listing={listing} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
      <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm text-text-secondary">{body}</p>
    </div>
  );
}
