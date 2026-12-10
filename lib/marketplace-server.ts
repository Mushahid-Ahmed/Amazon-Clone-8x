import { cache } from "react";
import { createSupabasePublicServerClient, createSupabaseServerClient, hasSupabaseConfig } from "./supabase/server";
import { getListingImageUrl, type ListingSummary } from "./marketplace";

const publicListingFields =
  "id,title,brand,model,category,subcategory,variant,condition,price_pkr,city,area,pta_status,images,status,created_at";

const detailListingFields = `${publicListingFields},seller_id`;

export type ActiveListing = ListingSummary & { seller_id: string };

export async function getActiveListings(limit = 48): Promise<ListingSummary[]> {
  if (!hasSupabaseConfig()) return [];
  const supabase = createSupabasePublicServerClient();
  const request = supabase
    .from("listings")
    .select(publicListingFields)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(limit);

  const { data, error } = await request;
  if (error) throw new Error(`Could not load active listings: ${error.message}`);
  return (data ?? []) as ListingSummary[];
}

// generateMetadata and the page share one render pass; cache() turns their two
// lookups into a single query.
export const getActiveListing = cache(async (id: string): Promise<ActiveListing | null> => {
  if (!hasSupabaseConfig()) return null;
  const supabase = createSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(detailListingFields)
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw new Error(`Could not load listing: ${error.message}`);
  return data as ActiveListing | null;
});

export async function getOtherActiveListings(sellerId: string, listingId: string, limit = 4): Promise<ListingSummary[]> {
  if (!hasSupabaseConfig()) return [];
  const supabase = createSupabasePublicServerClient();
  const { data, error } = await supabase
    .from("listings")
    .select(publicListingFields)
    .eq("seller_id", sellerId)
    .eq("status", "active")
    .neq("id", listingId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load the seller's other listings: ${error.message}`);
  return (data ?? []) as ListingSummary[];
}

export type ListingContactState =
  | { kind: "signed-out" }
  | { kind: "seller" }
  | { kind: "new-buyer" }
  | { kind: "returning-buyer"; conversationId: string };

export async function getListingContactState(listingId: string, sellerId: string): Promise<ListingContactState> {
  if (!hasSupabaseConfig()) return { kind: "signed-out" };
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { kind: "signed-out" };
  if (sellerId === user.id) return { kind: "seller" };

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id")
    .eq("listing_id", listingId)
    .eq("buyer_id", user.id)
    .maybeSingle();
  if (conversationError) throw new Error(`Could not load the listing conversation: ${conversationError.message}`);
  return conversation
    ? { kind: "returning-buyer", conversationId: conversation.id }
    : { kind: "new-buyer" };
}

export { getListingImageUrl };
