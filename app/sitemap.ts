import type { MetadataRoute } from "next";
import { getActiveListings } from "../lib/marketplace-server";
import { hasSupabaseConfig } from "../lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base) return [];
  const origin = new URL(base).origin;
  const pages: MetadataRoute.Sitemap = [
    { url: `${origin}/`, changeFrequency: "daily", priority: 1 },
    { url: `${origin}/search`, changeFrequency: "daily", priority: 0.8 },
  ];
  if (!hasSupabaseConfig()) return pages;
  const listings = await getActiveListings(1000);
  return [
    ...pages,
    ...listings.map((listing) => ({
      url: `${origin}/listing/${listing.id}`,
      lastModified: new Date(listing.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
