import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../../lib/supabase/auth";
import { createSupabaseAdminClient } from "../../../../lib/supabase/admin";
import { hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cleanupSchema = z.object({
  paths: z.array(z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}(?:\.webp)?$/i)).max(20),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "upload-cleanup", 30, 60 * 60_000);
  if (!hasSupabaseConfig() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new ApiError(503, "UPLOAD_PROCESSING_UNAVAILABLE", "Image cleanup is unavailable.");
  }
  const input = await parseBody(cleanupSchema, request);
  const { user } = await requireVerifiedPhoneUser();
  await rateLimitUser(user.id, "upload-cleanup", 20, 60 * 60_000);
  if (input.paths.some((path) => !path.startsWith(`${user.id}/`))) {
    throw new ApiError(404, "UPLOAD_NOT_FOUND", "Image upload not found.");
  }
  const admin = createSupabaseAdminClient();
  const finalized = input.paths.filter((path) => path.endsWith(".webp"));
  const temporary = input.paths.filter((path) => !path.endsWith(".webp"));
  if (finalized.length) {
    const { data: unattached, error: checkError } = await admin.from("listing_image_fingerprints")
      .select("storage_path,perceptual_hash")
      .eq("owner_id", user.id)
      .is("listing_id", null)
      .in("storage_path", finalized);
    if (checkError) throw new ApiError(503, "IMAGE_CLEANUP_FAILED", "Could not verify uploaded images.");
    if ((unattached ?? []).length !== finalized.length) {
      throw new ApiError(409, "IMAGE_ALREADY_LISTED", "An image already attached to a listing cannot be removed here.");
    }
    const { data: removedFingerprints, error: fingerprintError } = await admin.from("listing_image_fingerprints")
      .delete().eq("owner_id", user.id).is("listing_id", null).in("storage_path", finalized).select("storage_path");
    if (fingerprintError) throw new ApiError(503, "IMAGE_CLEANUP_FAILED", "Could not clean up uploaded images.");
    if ((removedFingerprints ?? []).length !== finalized.length) {
      throw new ApiError(409, "IMAGE_ALREADY_LISTED", "An image already attached to a listing cannot be removed here.");
    }
    const { error } = await admin.storage.from("listing-images").remove(finalized);
    if (error) {
      const { error: restoreError } = await admin.from("listing_image_fingerprints").insert(
        (unattached ?? []).map(({ storage_path, perceptual_hash }) => ({
          owner_id: user.id,
          storage_path,
          perceptual_hash,
        })),
      );
      if (restoreError) console.error("[uploads] image cleanup recovery failed:", restoreError.message);
      throw new ApiError(503, "IMAGE_CLEANUP_FAILED", "Could not clean up uploaded images.");
    }
  }
  if (temporary.length) {
    const { error } = await admin.storage.from("listing-uploads").remove(temporary);
    if (error) throw new ApiError(503, "IMAGE_CLEANUP_FAILED", "Could not clean up uploaded images.");
  }
  return ok({ removed: input.paths.length });
});
