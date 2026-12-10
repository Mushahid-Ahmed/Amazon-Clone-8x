import { z } from "zod";
import { CONDITIONS, LISTING_CATEGORIES, LISTING_SUBCATEGORIES, PTA_STATUSES, type ListingSummary } from "./marketplace";
import { createSupabasePublicServerClient } from "./supabase/server";
import {
  normalizeSearchText,
  parseSearchQuery,
  type ParsedSearch,
  type SearchAliases,
  type SearchFilters,
} from "./search-parser";

const PAGE_SIZE = 48;

const listingSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  brand: z.string(),
  model: z.string(),
  category: z.enum(LISTING_CATEGORIES),
  subcategory: z.enum(LISTING_SUBCATEGORIES),
  variant: z.string().nullable(),
  condition: z.enum(CONDITIONS),
  price_pkr: z.number().int().positive(),
  city: z.string(),
  area: z.string(),
  pta_status: z.enum(PTA_STATUSES),
  images: z.array(z.string()),
  status: z.literal("active"),
  created_at: z.string(),
});

const searchFacetSchema = z.object({
  value: z.string(),
  count: z.number().int().nonnegative(),
});

const searchResponseSchema = z.object({
  total_count: z.number().int().nonnegative(),
  listings: z.array(listingSummarySchema),
  facets: z.object({
    brands: z.array(searchFacetSchema),
    categories: z.array(searchFacetSchema),
    subcategories: z.array(searchFacetSchema),
    cities: z.array(searchFacetSchema),
    pta_statuses: z.array(searchFacetSchema),
  }),
});

const searchAliasesSchema = z.object({
  brands: z.array(z.object({ alias: z.string(), brand: z.string() })),
  models: z.array(z.object({ alias: z.string(), brand: z.string(), model: z.string() })),
  categories: z.array(z.object({ alias: z.string(), category: z.enum(LISTING_CATEGORIES) })),
  subcategories: z.array(z.object({
    alias: z.string(),
    category: z.enum(LISTING_CATEGORIES),
    subcategory: z.enum(LISTING_SUBCATEGORIES),
  })),
  cities: z.array(z.object({ alias: z.string(), city: z.string() })),
});

export interface SearchFacet {
  value: string;
  count: number;
}

export interface SearchFacets {
  brands: SearchFacet[];
  categories: SearchFacet[];
  subcategories: SearchFacet[];
  cities: SearchFacet[];
  pta_statuses: SearchFacet[];
}

export interface SearchAlternative {
  label: string;
  href: string;
}

export interface MarketplaceSearchResult {
  query: ParsedSearch;
  listings: ListingSummary[];
  totalCount: number;
  page: number;
  pageCount: number;
  facets: SearchFacets;
  alternatives: SearchAlternative[];
}

export type SearchOverrides = Partial<SearchFilters>;

const SEARCH_ALIAS_CACHE_MS = 5 * 60_000;
let searchAliasCache: { aliases: SearchAliases; expiresAt: number } | null = null;

async function loadSearchAliases(): Promise<SearchAliases> {
  if (searchAliasCache && searchAliasCache.expiresAt > Date.now()) return searchAliasCache.aliases;
  const supabase = createSupabasePublicServerClient();
  const { data, error } = await supabase.rpc("get_search_aliases");
  if (error) throw new Error(`Could not load search aliases: ${error.message}`);
  const aliases = searchAliasesSchema.safeParse(data);
  if (!aliases.success) throw new Error("Search aliases returned an invalid response.");
  searchAliasCache = { aliases: aliases.data, expiresAt: Date.now() + SEARCH_ALIAS_CACHE_MS };
  return aliases.data;
}

function analyticsQuery(input: string): string {
  const minimized = input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ")
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, " ")
  return normalizeSearchText(minimized).slice(0, 200);
}

function analyticsFilters(filters: SearchFilters): Partial<SearchFilters> {
  const minimized: Partial<SearchFilters> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (typeof value === "number" || typeof value === "boolean") {
      Object.assign(minimized, { [key]: value });
    } else if (typeof value === "string") {
      const safe = analyticsQuery(value);
      if (safe) Object.assign(minimized, { [key]: safe });
    } else if (Array.isArray(value)) {
      const safe = value.map((item) => analyticsQuery(item)).filter(Boolean);
      if (safe.length) Object.assign(minimized, { [key]: safe });
    }
  }
  return minimized;
}

function buildAlternatives(query: ParsedSearch): SearchAlternative[] {
  const alternatives: SearchAlternative[] = [];
  const modelQuery = [query.filters.brand, query.filters.model, query.searchText].filter(Boolean).join(" ");
  if (query.filters.brand && query.filters.model) {
    alternatives.push({
      label: `Browse all ${query.filters.brand} listings`,
      href: `/search?q=${encodeURIComponent(query.filters.brand)}`,
    });
  }
  if ((query.filters.city || query.filters.area || query.filters.minPrice || query.filters.maxPrice || query.filters.ptaStatus) && modelQuery) {
    alternatives.push({
      label: "Remove location, PTA, and price filters",
      href: `/search?q=${encodeURIComponent(modelQuery)}`,
    });
  }
  alternatives.push({ label: "Browse all active listings", href: "/search" });
  return alternatives;
}

export async function searchMarketplace(
  input: string,
  overrides: SearchOverrides = {},
  requestedPage = 1,
): Promise<MarketplaceSearchResult> {
  const page = Math.max(1, Math.floor(requestedPage));
  const aliases = await loadSearchAliases();
  const query = parseSearchQuery(input, aliases, overrides);
  const supabase = createSupabasePublicServerClient();
  const { data, error } = await supabase.rpc("search_active_listings", {
    p_search_text: query.searchText || null,
    p_brand: query.filters.brand ?? null,
    p_model: query.filters.model ?? null,
    p_category: query.filters.category ?? null,
    p_subcategory: query.filters.subcategory ?? null,
    p_variant_terms: query.filters.variantTerms.length ? query.filters.variantTerms : null,
    p_pta_status: query.filters.ptaStatus ?? null,
    p_city: query.filters.city ?? null,
    p_area: query.filters.area ?? null,
    p_min_price: query.filters.minPrice ?? null,
    p_max_price: query.filters.maxPrice ?? null,
    p_brand_conflict: query.conflictingBrand,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) throw new Error(`Could not search active listings: ${error.message}`);
  const parsedResponse = searchResponseSchema.safeParse(data);
  if (!parsedResponse.success) throw new Error("Search returned an invalid response.");
  const response = parsedResponse.data;

  const safeFilters = analyticsFilters(query.filters);
  const filterSummary = Object.values(safeFilters)
    .flatMap((value) => Array.isArray(value) ? value : value === undefined ? [] : [String(value)])
    .join(" ");
  const normalizedQuery = (analyticsQuery(input) || normalizeSearchText(filterSummary)).slice(0, 200);
  const hasSearchIntent = Boolean(query.normalizedQuery)
    || query.filters.variantTerms.length > 0
    || Object.entries(query.filters).some(([key, value]) => key !== "variantTerms" && Boolean(value));
  if (normalizedQuery) {
    const { error: logError } = await supabase.from("query_events").insert({
      normalized_query: normalizedQuery,
      filters: safeFilters,
      result_count: response.total_count,
    });
    if (logError) console.error("[search] query event could not be recorded:", logError.message);
  }

  return {
    query,
    listings: response.listings,
    totalCount: response.total_count,
    page,
    pageCount: Math.ceil(response.total_count / PAGE_SIZE),
    facets: response.facets,
    alternatives: response.total_count === 0 && hasSearchIntent
      ? buildAlternatives(query)
      : [],
  };
}

