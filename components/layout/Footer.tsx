import Link from "next/link";
import { CATEGORIES } from "../../data/categories";

/** Every href here points at a route that exists in this app — no placeholder
 *  policy or marketing pages, which the backend has nothing to support. */
const SHOP_LINKS = [
  { label: "All Products", href: "/search" },
  { label: "New Drops", href: "/search?sort=newest" },
  { label: "Best Sellers", href: "/search?sort=best-sellers" },
  { label: "Deals", href: "/deals" },
  { label: "Browse Categories", href: "/categories" },
];

const ACCOUNT_LINKS = [
  { label: "Your Orders", href: "/orders" },
  { label: "Your Account", href: "/account" },
  { label: "Delivery Addresses", href: "/delivery" },
  { label: "Your Cart", href: "/cart" },
];

export default function Footer() {
  return (
    <footer className="bg-text-primary text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" aria-label="TechDrop home" className="flex items-center gap-0.5 text-xl tracking-tight">
            <span className="font-bold text-white">Tech</span>
            <span className="font-bold text-accent-secondary">Drop</span>
            <span aria-hidden="true" className="ml-0.5">⚡</span>
          </Link>
          <p className="mt-3 text-sm text-text-muted">The marketplace for tech enthusiasts.</p>
        </div>

        <nav aria-label="Shop">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Shop</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {SHOP_LINKS.map((link) => (
              <li key={link.href + link.label}>
                <Link href={link.href} className="text-text-muted transition hover:text-white">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Departments">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Departments</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {CATEGORIES.map((category) => (
              <li key={category.name}>
                <Link href={`/search?category=${encodeURIComponent(category.name)}`} className="text-text-muted transition hover:text-white">
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Account">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Your account</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {ACCOUNT_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-text-muted transition hover:text-white">{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 TechDrop. All rights reserved.</p>
          <p>Built with Next.js</p>
        </div>
      </div>
    </footer>
  );
}
