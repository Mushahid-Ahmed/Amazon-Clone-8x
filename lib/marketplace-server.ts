import { createSupabasePublicServerClient, hasSupabaseConfig } from "./supabase/server";
import { getListingImageUrl, type ListingSummary } from "./marketplace";

const publicListingFields =
  "id,title,brand,model,category,subcategory,variant,condition,price_pkr,city,area,pta_status,images,status,created_at";

export async function getActiveListings(): Promise<ListingSummary[]> {
  if (!hasSupabaseConfig()) return [];
  const supabase = createSupabasePublicServerClient();
  const request = supabase
    .from("listings")
    .select(publicListingFields)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(48);

  const { data, error } = await request;
  if (error) throw new Error(`Could not load active listings: ${error.message}`);
  return (data ?? []) as ListingSummary[];
}

export async function getActiveListing(id: string): Promise<ListingSummary | null> {
  if (!hasSupabaseConfig()) return null;
  const supabase = createSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(publicListingFields)
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw new Error(`Could not load listing: ${error.message}`);
  return data as ListingSummary | null;
}

export async function getOtherActiveListings(listingId: string, limit = 4): Promise<ListingSummary[]> {
  if (!hasSupabaseConfig()) return [];
  const supabase = createSupabasePublicServerClient();
  const { data: current, error: currentError } = await supabase
    .from("listings")
    .select("seller_id")
    .eq("id", listingId)
    .eq("status", "active")
    .maybeSingle();
  if (currentError) throw new Error(`Could not load listing seller: ${currentError.message}`);
  if (!current) return [];

  const { data, error } = await supabase
    .from("listings")
    .select(publicListingFields)
    .eq("seller_id", current.seller_id)
    .eq("status", "active")
    .neq("id", listingId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load the seller's other listings: ${error.message}`);
  return (data ?? []) as ListingSummary[];
}

export { getListingImageUrl };
