import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES } from "../../data/categories";
import { products } from "../../data/products";

export const metadata: Metadata = {
  title: "Shop by Category",
  description: "Browse every TechDrop department: keyboards, monitors, audio, accessories, storage, and wearables.",
};

const counts = CATEGORIES.map((category) => ({
  ...category,
  count: products.filter((product) => product.category === category.name).length,
}));

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 pb-24">
      <header className="py-24 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-text-primary sm:text-5xl">Browse by Category</h1>
        <p className="mx-auto mt-4 max-w-xl text-text-secondary">
          {counts.length} departments, {products.length} products. Pick a category and see everything we stock in it.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {counts.map((category) => (
          <Link
            key={category.name}
            href={`/search?category=${encodeURIComponent(category.name)}`}
            className="rounded-2xl border border-border bg-background p-8 shadow-sm transition hover:shadow-md"
          >
            <span className="text-3xl" aria-hidden="true">
              {category.emoji}
            </span>
            <h2 className="mt-4 text-xl font-bold text-text-primary">{category.name}</h2>
            <p className="mt-2 text-sm text-text-secondary">{category.description}</p>
            <p className="mt-4 text-sm text-text-secondary">
              {category.count} {category.count === 1 ? "product" : "products"}
            </p>
            <span className="mt-5 inline-block text-sm font-semibold text-accent-secondary">Browse →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
