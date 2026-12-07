import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import AdminDashboard from "../../components/admin/AdminDashboard";
import { isMissingSessionError } from "../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const searchSummarySchema = z.object({
  searches_24h: z.number().int().nonnegative(),
  zero_results_24h: z.number().int().nonnegative(),
  top_zero_result_queries: z.array(z.object({
    query: z.string(),
    count: z.number().int().nonnegative(),
  })),
});

export default async function AdminPage() {
  if (!hasSupabaseConfig()) {
    return <section className="mx-auto max-w-4xl px-6 py-16"><h1 className="text-2xl font-bold">Admin tools unavailable</h1><p className="mt-2 text-sm text-text-secondary">Configure Supabase to use moderation tools.</p></section>;
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && !isMissingSessionError(authError)) throw new Error(`Could not check admin session: ${authError.message}`);
  if (!user) redirect("/auth");
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_marketplace_admin");
  if (adminError) throw new Error(`Could not verify admin access: ${adminError.message}`);
  if (!isAdmin) notFound();

  const [listings, reports, analytics] = await Promise.all([
    supabase.from("listings")
      .select("id,title,brand,model,subcategory,condition,price_pkr,city,area,pta_status,variant,seller_id,images,created_at,requires_manual_review")
      .eq("status", "pending_review")
      .order("created_at", { ascending: true })
      .limit(100),
    supabase.from("reports")
      .select("id,listing_id,reporter_id,reason,details,created_at")
      .eq("status", "open")
      .order("created_at", { ascending: true })
      .limit(100),
    supabase.rpc("get_admin_search_summary"),
  ]);
  if (listings.error) throw new Error(`Could not load moderation queue: ${listings.error.message}`);
  if (reports.error) throw new Error(`Could not load reports: ${reports.error.message}`);
  if (analytics.error) throw new Error(`Could not load search analytics: ${analytics.error.message}`);
  const summary = searchSummarySchema.safeParse(analytics.data);
  if (!summary.success) throw new Error("Admin analytics returned an invalid response.");

  return (
    <AdminDashboard
      listings={listings.data ?? []}
      reports={reports.data ?? []}
      searchSummary={summary.data}
    />
  );
}
