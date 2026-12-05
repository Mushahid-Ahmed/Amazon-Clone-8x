import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../../lib/supabase/auth";
import { createSupabaseAdminClient } from "../../../../lib/supabase/admin";
import { hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const signSchema = z.object({
  content_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().int().positive().max(5 * 1024 * 1024),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "upload-sign", 30, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Image uploads are unavailable.");
  const input = await parseBody(signSchema, request);
  const { user } = await requireVerifiedPhoneUser();
  await rateLimitUser(user.id, "upload-sign", 20, 24 * 60 * 60_000);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new ApiError(503, "UPLOAD_PROCESSING_UNAVAILABLE", "Secure image processing is not configured.");
  }
  const path = `${user.id}/${crypto.randomUUID()}`;
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage.from("listing-uploads").createSignedUploadUrl(path, { upsert: false });
  if (error || !data) throw new ApiError(503, "UPLOAD_SIGN_FAILED", "Could not prepare this image upload.");
  return ok({
    path: data.path,
    token: data.token,
    upload_url: new URL(data.signedUrl, process.env.NEXT_PUBLIC_SUPABASE_URL).toString(),
    content_type: input.content_type,
  });
});
