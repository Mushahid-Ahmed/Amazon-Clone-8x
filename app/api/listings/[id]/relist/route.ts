import { ApiError, ok, rateLimitIp, rateLimitUser, withApi } from "../../../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../../../lib/supabase/auth";
import { hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withApi(async (request, context) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Relisting is unavailable until Supabase is configured.");
  const { supabase, user } = await requireVerifiedPhoneUser();
  await rateLimitIp(request, "listing-relist", 20, 60 * 60_000);
  await rateLimitUser(user.id, "listing-relist", 5, 24 * 60 * 60_000);
  const { id } = await context.params;
  const { data: source, error: readError } = await supabase
    .from("listings")
    .select("brand,model,category,subcategory,variant,condition,price_pkr,city,area,pta_status,imei_last_four,seller_notes,images,status")
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (readError) throw new ApiError(502, "LISTING_UNAVAILABLE", "Could not load your listing.");
  if (!source) throw new ApiError(404, "NOT_FOUND", "Listing not found.");
  if (source.status !== "expired") throw new ApiError(409, "LISTING_NOT_EXPIRED", "Only expired listings can be relisted.");
  const { data, error } = await supabase
    .from("listings")
    .insert({
      seller_id: user.id,
      title: `${source.brand} ${source.model}${source.variant ? ` ${source.variant}` : ""}`,
      brand: source.brand,
      model: source.model,
      category: source.category,
      subcategory: source.subcategory,
      variant: source.variant,
      condition: source.condition,
      price_pkr: source.price_pkr,
      city: source.city,
      area: source.area,
      pta_status: source.pta_status,
      imei_last_four: source.imei_last_four,
      seller_notes: source.seller_notes,
      images: source.images,
      status: "pending_review",
    })
    .select("id,title,brand,model,category,subcategory,condition,price_pkr,city,area,images,status,created_at")
    .single();
  if (error) throw new ApiError(400, "LISTING_RELIST_FAILED", "The listing could not be relisted. Check the listing details and try again.");
  return ok({ listing: data }, { status: 201 });
});
