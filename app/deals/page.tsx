import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "../../components/product/ProductCard";
import { products } from "../../data/products";
import { filterAndSortProducts, type SearchSort as SearchSortType } from "../../lib/search";

export const metadata: Metadata = {
  title: "Today's Deals",
  description: "Every discounted product in the TechDrop catalog, sorted however you like.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const SORTS: Array<{ id: SearchSortType; label: string }> = [
  { id: "relevance", label: "Featured" },
  { id: "price-low", label: "Price: low to high" },
  { id: "price-high", label: "Price: high to low" },
  { id: "rating", label: "Top rated" },
  { id: "newest", label: "Newest" },
];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DealsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const requestedSort = first(params.sort) as SearchSortType | undefined;
  const sort = requestedSort && SORTS.some((item) => item.id === requestedSort) ? requestedSort : "relevance";
  const deals = filterAndSortProducts(products, { deals: true, sort });
  const deepestDiscount = Math.max(...products.map((product) => product.discount?.percent ?? 0));

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <section className="rounded-2xl bg-text-primary px-8 py-12 text-white sm:px-12">
        <h1 className="text-4xl font-bold tracking-tight">Today&apos;s Deals</h1>
        <p className="mt-3 max-w-xl text-text-muted">
          Up to {deepestDiscount}% off across {deals.length} {deals.length === 1 ? "product" : "products"} in the catalog. Discounts
          are already applied to the prices below.
        </p>
      </section>

      <nav aria-label="Sort deals" className="mt-8 flex flex-wrap gap-2">
        {SORTS.map((item) => {
          const active = item.id === sort;
          return (
            <Link
              key={item.id}
              href={item.id === "relevance" ? "/deals" : `/deals?sort=${item.id}`}
              aria-current={active ? "true" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "border-accent bg-accent text-white"
                  : "border-border bg-background text-text-secondary hover:border-accent hover:text-text-primary"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <h2 className="sr-only">Products on sale</h2>
      <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {deals.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
