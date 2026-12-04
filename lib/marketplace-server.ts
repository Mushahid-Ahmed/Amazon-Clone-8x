import { createSupabasePublicServerClient, hasSupabaseConfig } from "./supabase/server";
import { getListingImageUrl, type Listing } from "./marketplace";

const publicListingFields =
  "id,title,brand,model,category,variant,condition,price_pkr,city,area,pta_status,images,status,created_at";

export async function getActiveListings(query = ""): Promise<Listing[]> {
  if (!hasSupabaseConfig()) return [];
  const supabase = createSupabasePublicServerClient();
  let request = supabase
    .from("listings")
    .select(publicListingFields)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(48);

  const normalizedQuery = query.trim();
  if (normalizedQuery) {
    const safeQuery = normalizedQuery.replace(/[,%()]/g, " ").trim();
    if (safeQuery) request = request.ilike("title", `%${safeQuery}%`);
  }

  const { data, error } = await request;
  if (error) throw new Error(`Could not load active listings: ${error.message}`);
  return (data ?? []) as Listing[];
}

export async function getActiveListing(id: string): Promise<Listing | null> {
  if (!hasSupabaseConfig()) return null;
  const supabase = createSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(publicListingFields)
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw new Error(`Could not load listing: ${error.message}`);
  return data as Listing | null;
}

export { getListingImageUrl };
