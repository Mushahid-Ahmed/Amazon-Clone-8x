"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, LogOut, MapPin, Menu, Package, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useStore } from "../../context/StoreContext";
import { openCartDrawer } from "../cart/CartDrawer";
import { CATEGORIES } from "../../data/categories";

const NAV_LINKS: Array<{ label: string; href: string }> = [
  { label: "All Products", href: "/search" },
  { label: "New Drops", href: "/search?sort=newest" },
  { label: "Best Sellers", href: "/search?sort=best-sellers" },
  { label: "Deals", href: "/deals" },
  ...CATEGORIES.slice(0, 3).map((category) => ({
    label: category.name,
    href: `/search?category=${encodeURIComponent(category.name)}`,
  })),
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { cartItemCount, authUser, signOut, offline } = useStore();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  // Badge counts and the avatar derive from client-only state; rendering them
  // empty until mount keeps server and client markup identical.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!accountOpen) return;
    function close(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [accountOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    setMobileOpen(false);
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
  }

  async function handleSignOut() {
    setAccountOpen(false);
    await signOut();
    router.push("/");
  }

  // Header sits inside a Suspense boundary (useSearchParams), so React may
  // hydrate it after the store has already restored cart and session data.
  // Everything client-only stays at its server value until mount.
  const user = mounted ? authUser : null;
  const badgeCount = mounted ? cartItemCount : 0;
  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? "?";
  const search = searchParams.toString();
  const currentUrl = search ? `${pathname}?${search}` : pathname;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-6">
        <Link href="/" aria-label="TechDrop home" className="flex shrink-0 items-center gap-0.5 text-xl tracking-tight">
          <span className="font-bold text-text-primary">Tech</span>
          <span className="font-bold text-accent-secondary">Drop</span>
          <span aria-hidden="true" className="ml-0.5">⚡</span>
        </Link>

        <form onSubmit={submitSearch} className="relative hidden min-w-0 flex-1 items-center md:flex">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tech products..."
            aria-label="Search tech products"
            className="w-full rounded-full border border-border bg-background py-2 pl-4 pr-11 text-sm text-text-primary outline-none transition placeholder:text-text-muted focus:border-accent"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 flex h-8 w-8 items-center justify-center rounded-full text-text-secondary transition hover:bg-surface hover:text-text-primary"
          >
            <Search size={18} />
          </button>
        </form>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {user ? (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-2 transition hover:bg-surface"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
                  {initial}
                </span>
                <span className="hidden max-w-28 truncate text-sm font-medium text-text-primary sm:block">
                  {user.name}
                </span>
                <ChevronDown size={16} className="text-text-secondary" />
              </button>
              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl border border-border bg-background py-1 shadow-md"
                >
                  <MenuLink href="/account" icon={<UserRound size={16} />} label="Account" onSelect={() => setAccountOpen(false)} />
                  <MenuLink href="/orders" icon={<Package size={16} />} label="Orders" onSelect={() => setAccountOpen(false)} />
                  <MenuLink href="/delivery" icon={<MapPin size={16} />} label="Addresses" onSelect={() => setAccountOpen(false)} />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-danger transition hover:bg-surface"
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-3 sm:flex">
              <Link href="/auth?redirect=/account" className="text-sm font-medium text-text-secondary transition hover:text-text-primary">
                Sign in
              </Link>
              <Link
                href="/auth?redirect=/account"
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark"
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => openCartDrawer()}
            aria-label={`Cart, ${badgeCount} items`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border text-text-secondary transition hover:border-accent hover:text-text-primary"
          >
            <ShoppingBag size={20} />
            {badgeCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-white">
                {badgeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full text-text-secondary md:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mounted && offline && (
        <p className="bg-surface-raised px-6 py-1.5 text-center text-xs text-text-primary">
          Connection lost — your cart is saved on this device and will sync when you&apos;re back online.
        </p>
      )}

      <nav aria-label="Departments" className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-6 no-scrollbar">
          {NAV_LINKS.map((link) => {
            const active = mounted && currentUrl === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap border-b-2 py-2.5 text-sm transition ${
                  active
                    ? "border-accent font-semibold text-text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-border bg-background px-6 py-4 md:hidden">
          <form onSubmit={submitSearch} className="relative mb-4 flex items-center">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tech products..."
              aria-label="Search tech products"
              className="w-full rounded-full border border-border bg-background py-2 pl-4 pr-11 text-sm outline-none focus:border-accent"
            />
            <button type="submit" aria-label="Search" className="absolute right-1 flex h-8 w-8 items-center justify-center rounded-full text-text-secondary">
              <Search size={18} />
            </button>
          </form>
          {!user ? (
            <div className="flex flex-col gap-2">
              <Link href="/auth?redirect=/account" onClick={() => setMobileOpen(false)} className="rounded-full border border-border px-5 py-2 text-center text-sm font-semibold text-text-primary">
                Sign in
              </Link>
              <Link href="/auth?redirect=/account" onClick={() => setMobileOpen(false)} className="rounded-full bg-accent px-5 py-2 text-center text-sm font-semibold text-white">
                Get Started
              </Link>
            </div>
          ) : (
            <Link href="/account" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-text-primary">
              Your account
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon, label, onSelect }: { href: string; icon: React.ReactNode; label: string; onSelect: () => void }) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onSelect}
      className="flex items-center gap-2 px-4 py-2 text-sm text-text-primary transition hover:bg-surface"
    >
      {icon}
      {label}
    </Link>
  );
}
