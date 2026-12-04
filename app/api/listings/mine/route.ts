import { ApiError, ok, withApi } from "../../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../../lib/supabase/auth";
import { hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApi(async () => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "My listings is unavailable until Supabase is configured.");
  const { supabase, user } = await requireVerifiedPhoneUser();
  const { data, error } = await supabase
    .from("listings")
    .select("id,title,brand,model,category,subcategory,condition,price_pkr,city,area,images,status,created_at")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new ApiError(502, "LISTINGS_UNAVAILABLE", "Could not load your listings.");
  return ok({ listings: data ?? [] });
});
