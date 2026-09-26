"use client";

import Link from "next/link";
import { useRequireAuth, useStore } from "../../context/StoreContext";

export default function DeliveryPage() {
  const { authUser, hydrated, setDefaultAddress } = useStore();
  useRequireAuth("/delivery");
  const addresses = authUser?.addresses ?? [];
  const selected = addresses.find((address) => address.isDefault) ?? addresses[0];

  if (!hydrated || !authUser) return <div className="mx-auto max-w-2xl px-4 py-24 text-center text-text-secondary">Loading delivery preferences…</div>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold sm:text-4xl">Delivery preferences</h1>
      <p className="mt-3 text-text-secondary">Choose where you would like your orders delivered.</p>

      <section className="mt-10 rounded-2xl border border-border p-6">
        <h2 className="text-lg font-bold">Your delivery address</h2>
        <div className="mt-5 grid gap-3">
          {addresses.map((address) => (
            <label key={address.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${selected?.id === address.id ? "border-accent bg-surface" : "border-border hover:border-text-muted"}`}>
              <input type="radio" name="delivery-address" checked={selected?.id === address.id} onChange={() => setDefaultAddress(address.id)} className="mt-1 accent-[#111827]" />
              <span className="text-sm leading-6">{address.fullName}<br />{address.line1}<br />{address.city}, {address.state} {address.postalCode}</span>
            </label>
          ))}
          {addresses.length === 0 && (
            <p className="text-sm text-text-secondary">No saved addresses yet. Add one from <Link href="/account" className="text-accent-secondary hover:underline">Your account</Link> or during checkout.</p>
          )}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/checkout" className="rounded-full bg-accent px-6 py-3 font-semibold text-white transition hover:bg-accent-dark">Go to checkout</Link>
        <Link href="/" className="rounded-full border border-border px-6 py-3 font-semibold transition hover:bg-surface">Return to shopping</Link>
      </div>
    </div>
  );
}
