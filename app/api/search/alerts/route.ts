import { createHash } from "node:crypto";
import { z } from "zod";
import { LISTING_CATEGORIES, LISTING_SUBCATEGORIES, PAKISTAN_CITIES, PTA_STATUSES } from "../../../../lib/marketplace";
import { ApiError, ok, parseBody, withApi } from "../../../../lib/server/http";
import { normalizeSearchText } from "../../../../lib/search-parser";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const filtersSchema = z.object({
  brand: z.string().max(80).refine((value) => !value.includes("\0")).optional(),
  model: z.string().max(120).refine((value) => !value.includes("\0")).optional(),
  category: z.enum(LISTING_CATEGORIES).optional(),
  subcategory: z.enum(LISTING_SUBCATEGORIES).optional(),
  variantTerms: z.array(z.string().max(40)).max(8).optional(),
  ptaStatus: z.enum(PTA_STATUSES).optional(),
  city: z.enum(PAKISTAN_CITIES).optional(),
  area: z.string().max(100).refine((value) => !value.includes("\0")).optional(),
  minPrice: z.number().int().positive().max(1_000_000_000).optional(),
  maxPrice: z.number().int().positive().max(1_000_000_000).optional(),
}).strict();

const alertSchema = z.object({
  query: z.string().trim().max(200).refine((value) => !value.includes("\0")),
  filters: filtersSchema.default({}),
}).strict();

function containsContactDetails(value: string): boolean {
  return /@/.test(value)
    || /(?:\+?92|0092)[\s().-]*3\d{2}[\s().-]*\d{7}/i.test(value)
    || /(?:^|\D)03\d{2}[\s().-]*\d{7}(?:\D|$)/.test(value)
    || /(?:^|\D)\d{3,4}[\s().-]\d{3,4}[\s().-]\d{3,4}(?:\D|$)/.test(value);
}

export const GET = withApi(async () => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Saved searches are unavailable until Supabase is configured.");
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to view saved searches.");
  const { data, error } = await supabase
    .from("saved_searches")
    .select("id,normalized_query,filters,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new ApiError(502, "SEARCH_ALERTS_UNAVAILABLE", "Could not load saved searches.");
  return ok({ searches: data ?? [] });
});

export const POST = withApi(async (request) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Search alerts are unavailable until Supabase is configured.");
  const input = await parseBody(alertSchema, request);
  const searchableText = [input.query, ...Object.values(input.filters).flatMap((value) => (
    typeof value === "string" ? [value] : Array.isArray(value) ? value : []
  ))].join(" ");
  if (containsContactDetails(searchableText)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Search alerts cannot contain email addresses or phone numbers.");
  }
  const normalizedQuery = normalizeSearchText(input.query);
  const filterEntries = Object.entries(input.filters)
    .filter(([, value]) => value !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));
  const canonicalFilters = JSON.stringify(Object.fromEntries(filterEntries));
  const filterHash = createHash("sha256").update(canonicalFilters).digest("hex");
  const queryKey = (normalizedQuery || normalizeSearchText(canonicalFilters)).slice(0, 200);
  if (!queryKey) throw new ApiError(400, "VALIDATION_ERROR", "Enter a search or choose a filter before saving an alert.");

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to save a search alert.");

  const { data, error } = await supabase
    .from("saved_searches")
    .upsert({
      user_id: user.id,
      normalized_query: queryKey,
      filter_hash: filterHash,
      filters: input.filters,
      enabled: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,normalized_query,filter_hash" })
    .select("id")
    .single();
  if (error) throw new ApiError(400, "SEARCH_ALERT_FAILED", "Could not save this search alert.");
  return ok({ saved: true, id: data.id }, { status: 201 });
});
