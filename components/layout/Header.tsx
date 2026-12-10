import Link from "next/link";
import HeaderSearch from "./HeaderSearch";
import SessionNav from "./SessionNav";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-4 px-6 py-3">
        <Link href="/" aria-label="TechDrop home" className="shrink-0 text-xl font-bold tracking-tight text-text-primary">
          Tech<span className="text-accent-secondary">Drop</span>
        </Link>
        <HeaderSearch />
        <nav aria-label="Main" className="order-2 ml-auto flex items-center gap-4 text-sm md:order-3">
          <Link href="/sell" className="font-semibold text-text-primary hover:underline">Sell</Link>
          <SessionNav />
        </nav>
      </div>
    </header>
  );
}
