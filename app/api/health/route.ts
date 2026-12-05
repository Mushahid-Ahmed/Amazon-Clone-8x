import { checkRateLimitStore } from "../../../lib/server/http";
import { createSupabasePublicServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DependencyStatus = "up" | "unavailable" | "unknown";

export async function GET() {
  let database: DependencyStatus = "unknown";
  let storage: DependencyStatus = "unknown";
  const rateLimit = await checkRateLimitStore();

  if (hasSupabaseConfig()) {
    const supabase = createSupabasePublicServerClient();
    const [databaseResult, storageResult] = await Promise.all([
      supabase.from("listings").select("id").limit(1),
      supabase.storage.from("listing-images").list("", { limit: 1 }),
    ]);
    database = databaseResult.error ? "unavailable" : "up";
    storage = storageResult.error ? "unavailable" : "up";
    if (databaseResult.error) console.error("[health] marketplace database query failed:", databaseResult.error.message);
    if (storageResult.error) console.error("[health] listing storage check failed:", storageResult.error.message);
  }

  const healthy = database === "up" && storage === "up" && rateLimit !== "disabled";
  const status = healthy ? "ok" : "degraded";
  return Response.json(
    { status, database, rateLimit, storage },
    { status: healthy ? 200 : 503 },
  );
}
