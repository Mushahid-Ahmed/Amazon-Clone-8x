import { randomUUID } from "node:crypto";
import { ApiError, ok, rateLimitIp, rateLimitUser, withApi } from "../../../../../lib/server/http";
import { createSupabaseAdminClient } from "../../../../../lib/supabase/admin";
import { requireVerifiedPhoneUser } from "../../../../../lib/supabase/auth";
import { hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PhotoCopy {
  newPath: string;
  perceptualHash: string;
}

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
  const oldImages: string[] = source.images ?? [];

  const admin = createSupabaseAdminClient();
  const { data: fingerprints, error: fingerprintError } = await admin
    .from("listing_image_fingerprints")
    .select("storage_path,perceptual_hash")
    .eq("owner_id", user.id)
    .in("storage_path", oldImages);
  if (fingerprintError || (fingerprints ?? []).length !== oldImages.length) {
    throw new ApiError(409, "LISTING_PHOTOS_UNAVAILABLE", "The listing photos are no longer available. Upload new photos instead.");
  }
  const hashByPath = new Map((fingerprints ?? []).map((row) => [row.storage_path as string, row.perceptual_hash as string]));

  const copies: PhotoCopy[] = [];
  const cleanup = async () => {
    if (!copies.length) return;
    const paths = copies.map(({ newPath }) => newPath);
    const { error: storageError } = await admin.storage.from("listing-images").remove(paths);
    if (storageError) console.error("[listings] relist photo cleanup failed:", storageError.message);
    const { error: fingerprintCleanupError } = await admin.from("listing_image_fingerprints").delete().in("storage_path", paths);
    if (fingerprintCleanupError) console.error("[listings] relist fingerprint cleanup failed:", fingerprintCleanupError.message);
  };

  let listing;
  try {
    for (const oldPath of oldImages) {
      const perceptualHash = hashByPath.get(oldPath);
      if (!perceptualHash) throw new ApiError(409, "LISTING_PHOTOS_UNAVAILABLE", "The listing photos are no longer available. Upload new photos instead.");
      const { data: photo, error: downloadError } = await admin.storage.from("listing-images").download(oldPath);
      if (downloadError || !photo) throw new ApiError(409, "LISTING_PHOTOS_UNAVAILABLE", "The listing photos are no longer available. Upload new photos instead.");
      const newPath = `${user.id}/${randomUUID()}.webp`;
      const { error: uploadError } = await admin.storage.from("listing-images").upload(newPath, photo, { contentType: "image/webp", upsert: false });
      if (uploadError) throw new ApiError(502, "LISTING_RELIST_FAILED", "The listing photos could not be copied. Try again.");
      copies.push({ newPath, perceptualHash });
    }
    const { error: fingerprintInsertError } = await admin.from("listing_image_fingerprints").insert(
      copies.map(({ newPath, perceptualHash }) => ({
        owner_id: user.id,
        storage_path: newPath,
        perceptual_hash: perceptualHash,
        listing_id: null,
      })),
    );
    if (fingerprintInsertError) throw new ApiError(502, "LISTING_RELIST_FAILED", "The listing photos could not be prepared. Try again.");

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
        images: copies.map(({ newPath }) => newPath),
        status: "pending_review",
      })
      .select("id,title,brand,model,category,subcategory,condition,price_pkr,city,area,images,status,created_at")
      .single();
    if (error || !data) throw new ApiError(400, "LISTING_RELIST_FAILED", "The listing could not be relisted. Check the listing details and try again.");
    listing = data;
  } catch (error) {
    await cleanup();
    throw error;
  }
  return ok({ listing }, { status: 201 });
});
