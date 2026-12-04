import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="font-bold text-text-primary">TechDrop</Link>
        <p>Pakistan&apos;s tech-only marketplace. Listings are provided by their sellers.</p>
        <Link href="/sell" className="font-medium text-accent-secondary hover:underline">List a device</Link>
      </div>
    </footer>
  );
}
