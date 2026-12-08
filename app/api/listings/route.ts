import { z } from "zod";
import { isSubcategoryForCategory, LISTING_CATEGORIES, CONDITIONS, PTA_STATUSES, PAKISTAN_CITIES } from "../../../lib/marketplace";
import { ApiError, ok, parseBody, rateLimitIp, withApi } from "../../../lib/server/http";
import { requireVerifiedUser } from "../../../lib/supabase/auth";
import { hasSupabaseConfig } from "../../../lib/supabase/server";
import { searchMarketplace } from "../../../lib/structured-search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
  category: z.enum(LISTING_CATEGORIES),
  subcategory: z.string().trim().min(1).max(40),
  variant: z.string().trim().max(120).optional().default(""),
  condition: z.enum(CONDITIONS),
  price_pkr: z.coerce.number().int().min(1).max(1_000_000_000),
  city: z.enum(PAKISTAN_CITIES),
  area: z.string().trim().min(1).max(100),
  pta_status: z.enum(PTA_STATUSES),
  imei_last_four: z.string().regex(/^\d{4}$/).optional().or(z.literal("")),
  seller_notes: z.string().trim().max(4000).optional().default(""),
  images: z.array(z.string().max(200).regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i)).min(1).max(10),
});

export const GET = withApi(async (request) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Marketplace listings are unavailable until Supabase is configured.");
  await rateLimitIp(request, "listings-read", 60, 60_000);
  const searchParams = new URL(request.url).searchParams;
  for (const key of searchParams.keys()) {
    if (key !== "q") throw new ApiError(400, "VALIDATION_ERROR", "Unknown query parameter.");
  }
  const query = searchParams.get("q")?.trim() ?? "";
  if (query.length > 200 || query.includes("\0")) {
    throw new ApiError(400, "VALIDATION_ERROR", "Search text must be at most 200 characters and contain no null bytes.");
  }
  return ok(await searchMarketplace(query));
});

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "listing-create", 10, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Publishing is unavailable until Supabase is configured.");
  const listing = await parseBody(createSchema, request);
  if (!isSubcategoryForCategory(listing.category, listing.subcategory)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Select a device type that matches the category.");
  }
  if (listing.category === "Phones" && listing.pta_status === "Not applicable") {
    throw new ApiError(400, "VALIDATION_ERROR", "Select the phone's PTA status.");
  }
  if (listing.category !== "Phones" && listing.imei_last_four) {
    throw new ApiError(400, "VALIDATION_ERROR", "IMEI details are only accepted for phones.");
  }

  const { supabase, user } = await requireVerifiedUser();
  const { data: sellerProfile, error: sellerProfileError } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (sellerProfileError) {
    throw new ApiError(502, "SELLER_PROFILE_UNAVAILABLE", "Could not check your seller profile.");
  }
  const sellerName = sellerProfile?.display_name?.trim() ?? "";
  if (sellerName.length < 2 || sellerName.length > 80) {
    throw new ApiError(400, "SELLER_NAME_REQUIRED", "Choose a seller name between 2 and 80 characters before publishing.");
  }
  const dayAgo = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  const { count: recentListings, error: quotaError } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", user.id)
    .gte("created_at", dayAgo);
  if (quotaError) throw new ApiError(502, "LISTING_QUOTA_UNAVAILABLE", "Could not check your publishing limit.");
  if ((recentListings ?? 0) >= 5) {
    throw new ApiError(429, "LISTING_LIMIT_REACHED", "You have published 5 listings in the last 24 hours. Try again later.");
  }
  if (listing.images.some((path) => !path.startsWith(`${user.id}/`))) {
    throw new ApiError(400, "INVALID_IMAGE", "Listing photos must be uploaded to your own account folder.");
  }

  const title = `${listing.brand} ${listing.model}${listing.variant ? ` ${listing.variant}` : ""}`;
  const { data, error } = await supabase
    .from("listings")
    .insert({
      seller_id: user.id,
      title,
      brand: listing.brand,
      model: listing.model,
      category: listing.category,
      subcategory: listing.subcategory,
      variant: listing.variant || null,
      condition: listing.condition,
      price_pkr: listing.price_pkr,
      city: listing.city,
      area: listing.area,
      pta_status: listing.category === "Phones" ? listing.pta_status : "Not applicable",
      imei_last_four: listing.category === "Phones" ? listing.imei_last_four || null : null,
      seller_notes: listing.seller_notes,
      images: listing.images,
      status: "pending_review",
    })
    .select("id,status,title")
    .single();

  if (error) {
    console.error("[listings] create failed:", error.code, error.message);
    const { error: cleanupError } = await supabase.storage.from("listing-images").remove(listing.images);
    if (cleanupError) console.error("[listings] image cleanup failed:", cleanupError.message);
    throw new ApiError(400, "LISTING_CREATE_FAILED", "The listing could not be saved. Check the listing details and try again.");
  }
  return ok({ listing: data }, { status: 201 });
});
