import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <SearchX size={64} className="text-border" aria-hidden="true" />
      <h1 className="mt-6 text-4xl font-bold">Page not found</h1>
      <p className="mt-3 text-text-secondary">The page may have moved, or the address may be incorrect.</p>
      <Link href="/" className="mt-8 rounded-full bg-accent px-6 py-3 font-semibold text-white transition hover:bg-accent-dark">Back to home</Link>
    </div>
  );
}
