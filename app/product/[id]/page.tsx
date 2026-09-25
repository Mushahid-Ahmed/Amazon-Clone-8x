import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Gallery from "../../../components/product/Gallery";
import BuyBox from "../../../components/product/BuyBox";
import ProductCard from "../../../components/product/ProductCard";
import RecentlyViewedTracker from "../../../components/RecentlyViewedTracker";
import ReviewsSection from "../../../components/ReviewsSection";
import { products } from "../../../data/products";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = products.find((item) => item.id === id);
  return product
    ? { title: `${product.title} | TechDrop`, description: product.description }
    : { title: "Product not found | TechDrop" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = products.find((item) => item.id === id);
  if (!product) notFound();

  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <RecentlyViewedTracker product={product} />

      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-text-secondary">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link href="/" className="hover:text-text-primary hover:underline">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/search?category=${encodeURIComponent(product.category)}`} className="hover:text-text-primary hover:underline">
              {product.category}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="truncate text-text-primary" aria-current="page">{product.title}</li>
        </ol>
      </nav>

      <div className="grid gap-12 lg:grid-cols-2">
        <Gallery product={product} />

        <div className="min-w-0">
          {product.brand && (
            <p className="text-sm font-semibold uppercase tracking-wider text-accent-secondary">{product.brand}</p>
          )}
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">{product.title}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-warning" aria-label={`${product.rating} out of 5 stars`}>
              {"★".repeat(Math.round(product.rating))}
              <span className="text-border">{"★".repeat(5 - Math.round(product.rating))}</span>
            </span>
            <span className="font-medium text-text-primary">{product.rating.toFixed(1)}</span>
            <a href="#reviews" className="text-accent-secondary hover:underline">
              {product.reviewCount.toLocaleString()} reviews
            </a>
            {product.isBestSeller && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">Best Seller</span>
            )}
          </div>

          <BuyBox product={product} />
        </div>
      </div>

      <section className="mt-16 grid gap-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">Product information</h2>
          <dl className="mt-4 overflow-hidden rounded-2xl border border-border">
            {Object.entries(product.specifications).map(([key, value], index) => (
              <div
                key={key}
                className={`flex justify-between gap-4 px-5 py-3 text-sm ${index % 2 ? "bg-background" : "bg-surface"}`}
              >
                <dt className="text-text-secondary">{key}</dt>
                <dd className="font-medium text-text-primary">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">About this product</h2>
          <p className="mt-4 leading-relaxed text-text-secondary">{product.description}</p>
        </div>
      </section>

      <ReviewsSection product={product} />

      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <h2 className="mb-8 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            You may also like
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
