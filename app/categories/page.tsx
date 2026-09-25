import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES } from "../../data/categories";

export const metadata: Metadata = {
  title: "Shop by Category",
  description: "Browse every TechDrop department: keyboards, monitors, audio, accessories, storage, and wearables.",
};

const categories = CATEGORIES;

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Shop by department</h1>
        <p className="mt-2 text-slate-600">Six departments, one obsession: tech that earns its spot on your desk.</p>
      </header>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link key={category.name} href={`/search?category=${encodeURIComponent(category.name)}`} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <span className="text-3xl" aria-hidden="true">{category.emoji}</span>
            <h2 className="mt-3 text-xl font-bold text-amazon-navy">{category.name}</h2>
            <p className="mt-2 text-sm text-slate-600">{category.description}</p>
            <span className="mt-5 inline-block text-sm font-semibold text-amazon-link">Shop now →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
