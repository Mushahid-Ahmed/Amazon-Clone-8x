export type ResultsView = "list" | "grid";

export const RESULTS_VIEW_COOKIE = "techdrop-results-view";
export const RESULTS_VIEW_STORAGE_KEY = "techdrop.results-view.v1";

export function normalizeResultsView(value: unknown): ResultsView {
  return value === "grid" ? "grid" : "list";
}

export function resultsGridClass(view: ResultsView): string {
  return view === "grid"
    ? "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
    : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4";
}
