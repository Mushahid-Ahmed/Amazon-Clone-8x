"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { SearchSort } from "../lib/search";

const OPTIONS: Array<{ value: SearchSort; label: string }> = [
  { value: "relevance", label: "Featured" },
  { value: "price-low", label: "Price: Low to high" },
  { value: "price-high", label: "Price: High to low" },
  { value: "rating", label: "Avg. customer review" },
  { value: "newest", label: "Newest arrivals" },
  { value: "best-sellers", label: "Best sellers" },
];

export default function SearchSort() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  function change(value: string) {
    const next = new URLSearchParams(params.toString());
    next.set("sort", value);
    router.push(`${pathname}?${next.toString()}`);
  }
  return (
    <label className="flex items-center gap-2 text-sm text-text-secondary">
      Sort by:
      <select
        value={params.get("sort") ?? "relevance"}
        onChange={(event) => change(event.target.value)}
        className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-text-primary outline-none transition focus:border-accent"
      >
        {OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
