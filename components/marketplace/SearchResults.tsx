"use client";

import { LayoutGrid, List } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { ListingSummary } from "../../lib/marketplace";
import {
  RESULTS_VIEW_COOKIE,
  RESULTS_VIEW_STORAGE_KEY,
  normalizeResultsView,
  resultsGridClass,
  type ResultsView,
} from "../../lib/results-view";
import ListingCard from "./ListingCard";

const VIEW_EVENT = "techdrop:results-view";

function subscribe(onChange: () => void) {
  window.addEventListener(VIEW_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(VIEW_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): string | null {
  try {
    return window.localStorage.getItem(RESULTS_VIEW_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

function rememberResultsView(view: ResultsView) {
  try {
    window.localStorage.setItem(RESULTS_VIEW_STORAGE_KEY, view);
  } catch {
    // Preference is best-effort.
  }
  document.cookie = `${RESULTS_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new Event(VIEW_EVENT));
}

export default function SearchResults({
  listings,
  initialView,
}: {
  listings: ListingSummary[];
  initialView: ResultsView;
}) {
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const view = normalizeResultsView(stored ?? initialView);

  const buttonClass = (active: boolean) =>
    `rounded-full p-2 ${active ? "bg-accent text-white" : "text-text-secondary hover:bg-surface"}`;

  return (
    <div>
      <div className="mb-4 flex items-center justify-end gap-2">
        <span id="results-view-label" className="text-sm text-text-secondary">View</span>
        <div role="group" aria-labelledby="results-view-label" className="flex items-center gap-1 rounded-full border border-border bg-background p-1">
          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            title="List view"
            onClick={() => rememberResultsView("list")}
            className={buttonClass(view === "list")}
          >
            <List aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            title="Grid view"
            onClick={() => rememberResultsView("grid")}
            className={buttonClass(view === "grid")}
          >
            <LayoutGrid aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
      <div className={resultsGridClass(view)}>
        {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
      </div>
    </div>
  );
}
