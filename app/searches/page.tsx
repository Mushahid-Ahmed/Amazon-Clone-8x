import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import DeleteSavedSearchButton from "../../components/marketplace/DeleteSavedSearchButton";
import { formatPkr } from "../../lib/marketplace";
import { normalizeSearchText } from "../../lib/search-parser";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../lib/supabase/server";

export const metadata: Metadata = { title: "Saved searches", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SavedSearch = {
  id: string;
  normalized_query: string;
  filters: Record<string, unknown>;
  created_at: string;
};

function textValue(filters: Record<string, unknown>, key: string): string | undefined {
  const value = filters[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function priceValue(filters: Record<string, unknown>, key: string): number | undefined {
  const value = filters[key];
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined;
}

function variantTerms(filters: Record<string, unknown>): string[] {
  const value = filters.variantTerms;
  return Array.isArray(value) ? value.filter((term): term is string => typeof term === "string" && term.trim().length > 0) : [];
}

function matchesFilterKey(search: SavedSearch): boolean {
  const entries = Object.entries(search.filters)
    .filter(([, value]) => value !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  if (!entries.length) return false;
  return search.normalized_query === normalizeSearchText(JSON.stringify(Object.fromEntries(entries)));
}

function searchHref(search: SavedSearch): string {
  const params = new URLSearchParams();
  const filterOnly = matchesFilterKey(search);
  const queryParts = filterOnly || !search.normalized_query ? [] : [search.normalized_query];
  const model = textValue(search.filters, "model");
  if (model) queryParts.push(model);
  queryParts.push(...variantTerms(search.filters));
  const query = queryParts.join(" ").trim();
  if (query) params.set("q", query);
  const pairs: Array<[string, string | undefined]> = [
    ["brand", textValue(search.filters, "brand")],
    ["category", textValue(search.filters, "category")],
    ["subcategory", textValue(search.filters, "subcategory")],
    ["city", textValue(search.filters, "city")],
    ["area", textValue(search.filters, "area")],
    ["pta_status", textValue(search.filters, "ptaStatus")],
  ];
  for (const [key, value] of pairs) {
    if (value) params.set(key, value);
  }
  const minPrice = priceValue(search.filters, "minPrice");
  const maxPrice = priceValue(search.filters, "maxPrice");
  if (minPrice) params.set("min_price", String(minPrice));
  if (maxPrice) params.set("max_price", String(maxPrice));
  return `/search?${params.toString()}`;
}

function filterSummary(search: SavedSearch): string[] {
  const chips: string[] = [];
  for (const key of ["brand", "category", "subcategory"] as const) {
    const value = textValue(search.filters, key);
    if (value) chips.push(value);
  }
  const ptaStatus = textValue(search.filters, "ptaStatus");
  if (ptaStatus) chips.push(`PTA ${ptaStatus}`);
  const city = textValue(search.filters, "city");
  const area = textValue(search.filters, "area");
  if (city || area) chips.push([area, city].filter(Boolean).join(", "));
  const minPrice = priceValue(search.filters, "minPrice");
  const maxPrice = priceValue(search.filters, "maxPrice");
  if (minPrice && maxPrice) chips.push(`${formatPkr(minPrice)} to ${formatPkr(maxPrice)}`);
  else if (minPrice) chips.push(`From ${formatPkr(minPrice)}`);
  else if (maxPrice) chips.push(`Up to ${formatPkr(maxPrice)}`);
  return chips;
}

export default async function SavedSearchesPage() {
  if (!hasSupabaseConfig()) redirect("/search");
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const { data, error } = await supabase
    .from("saved_searches")
    .select("id,normalized_query,filters,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load saved searches: ${error.message}`);
  const searches = (data ?? []) as SavedSearch[];

  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-text-primary">Saved searches</h1>
      <p className="mt-2 text-sm text-text-secondary">
        Saved searches stay on your account and can be reopened at any time. Notifications are not active yet.
      </p>
      {searches.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <h2 className="text-lg font-semibold text-text-primary">No saved searches yet</h2>
          <p className="mt-2 text-sm text-text-secondary">Save a search from the browse page and it will appear here.</p>
          <Link href="/search" className="mt-4 inline-flex rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white">
            Browse listings
          </Link>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-border rounded-2xl border border-border">
          {searches.map((search) => {
            const filterOnly = matchesFilterKey(search);
            const summary = filterSummary(search);
            return (
              <li key={search.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Link href={searchHref(search)} className="text-base font-semibold text-text-primary hover:underline">
                    {filterOnly ? (summary[0] ?? "Filtered search") : search.normalized_query}
                  </Link>
                  {(filterOnly ? summary.slice(1) : summary).length > 0 && (
                    <p className="mt-1 text-sm text-text-secondary">
                      {(filterOnly ? summary.slice(1) : summary).join(" · ")}
                    </p>
                  )}
                </div>
                <DeleteSavedSearchButton id={search.id} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
