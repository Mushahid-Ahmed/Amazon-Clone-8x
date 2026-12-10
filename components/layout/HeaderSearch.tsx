"use client";

import Form from "next/form";
import Link from "next/link";
import { History, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  RECENT_SEARCHES_EVENT,
  RECENT_SEARCH_MAX_LENGTH,
  clearRecentSearches,
  forgetSearch,
  readRecentSearches,
  rememberSearch,
} from "../../lib/recent-searches";

export default function HeaderSearch() {
  const [recent, setRecent] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sync = () => setRecent(readRecentSearches());
    sync();
    window.addEventListener(RECENT_SEARCHES_EVENT, sync);
    window.addEventListener("storage", sync);
    // A click during hydration can focus the input before listeners attach.
    if (document.activeElement === inputRef.current) setOpen(true);
    return () => {
      window.removeEventListener(RECENT_SEARCHES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const needle = draft.trim().toLowerCase();
  const suggestions = needle
    ? recent.filter((term) => term.toLowerCase().includes(needle))
    : recent;
  const showPanel = open && suggestions.length > 0;

  return (
    <div
      className="relative order-3 flex w-full flex-1 items-center md:order-2 md:w-auto"
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <Form
        action="/search"
        className="flex w-full min-w-0 items-center"
        onSubmit={() => {
          if (draft.trim()) rememberSearch(draft);
          setOpen(false);
        }}
      >
        <label htmlFor="marketplace-search" className="sr-only">Search listings</label>
        <input
          ref={inputRef}
          id="marketplace-search"
          name="q"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={RECENT_SEARCH_MAX_LENGTH}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setOpen(true);
          }}
          placeholder="Search phones, laptops and more"
          className="min-w-0 flex-1 rounded-l-full border border-border bg-background px-4 py-2 text-sm outline-none focus:border-accent-secondary"
        />
        <button type="submit" className="rounded-r-full bg-accent px-5 py-2 text-sm font-semibold text-white">
          Search
        </button>
      </Form>
      {showPanel && (
        <div
          role="region"
          aria-label="Recent searches"
          className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-background shadow-lg"
        >
          <div className="flex items-center justify-between px-4 pt-3 pb-1">
            <span className="text-xs font-semibold tracking-wide text-text-secondary uppercase">Recent searches</span>
            <button
              type="button"
              onClick={() => clearRecentSearches()}
              className="text-xs font-semibold text-accent-secondary hover:underline"
            >
              Clear all
            </button>
          </div>
          <ul className="max-h-80 overflow-y-auto p-2">
            {suggestions.map((term) => (
              <li key={term} className="flex items-center">
                <Link
                  href={`/search?q=${encodeURIComponent(term)}`}
                  onClick={() => setOpen(false)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-sm text-text-primary hover:bg-surface"
                >
                  <History aria-hidden="true" className="size-4 shrink-0 text-text-secondary" />
                  <span className="truncate">{term}</span>
                </Link>
                <button
                  type="button"
                  aria-label={`Remove ${term} from recent searches`}
                  onClick={() => forgetSearch(term)}
                  className="shrink-0 rounded-full p-2 text-text-secondary hover:bg-surface hover:text-text-primary"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
