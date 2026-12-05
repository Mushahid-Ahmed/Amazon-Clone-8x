import { createHash, timingSafeEqual } from "node:crypto";
import { createSupabaseAdminClient } from "../../../../lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;
const DELETE_BATCH_SIZE = 100;

function authorized(request: Request): boolean {
  const configuredSecret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization");
  if (!configuredSecret || !supplied?.startsWith("Bearer ")) return false;
  const expectedDigest = createHash("sha256").update(configuredSecret).digest();
  const suppliedDigest = createHash("sha256").update(supplied.slice("Bearer ".length)).digest();
  return timingSafeEqual(expectedDigest, suppliedDigest);
}

async function listExpiredObjects(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  bucket: string,
  cutoff: number,
  prefix = "",
): Promise<string[]> {
  const expired: string[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "created_at", order: "asc" },
    });
    if (error) throw new Error(`Could not list ${bucket} objects.`);

    for (const entry of data ?? []) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (!entry.id) {
        expired.push(...await listExpiredObjects(admin, bucket, cutoff, path));
      } else if (entry.created_at && Date.parse(entry.created_at) < cutoff) {
        expired.push(path);
      }
    }
    if ((data ?? []).length < PAGE_SIZE) break;
  }
  return expired;
}

async function removeObjects(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  bucket: string,
  paths: string[],
): Promise<number> {
  let removed = 0;
  for (let index = 0; index < paths.length; index += DELETE_BATCH_SIZE) {
    const batch = paths.slice(index, index + DELETE_BATCH_SIZE);
    const { data, error } = await admin.storage.from(bucket).remove(batch);
    if (error) throw new Error(`Could not remove expired ${bucket} objects.`);
    removed += data?.length ?? batch.length;
  }
  return removed;
}

export async function GET(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });

  const admin = createSupabaseAdminClient();
  const now = Date.now();
  const quarantinePaths = await listExpiredObjects(admin, "listing-uploads", now - 60 * 60 * 1000);
  const { data: expiredFingerprints, error: fingerprintQueryError } = await admin
    .from("listing_image_fingerprints")
    .select("id,owner_id,storage_path,perceptual_hash,created_at")
    .is("listing_id", null)
    .lt("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString());
  if (fingerprintQueryError) return Response.json({ error: "Could not load expired image records." }, { status: 503 });

  const removedQuarantine = await removeObjects(admin, "listing-uploads", quarantinePaths);
  const fingerprints = expiredFingerprints ?? [];
  const { data: claimedFingerprints, error: deleteFingerprintsError } = fingerprints.length
    ? await admin.from("listing_image_fingerprints")
      .delete()
      .in("id", fingerprints.map(({ id }) => id))
      .is("listing_id", null)
      .select("id,owner_id,storage_path,perceptual_hash,created_at")
    : { data: [], error: null };
  if (deleteFingerprintsError) return Response.json({ error: "Could not claim expired image records." }, { status: 503 });

  const claimed = claimedFingerprints ?? [];
  const processedPaths = claimed.map(({ storage_path }) => storage_path);
  try {
    const removedProcessed = await removeObjects(admin, "listing-images", processedPaths);
    console.info("[cron/reap-uploads] completed", {
      quarantineDeleted: removedQuarantine,
      processedDeleted: removedProcessed,
      fingerprintRowsDeleted: claimed.length,
    });
    return Response.json({
      status: "ok",
      quarantineDeleted: removedQuarantine,
      processedDeleted: removedProcessed,
      fingerprintRowsDeleted: claimed.length,
    });
  } catch {
    if (claimed.length) {
      const { error: restoreError } = await admin.from("listing_image_fingerprints").insert(claimed);
      if (restoreError) console.error("[cron/reap-uploads] expired image record recovery failed.");
    }
    return Response.json({ error: "Could not remove expired processed images." }, { status: 503 });
  }
}
