import { z } from "zod";
import { LISTING_CATEGORIES, CONDITIONS, PTA_STATUSES, PAKISTAN_CITIES } from "../../../lib/marketplace";
import { ApiError, ok, parseBody, withApi } from "../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../lib/supabase/auth";
import { createSupabasePublicServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
  category: z.enum(LISTING_CATEGORIES),
  variant: z.string().trim().max(120).optional().default(""),
  condition: z.enum(CONDITIONS),
  price_pkr: z.coerce.number().int().min(1).max(1_000_000_000),
  city: z.enum(PAKISTAN_CITIES),
  area: z.string().trim().min(1).max(100),
  pta_status: z.enum(PTA_STATUSES),
  imei_last_four: z.string().regex(/^\d{4}$/).optional().or(z.literal("")),
  seller_notes: z.string().trim().max(4000).optional().default(""),
  images: z.array(z.string().max(200).regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/i)).min(1).max(8),
});

const listingFields =
  "id,title,brand,model,category,variant,condition,price_pkr,city,area,pta_status,images,status,created_at";

export const GET = withApi(async (request) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Marketplace listings are unavailable until Supabase is configured.");
  const query = new URL(request.url).searchParams.get("q")?.trim();
  const supabase = createSupabasePublicServerClient();
  let select = supabase.from("listings").select(listingFields).eq("status", "active").order("created_at", { ascending: false }).limit(48);
  if (query) {
    const safeQuery = query.replace(/[,%()]/g, " ").trim();
    if (safeQuery) select = select.ilike("title", `%${safeQuery}%`);
  }
  const { data, error } = await select;
  if (error) throw new ApiError(502, "LISTINGS_UNAVAILABLE", "Could not load active listings.");
  return ok({ listings: data ?? [] });
});

export const POST = withApi(async (request) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Publishing is unavailable until Supabase is configured.");
  const listing = await parseBody(createSchema, request);
  if (listing.category === "Phones" && listing.pta_status === "Not applicable") {
    throw new ApiError(400, "VALIDATION_ERROR", "Select the phone's PTA status.");
  }
  if (listing.category !== "Phones" && listing.imei_last_four) {
    throw new ApiError(400, "VALIDATION_ERROR", "IMEI details are only accepted for phones.");
  }

  const { supabase, user } = await requireVerifiedPhoneUser();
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
    const { error: cleanupError } = await supabase.storage.from("listing-images").remove(listing.images);
    if (cleanupError) console.error("[listings] image cleanup failed:", cleanupError.message);
    throw new ApiError(400, "LISTING_CREATE_FAILED", "The listing could not be saved. Check the listing details and try again.");
  }
  return ok({ listing: data }, { status: 201 });
});
