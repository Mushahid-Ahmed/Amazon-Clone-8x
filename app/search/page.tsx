import Link from "next/link";
import type { Metadata } from "next";
import SearchFilters from "../../components/SearchFilters";
import SearchSort from "../../components/SearchSort";
import ProductCard from "../../components/product/ProductCard";
import { products } from "../../data/products";
import { filterAndSortProducts, type SearchSort as SearchSortType } from "../../lib/search";

type SearchParams = Record<string, string | string[] | undefined>;
const sorts: SearchSortType[] = ["relevance", "price-low", "price-high", "rating", "newest", "best-sellers"];

function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }
function number(value: string | undefined) { const parsed = value ? Number(value) : undefined; return parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined; }
function enabled(value: string | undefined) { return value === "1" || value === "true" || value === ""; }

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const query = first(params.q)?.trim();
  const category = first(params.category);
  const label = query ? `Search results for "${query}"` : category ? `${category} products` : "Search products";
  return { title: `${label} | TechDrop`, description: `Browse ${label.toLowerCase()} on TechDrop.` };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = first(params.q)?.trim() ?? "";
  const category = first(params.category);
  const brandParam = first(params.brand);
  const sortParam = first(params.sort);
  const sort = sorts.includes(sortParam as SearchSortType) ? (sortParam as SearchSortType) : "relevance";
  const minPrice = number(first(params.minPrice));
  const maxPrice = number(first(params.maxPrice));
  const minRating = number(first(params.minRating));
  const brands = brandParam?.split(",").filter(Boolean) ?? [];
  const prime = enabled(first(params.prime));
  const deals = enabled(first(params.deals));

  const results = filterAndSortProducts(products, {
    query, category, brands, minPrice, maxPrice, minRating, prime, deals, sort,
  });

  const title = query ? `Results for "${query}"` : category ?? "All Products";
  const active = {
    q: query || undefined,
    category: category ?? undefined,
    brands,
    minPrice,
    maxPrice,
    minRating,
    prime,
    deals,
    sort: sortParam ?? undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-6">
      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SearchFilters products={products} active={active} />
        </div>

        <section className="min-w-0 flex-1 py-10">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-text-secondary">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-text-primary hover:underline">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/search" className="hover:text-text-primary hover:underline">Search</Link></li>
              {query && (<><li aria-hidden="true">/</li><li className="text-text-primary" aria-current="page">{query}</li></>)}
            </ol>
          </nav>

          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">{title}</h1>
              <p className="mt-1 text-sm text-text-secondary">
                {results.length.toLocaleString()} {results.length === 1 ? "result" : "results"}
              </p>
            </div>
            <SearchSort />
          </div>

          {results.length > 0 ? (
            <>
              <h2 className="sr-only">Products</h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-border bg-surface px-6 py-20 text-center">
              <h2 className="text-xl font-semibold text-text-primary">No results found</h2>
              <p className="mt-2 text-sm text-text-secondary">Try adjusting your filters or searching for something else.</p>
              <Link href="/search" className="mt-6 inline-block rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark">
                Clear filters
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
