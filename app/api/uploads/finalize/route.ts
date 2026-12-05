import sharp from "sharp";
import type { Metadata, Sharp } from "sharp";
import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../../lib/server/http";
import { requireVerifiedPhoneUser } from "../../../../lib/supabase/auth";
import { createSupabaseAdminClient } from "../../../../lib/supabase/admin";
import { hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const finalizeSchema = z.object({
  path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}$/i),
}).strict();

async function differenceHash(buffer: Buffer): Promise<string> {
  const { data, info } = await sharp(buffer)
    .greyscale()
    .resize(9, 8, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let high = 0;
  let low = 0;
  let bitIndex = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const index = row * info.width + column;
      const bit = data[index] > data[index + 1] ? 1 : 0;
      if (bitIndex < 32) high = high * 2 + bit;
      else low = low * 2 + bit;
      bitIndex += 1;
    }
  }
  return high.toString(16).padStart(8, "0") + low.toString(16).padStart(8, "0");
}

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "upload-finalize", 30, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Image processing is unavailable.");
  const input = await parseBody(finalizeSchema, request);
  const { user } = await requireVerifiedPhoneUser();
  await rateLimitUser(user.id, "upload-finalize", 20, 24 * 60 * 60_000);
  if (!input.path.startsWith(`${user.id}/`)) throw new ApiError(404, "UPLOAD_NOT_FOUND", "Image upload not found.");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new ApiError(503, "UPLOAD_PROCESSING_UNAVAILABLE", "Secure image processing is not configured.");
  }

  const admin = createSupabaseAdminClient();
  const storage = admin.storage;
  const { data: source, error: downloadError } = await storage.from("listing-uploads").download(input.path);
  if (downloadError || !source) throw new ApiError(404, "UPLOAD_NOT_FOUND", "Image upload not found.");
  if (source.size > 5 * 1024 * 1024) throw new ApiError(413, "IMAGE_TOO_LARGE", "Image exceeds the 5 MB limit.");
  const sourceBuffer = Buffer.from(await source.arrayBuffer());

  let pipeline: Sharp;
  let metadata: Metadata;
  try {
    pipeline = sharp(sourceBuffer, { limitInputPixels: 40_000_000 });
    metadata = await pipeline.metadata();
  } catch {
    await storage.from("listing-uploads").remove([input.path]);
    throw new ApiError(400, "INVALID_IMAGE", "File is not a supported image.");
  }
  if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")
    || !metadata.width || !metadata.height
    || metadata.width > 12_000 || metadata.height > 12_000
    || metadata.width * metadata.height > 40_000_000) {
    await storage.from("listing-uploads").remove([input.path]);
    throw new ApiError(400, "INVALID_IMAGE", "Use a JPEG, PNG or WebP image within the dimension limits.");
  }

  let output: Buffer;
  try {
    output = await sharp(sourceBuffer, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();
  } catch {
    await storage.from("listing-uploads").remove([input.path]);
    throw new ApiError(400, "IMAGE_PROCESSING_FAILED", "Could not safely process this image.");
  }

  const outputPath = `${user.id}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await storage.from("listing-images").upload(outputPath, output, {
    contentType: "image/webp",
    upsert: false,
  });
  if (uploadError) {
    await storage.from("listing-uploads").remove([input.path]);
    throw new ApiError(503, "IMAGE_STORE_FAILED", "Could not save the processed image.");
  }

  const { error: fingerprintError } = await admin.from("listing_image_fingerprints").insert({
    owner_id: user.id,
    storage_path: outputPath,
    perceptual_hash: await differenceHash(output),
  });
  if (fingerprintError) {
    await storage.from("listing-images").remove([outputPath]);
    await storage.from("listing-uploads").remove([input.path]);
    throw new ApiError(503, "IMAGE_INDEX_FAILED", "Could not complete secure image processing.");
  }
  const { error: cleanupError } = await storage.from("listing-uploads").remove([input.path]);
  if (cleanupError) console.error("[uploads] processed input cleanup failed:", cleanupError.name);
  return ok({ path: outputPath });
});
