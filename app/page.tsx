import Link from "next/link";
import { ArrowRight, ShieldCheck, Truck, Zap } from "lucide-react";
import ProductCard from "../components/product/ProductCard";
import { CATEGORIES } from "../data/categories";
import { products } from "../data/products";

// Computed from the catalog so the hero can never drift from what is real.
const PRODUCT_COUNT = products.length;
const CATEGORY_COUNT = CATEGORIES.length;
const MAX_DISCOUNT = Math.max(...products.map((product) => product.discount?.percent ?? 0));

const bestSellers = [...products]
  .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
  .slice(0, 8);

const newArrivals = products.filter((product) => product.isNew).slice(0, 6);

const TRUST_POINTS = [
  {
    icon: Zap,
    title: "Fast Delivery",
    copy: `Free shipping on orders over $25`,
  },
  {
    icon: ShieldCheck,
    title: "Secure Payments",
    copy: "Encrypted sessions, card details never stored",
  },
  {
    icon: Truck,
    title: "Order Tracking",
    copy: "Live status on every order, cancel any time before it ships",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-6 py-24 sm:py-32">
        <span className="mb-6 inline-block rounded-full bg-surface-raised px-3 py-1 text-xs font-medium text-text-secondary">
          ⚡ Premium Tech Marketplace
        </span>
        <h1 className="max-w-4xl text-4xl font-bold leading-tight tracking-tight text-text-primary sm:text-6xl">
          The marketplace
          <br className="hidden sm:block" />
          for tech enthusiasts.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-text-secondary sm:text-xl">
          Discover keyboards, monitors, audio gear, and accessories. Curated drops, real reviews,
          fast delivery.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-8 py-3 font-semibold text-white transition hover:bg-accent-hover"
          >
            Browse Products <ArrowRight size={18} />
          </Link>
          <Link
            href="/deals"
            className="inline-flex items-center rounded-full border border-border px-8 py-3 font-semibold text-text-primary transition hover:border-accent hover:bg-surface"
          >
            Today&apos;s Deals
          </Link>
        </div>

        <dl className="mt-16 flex flex-wrap items-center gap-x-10 gap-y-6">
          <Stat value={`${PRODUCT_COUNT}`} label="Products" />
          <Divider />
          <Stat value={`${CATEGORY_COUNT}`} label="Categories" />
          <Divider />
          <Stat value="$25" label="Free shipping over" />
        </dl>
      </section>

      <section aria-label="Shop by category" className="border-y border-border bg-surface py-8">
        <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-6 no-scrollbar">
          <Pill href="/search" label="All" />
          {CATEGORIES.map((category) => (
            <Pill
              key={category.name}
              href={`/search?category=${encodeURIComponent(category.name)}`}
              label={`${category.emoji} ${category.name}`}
            />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
            Best Sellers
          </h2>
          <Link
            href="/search?sort=rating"
            className="inline-flex items-center gap-1 text-sm font-semibold text-accent-secondary hover:underline"
          >
            See all <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-text-primary px-8 py-10 sm:px-12 sm:py-12">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              🔥 Today&apos;s Deals — Up to {MAX_DISCOUNT}% off
            </h2>
            <p className="mt-2 text-sm text-white/70 sm:text-base">
              Limited time savings across all categories
            </p>
          </div>
          <Link
            href="/deals"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2 font-semibold text-text-primary transition hover:bg-surface"
          >
            Shop Deals <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-24">
        <h2 className="mb-10 text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
          New This Week
        </h2>
        <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-surface">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-24 sm:grid-cols-3">
          {TRUST_POINTS.map(({ icon: Icon, title, copy }) => (
            <div key={title}>
              <Icon size={32} strokeWidth={1.5} className="text-accent" aria-hidden="true" />
              <h3 className="mt-5 text-lg font-semibold text-text-primary">{title}</h3>
              <p className="mt-2 text-sm text-text-secondary">{copy}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dd className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">{value}</dd>
      <dt className="mt-1 text-sm text-text-secondary">{label}</dt>
    </div>
  );
}

function Divider() {
  return <div aria-hidden="true" className="hidden h-10 w-px bg-border sm:block" />;
}

function Pill({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-text-primary transition hover:border-accent hover:bg-accent hover:text-white"
    >
      {label}
    </Link>
  );
}
