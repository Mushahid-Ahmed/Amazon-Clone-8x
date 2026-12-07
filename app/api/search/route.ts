import { z } from "zod";
import { LISTING_CATEGORIES, LISTING_SUBCATEGORIES, PAKISTAN_CITIES, PTA_STATUSES } from "../../../lib/marketplace";
import { ApiError, ok, parseQuery, rateLimitIp, rateLimitUser, withApi } from "../../../lib/server/http";
import { isMissingSessionError } from "../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";
import { searchMarketplace } from "../../../lib/structured-search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const optionalPrice = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.coerce.number().int().positive().max(1_000_000_000).optional(),
);

const searchSchema = z.object({
  q: z.string().max(200).refine((value) => !value.includes("\0"), "Search text contains an invalid character.").optional().default(""),
  brand: z.string().max(80).optional(),
  category: z.enum(LISTING_CATEGORIES).optional(),
  subcategory: z.enum(LISTING_SUBCATEGORIES).optional(),
  city: z.enum(PAKISTAN_CITIES).optional(),
  pta_status: z.enum(PTA_STATUSES).optional(),
  area: z.string().max(100).refine((value) => !value.includes("\0"), "Area contains an invalid character.").optional(),
  min_price: optionalPrice,
  max_price: optionalPrice,
  page: z.coerce.number().int().min(1).max(1_000).optional().default(1),
}).strict();

export const GET = withApi(async (request) => {
  await rateLimitIp(request, "search", 60, 60_000);
  if (!hasSupabaseConfig()) {
    throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Marketplace search is unavailable until Supabase is configured.");
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && !isMissingSessionError(authError)) throw new ApiError(502, "AUTH_CHECK_FAILED", "Could not verify the current session.");
  if (user) await rateLimitUser(user.id, "search", 120, 60_000);
  const input = parseQuery(searchSchema, request.url);
  const result = await searchMarketplace(input.q, {
    brand: input.brand,
    category: input.category,
    subcategory: input.subcategory,
    city: input.city,
    ptaStatus: input.pta_status,
    area: input.area,
    minPrice: input.min_price,
    maxPrice: input.max_price,
  }, input.page);
  return ok(result);
});
