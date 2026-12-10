export const RECENT_SEARCH_LIMIT = 8;
export const RECENT_SEARCH_MAX_LENGTH = 200;
export const RECENT_SEARCHES_KEY = "techdrop.recent-searches.v1";
export const RECENT_SEARCHES_EVENT = "techdrop:recent-searches";

function stripControlCharacters(value: string): string {
  let output = "";
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    output += code < 32 || code === 127 ? " " : character;
  }
  return output;
}

export function cleanSearchTerm(term: string): string {
  return stripControlCharacters(term)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, RECENT_SEARCH_MAX_LENGTH)
    .trim();
}

export function addRecentSearch(list: readonly string[], term: string): string[] {
  const cleaned = cleanSearchTerm(term);
  if (!cleaned) return [...list];
  const needle = cleaned.toLowerCase();
  return [cleaned, ...list.filter((entry) => entry.toLowerCase() !== needle)].slice(0, RECENT_SEARCH_LIMIT);
}

export function removeRecentSearch(list: readonly string[], term: string): string[] {
  const needle = cleanSearchTerm(term).toLowerCase();
  if (!needle) return [...list];
  return list.filter((entry) => entry.toLowerCase() !== needle);
}

export function sanitizeRecentSearches(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const cleaned: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const term = cleanSearchTerm(entry);
    if (!term) continue;
    if (cleaned.some((existing) => existing.toLowerCase() === term.toLowerCase())) continue;
    cleaned.push(term);
    if (cleaned.length === RECENT_SEARCH_LIMIT) break;
  }
  return cleaned;
}

function browserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readRecentSearches(): string[] {
  const storage = browserStorage();
  if (!storage) return [];
  try {
    return sanitizeRecentSearches(JSON.parse(storage.getItem(RECENT_SEARCHES_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

function publish(list: string[]): string[] {
  try {
    browserStorage()?.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  } catch {
    // Storage can be full or blocked; history is best-effort.
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
  return list;
}

export function rememberSearch(term: string): string[] {
  return publish(addRecentSearch(readRecentSearches(), term));
}

export function forgetSearch(term: string): string[] {
  return publish(removeRecentSearch(readRecentSearches(), term));
}

export function clearRecentSearches(): void {
  try {
    browserStorage()?.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Storage can be blocked; there is nothing else to clear.
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
}
