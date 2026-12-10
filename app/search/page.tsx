import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import RecordRecentSearch from "../../components/marketplace/RecordRecentSearch";
import SaveSearchButton from "../../components/marketplace/SaveSearchButton";
import SearchResults from "../../components/marketplace/SearchResults";
import { RESULTS_VIEW_COOKIE, normalizeResultsView } from "../../lib/results-view";
import {
  LISTING_CATEGORIES,
  LISTING_SUBCATEGORIES,
  PAKISTAN_CITIES,
  PTA_STATUSES,
} from "../../lib/marketplace";
import { hasSupabaseConfig } from "../../lib/supabase/server";
import { searchMarketplace, type SearchOverrides } from "../../lib/structured-search";

export const metadata: Metadata = {
  title: "Browse tech listings",
  description: "Search real seller-created technology listings in Pakistan.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function oneOf<T extends string>(value: string, values: readonly T[]): T | undefined {
  return values.find((candidate) => candidate === value);
}

function optionalPrice(value: string): number | undefined {
  if (!/^\d{1,10}$/.test(value)) return undefined;
  const parsed = Number(value);
  return parsed > 0 && parsed <= 1_000_000_000 ? parsed : undefined;
}

function pageHref(
  query: string,
  filters: SearchOverrides,
  page: number,
): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (filters.brand) params.set("brand", filters.brand);
  if (filters.category) params.set("category", filters.category);
  if (filters.subcategory) params.set("subcategory", filters.subcategory);
  if (filters.city) params.set("city", filters.city);
  if (filters.ptaStatus) params.set("pta_status", filters.ptaStatus);
  if (filters.area) params.set("area", filters.area);
  if (filters.minPrice) params.set("min_price", String(filters.minPrice));
  if (filters.maxPrice) params.set("max_price", String(filters.maxPrice));
  if (page > 1) params.set("page", String(page));
  return `/search?${params.toString()}`;
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const initialView = normalizeResultsView((await cookies()).get(RESULTS_VIEW_COOKIE)?.value);
  const query = first(params.q).slice(0, 200);
  const overrides: SearchOverrides = {
    brand: first(params.brand).slice(0, 80) || undefined,
    category: oneOf(first(params.category), LISTING_CATEGORIES),
    subcategory: oneOf(first(params.subcategory), LISTING_SUBCATEGORIES),
    city: oneOf(first(params.city), PAKISTAN_CITIES),
    ptaStatus: oneOf(first(params.pta_status), PTA_STATUSES),
    area: first(params.area).trim().slice(0, 100) || undefined,
    minPrice: optionalPrice(first(params.min_price)),
    maxPrice: optionalPrice(first(params.max_price)),
  };
  const requestedPage = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  const configured = hasSupabaseConfig();
  const result = configured ? await searchMarketplace(query, overrides, requestedPage) : null;
  const count = result?.totalCount ?? 0;
  const activeFilters = result?.query.filters ?? overrides;
  const hasFilters = Object.values(overrides).some((value) => value !== undefined);

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      {query ? <RecordRecentSearch query={query} /> : null}
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary">Browse tech listings</h1>
        <p className="mt-2 text-sm text-text-secondary">
          {configured ? `${count} active ${count === 1 ? "listing" : "listings"}` : "Marketplace search is not configured."}
        </p>
        {configured && (query || hasFilters) && <SaveSearchButton query={query} filters={overrides} />}
      </header>

      <form action="/search" className="mb-8 space-y-4 rounded-2xl border border-border p-5">
        <label htmlFor="listing-query" className="block text-sm font-medium">
          Search listings
          <input id="listing-query" name="q" defaultValue={query} placeholder="Brand, model, device type or location" className="mt-1 w-full rounded-xl border border-border px-4 py-3 outline-none focus:border-accent-secondary" />
        </label>
        <label className="text-sm font-medium">Area
          <input name="area" defaultValue={activeFilters.area} maxLength={100} placeholder="Neighbourhood" className="mt-1 w-full rounded-xl border border-border px-3 py-3" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="text-sm font-medium">
            <label htmlFor="filter-brand">Brand</label>
            <select id="filter-brand" name="brand" defaultValue={activeFilters.brand ?? ""} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3">
              <option value="">All brands</option>
              {activeFilters.brand && !result?.facets.brands.some((facet) => facet.value === activeFilters.brand) && <option>{activeFilters.brand}</option>}
              {result?.facets.brands.map((facet) => <option key={facet.value}>{facet.value}</option>)}
            </select>
          </div>
          <div className="text-sm font-medium">
            <label htmlFor="filter-category">Category</label>
            <select id="filter-category" name="category" defaultValue={activeFilters.category ?? ""} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3">
              <option value="">All categories</option>
              {LISTING_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="text-sm font-medium">
            <label htmlFor="filter-subcategory">Device type</label>
            <select id="filter-subcategory" name="subcategory" defaultValue={activeFilters.subcategory ?? ""} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3">
              <option value="">All device types</option>
              {LISTING_SUBCATEGORIES.map((subcategory) => <option key={subcategory}>{subcategory}</option>)}
            </select>
          </div>
          <div className="text-sm font-medium">
            <label htmlFor="filter-city">City</label>
            <select id="filter-city" name="city" defaultValue={activeFilters.city ?? ""} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3">
              <option value="">All cities</option>
              {PAKISTAN_CITIES.map((city) => <option key={city}>{city}</option>)}
            </select>
          </div>
          <div className="text-sm font-medium">
            <label htmlFor="filter-pta-status">PTA status</label>
            <select id="filter-pta-status" name="pta_status" defaultValue={activeFilters.ptaStatus ?? ""} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3">
              <option value="">Any status</option>
              {PTA_STATUSES.filter((status) => status !== "Not applicable").map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm font-medium">Min PKR
              <input name="min_price" type="number" min="1" defaultValue={activeFilters.minPrice} className="mt-1 w-full rounded-xl border border-border px-3 py-3" />
            </label>
            <label className="text-sm font-medium">Max PKR
              <input name="max_price" type="number" min="1" defaultValue={activeFilters.maxPrice} className="mt-1 w-full rounded-xl border border-border px-3 py-3" />
            </label>
          </div>
        </div>
        <button className="rounded-full bg-accent px-5 py-3 font-semibold text-white">Search</button>
      </form>

      {result && count > 0 && <SearchFacets facets={result.facets} />}
      {!configured ? (
        <EmptyState title="Marketplace setup is incomplete" body="Supabase configuration is required to search live listings." />
      ) : count === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <h2 className="text-lg font-semibold text-text-primary">
            {query || hasFilters ? "No active listings match these filters" : "No active listings yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-text-secondary">
            {query || hasFilters
              ? "Try removing a filter or save this search. Only active seller-created listings are shown."
              : "There are no seller-created listings available right now."}
          </p>
          {!!result?.alternatives.length && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {result.alternatives.map((alternative) => (
                <Link key={alternative.href} href={alternative.href} className="rounded-full border border-border px-4 py-2 text-sm font-medium text-accent-secondary hover:bg-background">
                  {alternative.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <SearchResults listings={result?.listings ?? []} initialView={initialView} />
          {result && result.pageCount > 1 && (
            <nav aria-label="Search result pages" className="mt-8 flex justify-center gap-4">
              {result.page > 1 && <Link href={pageHref(query, overrides, result.page - 1)} className="rounded-full border border-border px-4 py-2">Previous</Link>}
              <span className="px-3 py-2 text-sm text-text-secondary">Page {result.page} of {result.pageCount}</span>
              {result.page < result.pageCount && <Link href={pageHref(query, overrides, result.page + 1)} className="rounded-full border border-border px-4 py-2">Next</Link>}
            </nav>
          )}
        </>
      )}
    </section>
  );
}

function SearchFacets({ facets }: { facets: NonNullable<Awaited<ReturnType<typeof searchMarketplace>>["facets"]> }) {
  const groups = [
    ["Brands", facets.brands],
    ["Categories", facets.categories],
    ["Device types", facets.subcategories],
    ["Cities", facets.cities],
    ["PTA", facets.pta_statuses],
  ] as const;
  return (
    <section aria-label="Matching listing facets" className="mb-6 flex flex-wrap gap-3">
      {groups.map(([label, values]) => values.length > 0 && (
        <p key={label} className="rounded-full bg-surface px-3 py-2 text-xs text-text-secondary">
          <span className="font-semibold text-text-primary">{label}:</span>{" "}
          {values.slice(0, 5).map((facet) => `${facet.value} (${facet.count})`).join(" · ")}
        </p>
      ))}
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
