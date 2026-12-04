import type { Metadata } from "next";
import ListingForm from "../../components/marketplace/ListingForm";
import { hasSupabaseConfig } from "../../lib/supabase/server";

export const metadata: Metadata = {
  title: "List your device",
  description: "Create a real technology listing for buyers in Pakistan.",
};

export default function SellPage() {
  const configured = hasSupabaseConfig();
  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-8">
        <p className="text-sm font-semibold text-accent-secondary">Seller onboarding</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">List a device</h1>
        <p className="mt-2 text-text-secondary">Use accurate details and your own photos. Phone verification is required to submit a listing.</p>
      </header>
      {!configured ? (
        <div role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
          Marketplace setup is incomplete. Add the Supabase project URL and anonymous key, then apply the marketplace migration before publishing is enabled.
        </div>
      ) : <ListingForm />}
    </section>
  );
}
