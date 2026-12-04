import { createSupabasePublicServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasSupabaseConfig()) {
    return Response.json({ status: "not_configured", database: "unknown" }, { status: 503 });
  }
  const supabase = createSupabasePublicServerClient();
  const { error } = await supabase.from("listings").select("id").limit(1);
  if (error) {
    console.error("[health] marketplace database query failed:", error.message);
    return Response.json({ status: "degraded", database: "unavailable" }, { status: 503 });
  }
  return Response.json({ status: "ok", database: "up" });
}
