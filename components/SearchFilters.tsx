import Link from "next/link";
import type { Product } from "../types";
import { CATEGORIES } from "../data/categories";

export interface ActiveFilters {
  q?: string;
  category?: string;
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  prime: boolean;
  deals: boolean;
  sort?: string;
}

const pricePresets = [
  { label: "Under $25", min: undefined, max: 25 },
  { label: "$25 to $50", min: 25, max: 50 },
  { label: "$50 to $100", min: 50, max: 100 },
  { label: "$100 & above", min: 100, max: undefined },
];

/**
 * Filters are plain links so the page stays a server component and every
 * result set is a shareable, bookmarkable URL. Keys set to null are dropped.
 */
function buildHref(active: ActiveFilters, changes: Record<string, string | null>) {
  const params = new URLSearchParams();
  const merged: Record<string, string | null> = {
    q: active.q ?? null,
    category: active.category ?? null,
    brand: active.brands.length ? active.brands.join(",") : null,
    minPrice: active.minPrice === undefined ? null : String(active.minPrice),
    maxPrice: active.maxPrice === undefined ? null : String(active.maxPrice),
    minRating: active.minRating === undefined ? null : String(active.minRating),
    prime: active.prime ? "1" : null,
    deals: active.deals ? "1" : null,
    sort: active.sort ?? null,
    ...changes,
  };
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}

export default function SearchFilters({ products, active }: { products: Product[]; active: ActiveFilters }) {
  const brands = [...new Set(products.map((product) => product.brand).filter(Boolean))].sort() as string[];
  const countIn = (predicate: (product: Product) => boolean) => products.filter(predicate).length;

  const activeCount =
    Number(Boolean(active.category)) +
    Number(Boolean(active.minRating)) +
    Number(Boolean(active.minPrice || active.maxPrice)) +
    active.brands.length +
    Number(Boolean(active.prime)) +
    Number(Boolean(active.deals));

  const groups = (
    <>
      <FilterGroup title="Department">
        {CATEGORIES.map((category) => {
          const selected = active.category === category.name;
          return (
            <FilterRow key={category.name} selected={selected}>
              <Link
                href={buildHref(active, { category: selected ? null : category.name })}
                aria-current={selected ? "true" : undefined}
                className="flex w-full items-center justify-between gap-2 py-1 text-sm text-text-primary hover:text-accent-secondary"
              >
                <span>{category.name}</span>
                <span className="text-xs text-text-secondary">{countIn((p) => p.category === category.name)}</span>
              </Link>
            </FilterRow>
          );
        })}
      </FilterGroup>

      <FilterGroup title="Customer Reviews">
        {[4, 3, 2].map((rating) => {
          const selected = active.minRating === rating;
          return (
            <FilterRow key={rating} selected={selected}>
              <Link
                href={buildHref(active, { minRating: selected ? null : String(rating) })}
                className="flex items-center gap-2 py-1 text-sm text-text-primary hover:text-accent-secondary"
              >
                <span aria-hidden="true" className="text-warning">
                  {"★".repeat(rating)}
                  <span className="text-border">{"★".repeat(5 - rating)}</span>
                </span>
                <span>&amp; up</span>
              </Link>
            </FilterRow>
          );
        })}
      </FilterGroup>

      <FilterGroup title="Price">
        {pricePresets.map((preset) => {
          const selected = active.minPrice === preset.min && active.maxPrice === preset.max;
          return (
            <li key={preset.label}>
              <Link
                href={buildHref(active, {
                  minPrice: selected || preset.min === undefined ? null : String(preset.min),
                  maxPrice: selected || preset.max === undefined ? null : String(preset.max),
                })}
                className={`block py-1 text-sm hover:underline ${selected ? "font-semibold text-accent" : "text-accent-secondary"}`}
              >
                {preset.label}
              </Link>
            </li>
          );
        })}
      </FilterGroup>

      <details open={active.brands.length > 0} className="border-t border-border py-4">
        <summary className="cursor-pointer text-sm font-semibold text-text-primary">Brand</summary>
        <ul className="mt-3 grid max-h-72 grid-cols-2 gap-x-3 overflow-y-auto lg:grid-cols-1">
          {brands.map((brand) => {
            const selected = active.brands.includes(brand);
            const next = selected ? active.brands.filter((item) => item !== brand) : [...active.brands, brand];
            return (
              <li key={brand}>
                <Link
                  href={buildHref(active, { brand: next.length ? next.join(",") : null })}
                  aria-current={selected ? "true" : undefined}
                  className={`flex items-center gap-2 py-1 text-sm hover:text-accent-secondary ${
                    selected ? "font-semibold text-accent" : "text-text-primary"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none ${
                      selected ? "border-accent bg-accent text-white" : "border-border bg-background"
                    }`}
                  >
                    {selected ? "✓" : ""}
                  </span>
                  <span className="truncate">{brand}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </details>

      <FilterGroup title="Programs">
        <FilterRow selected={active.prime}>
          <Link
            href={buildHref(active, { prime: active.prime ? null : "1" })}
            className="flex items-center gap-2 py-1 text-sm text-text-primary hover:text-accent-secondary"
          >
            <Check selected={active.prime} /> Free-delivery eligible
          </Link>
        </FilterRow>
        <FilterRow selected={active.deals}>
          <Link
            href={buildHref(active, { deals: active.deals ? null : "1" })}
            className="flex items-center gap-2 py-1 text-sm text-text-primary hover:text-accent-secondary"
          >
            <Check selected={active.deals} /> Today&apos;s deals
          </Link>
        </FilterRow>
      </FilterGroup>
    </>
  );

  return (
    <aside aria-label="Filters" className="lg:w-64 lg:shrink-0 lg:border-r lg:border-border lg:pr-6">
      <div className="hidden lg:block">
        <div className="flex items-center justify-between py-6">
          <h2 className="text-base font-semibold text-text-primary">Filters</h2>
          <Link href="/search" className="text-sm font-medium text-accent-secondary hover:underline">
            Clear all
          </Link>
        </div>
        {groups}
      </div>

      <div className="py-6 lg:hidden">
        <details className="rounded-2xl border border-border bg-surface">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-text-primary">
            Filters{activeCount > 0 ? ` (${activeCount})` : ""}
          </summary>
          <div className="border-t border-border px-4 pb-2">
            <div className="flex justify-end py-2">
              <Link href="/search" className="text-sm font-medium text-accent-secondary hover:underline">
                Clear all
              </Link>
            </div>
            {groups}
          </div>
        </details>
      </div>
    </aside>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-4">
      <h3 className="mb-2 text-sm font-semibold text-text-primary">{title}</h3>
      <ul className="space-y-0.5">{children}</ul>
    </section>
  );
}

function FilterRow({ selected, children }: { selected: boolean; children: React.ReactNode }) {
  return <li className={selected ? "rounded-lg bg-surface-raised px-2" : "px-2"}>{children}</li>;
}

function Check({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none ${
        selected ? "border-accent bg-accent text-white" : "border-border bg-background"
      }`}
    >
      {selected ? "✓" : ""}
    </span>
  );
}
