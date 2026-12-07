import { createHash, timingSafeEqual } from "node:crypto";
import { createSupabaseAdminClient } from "../../../../lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const configuredSecret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization");
  if (!configuredSecret || !supplied?.startsWith("Bearer ")) return false;
  const expectedDigest = createHash("sha256").update(configuredSecret).digest();
  const suppliedDigest = createHash("sha256").update(supplied.slice("Bearer ".length)).digest();
  return timingSafeEqual(expectedDigest, suppliedDigest);
}

export async function GET(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.rpc("expire_active_listings");
  if (error) return Response.json({ error: "Could not expire listings." }, { status: 503 });

  console.info("[cron/expire-listings] completed", { expired: data });
  return Response.json({ status: "ok", expired: data });
}
