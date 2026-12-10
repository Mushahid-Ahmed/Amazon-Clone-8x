import Form from "next/form";
import Link from "next/link";
import SessionNav from "./SessionNav";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-4 px-6 py-3">
        <Link href="/" aria-label="TechDrop home" className="shrink-0 text-xl font-bold tracking-tight text-text-primary">
          Tech<span className="text-accent-secondary">Drop</span>
        </Link>
        <Form action="/search" className="order-3 flex w-full flex-1 items-center md:order-2 md:w-auto">
          <label htmlFor="marketplace-search" className="sr-only">Search listings</label>
          <input
            id="marketplace-search"
            name="q"
            placeholder="Search phones, laptops and more"
            className="min-w-0 flex-1 rounded-l-full border border-border bg-background px-4 py-2 text-sm outline-none focus:border-accent-secondary"
          />
          <button type="submit" className="rounded-r-full bg-accent px-5 py-2 text-sm font-semibold text-white">
            Search
          </button>
        </Form>
        <nav aria-label="Main" className="order-2 ml-auto flex items-center gap-4 text-sm md:order-3">
          <Link href="/sell" className="font-semibold text-text-primary hover:underline">Sell</Link>
          <SessionNav />
        </nav>
      </div>
    </header>
  );
}
