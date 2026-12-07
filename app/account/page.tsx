import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PhoneVerification from "../../components/account/PhoneVerification";
import { isMissingSessionError } from "../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../lib/supabase/server";

export const metadata: Metadata = { title: "Account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  if (!hasSupabaseConfig()) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && !isMissingSessionError(authError)) throw new Error(`Could not check your session: ${authError.message}`);
  if (!user) redirect("/auth");
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("phone, phone_verified_at")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not load your profile: ${profileError.message}`);

  return (
    <section className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Account</h1>
      <p className="mt-2 text-sm text-text-secondary">Manage the details buyers and sellers rely on.</p>
      <section className="mt-8 rounded-2xl border border-border p-5">
        <h2 className="text-xl font-semibold">Phone verification</h2>
        <p className="mt-2 text-sm text-text-secondary">A verified phone is required to publish listings and contact sellers. Codes are delivered by SMS.</p>
        <PhoneVerification initialPhone={profile?.phone ?? ""} verified={Boolean(profile?.phone_verified_at)} />
      </section>
    </section>
  );
}
