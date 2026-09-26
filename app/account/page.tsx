"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LogOut, MapPin, Package, ShoppingBag, UserRound } from "lucide-react";
import { useRequireAuth, useStore } from "../../context/StoreContext";
import { ApiClientError } from "../../lib/api";

const EMPTY_FORM = { fullName: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "United States" };

const ADDRESS_INPUTS: Array<[keyof typeof EMPTY_FORM, string, boolean, string]> = [
  ["fullName", "Full name", true, "sm:col-span-2"],
  ["line1", "Address line 1", true, "sm:col-span-2"],
  ["line2", "Address line 2 (optional)", false, "sm:col-span-2"],
  ["city", "City", true, "sm:col-span-2"],
  ["state", "State", true, ""],
  ["postalCode", "ZIP code", true, ""],
];

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 font-normal text-text-primary outline-none transition placeholder:text-text-muted focus:border-accent";

export default function AccountPage() {
  const {
    authUser,
    hydrated,
    orders,
    cartItemCount,
    ordersLoaded,
    setPrime,
    addAddress,
    removeAddress,
    setDefaultAddress,
    signOut,
  } = useStore();
  useRequireAuth("/account");
  const router = useRouter();
  const address = authUser?.addresses.find((item) => item.isDefault) ?? authUser?.addresses[0];
  const [form, setForm] = useState(EMPTY_FORM);
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState("");

  async function submitAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    try {
      await addAddress({ ...form, line2: form.line2 || undefined, isDefault: (authUser?.addresses.length ?? 0) === 0 });
      setForm(EMPTY_FORM);
      setAdding(false);
    } catch (error) {
      setFormError(error instanceof ApiClientError && !error.isNetworkError ? error.message : "Could not save the address. Please try again.");
    }
  }

  if (!hydrated || !authUser) {
    return <p className="mx-auto max-w-7xl px-6 py-24 text-center text-text-secondary">Loading your account…</p>;
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-24">
      <div className="grid items-start gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="lg:border-r lg:border-border lg:pr-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-2xl font-bold text-white">
            {authUser.name.trim().charAt(0).toUpperCase()}
          </div>
          <p className="mt-4 truncate font-semibold text-text-primary">{authUser.name}</p>
          <p className="truncate text-sm text-text-secondary">{authUser.email}</p>

          <nav aria-label="Account" className="mt-7 space-y-3 text-sm">
            <span className="flex items-center gap-2 font-semibold text-text-primary" aria-current="page">
              <UserRound size={17} aria-hidden="true" /> Profile
            </span>
            <Link href="/orders" className="flex items-center gap-2 text-text-secondary transition hover:text-text-primary">
              <Package size={17} aria-hidden="true" /> Orders
            </Link>
            <Link href="/delivery" className="flex items-center gap-2 text-text-secondary transition hover:text-text-primary">
              <MapPin size={17} aria-hidden="true" /> Addresses
            </Link>
            <Link href="/cart#saved" className="flex items-center gap-2 text-text-secondary transition hover:text-text-primary">
              <ShoppingBag size={17} aria-hidden="true" /> Saved for later
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push("/");
              }}
              className="flex items-center gap-2 text-danger transition hover:underline"
            >
              <LogOut size={17} aria-hidden="true" /> Sign Out
            </button>
          </nav>
        </aside>

        <div className="min-w-0 space-y-8">
          <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
            <h1 className="text-xl font-bold tracking-tight text-text-primary">Your profile</h1>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Name</dt>
                <dd className="mt-1 font-medium text-text-primary">{authUser.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Email</dt>
                <dd className="mt-1 font-medium text-text-primary">{authUser.email}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Free shipping</dt>
                <dd className="mt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPrime(!authUser.isPrime)}
                    className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface"
                  >
                    {authUser.isPrime ? "Turn Prime off" : "Turn Prime on"}
                  </button>
                  <span className="text-sm text-text-secondary">
                    {authUser.isPrime
                      ? "Active — every order ships free, under any subtotal."
                      : "Inactive — orders under $25 pay $5.99 shipping."}
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-text-primary">Your addresses</h2>
              {!adding && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface"
                >
                  Add address
                </button>
              )}
            </div>

            {address && (
              <p className="mt-3 text-sm text-text-secondary">
                Delivering to <span className="font-medium text-text-primary">{address.fullName}</span> · {address.city}, {address.state}
              </p>
            )}

            {authUser.addresses.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No saved addresses yet. Add one here, or enter it during checkout.</p>
            ) : (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {authUser.addresses.map((item) => (
                  <li key={item.id} className={`rounded-2xl border p-5 ${item.isDefault ? "border-accent bg-surface" : "border-border"}`}>
                    {item.isDefault && (
                      <span className="mb-2 inline-block rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">Default</span>
                    )}
                    <address className="text-sm not-italic leading-6 text-text-primary">
                      {item.fullName}
                      <br />
                      {item.line1}
                      {item.line2 && <>, {item.line2}</>}
                      <br />
                      {item.city}, {item.state} {item.postalCode}
                      <br />
                      {item.country}
                    </address>
                    <div className="mt-3 flex gap-4 text-sm font-medium">
                      {!item.isDefault && (
                        <button type="button" onClick={() => setDefaultAddress(item.id)} className="text-accent-secondary transition hover:text-accent-hover hover:underline">
                          Set as default
                        </button>
                      )}
                      <button type="button" onClick={() => removeAddress(item.id)} className="text-danger transition hover:underline">
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {adding && (
              <form onSubmit={submitAddress} className="mt-6 grid gap-4 rounded-2xl bg-surface p-5 sm:grid-cols-2">
                {ADDRESS_INPUTS.map(([field, label, required]) => (
                  <label key={field} className={`block text-xs font-semibold uppercase tracking-wider text-text-secondary ${required && field !== "line1" ? "" : field === "line1" ? "sm:col-span-2" : ""}`}>
                    {label}
                    <input
                      value={form[field]}
                      onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                      required={required}
                      className={inputClass}
                    />
                  </label>
                ))}
                {formError && (
                  <p role="alert" className="rounded-xl border border-danger/30 bg-red-50 px-4 py-3 text-sm normal-case text-danger sm:col-span-2">
                    {formError}
                  </p>
                )}
                <div className="flex gap-3 sm:col-span-2">
                  <button type="submit" className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark">
                    Save address
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(false);
                      setFormError("");
                    }}
                    className="rounded-full border border-border px-6 py-2.5 text-sm font-semibold text-text-primary transition hover:bg-background"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <Link href="/orders" className="rounded-2xl border border-border bg-background p-6 shadow-sm transition hover:shadow-md">
              <strong className="block text-lg font-bold text-text-primary">Your orders</strong>
              <span className="mt-1 block text-sm text-text-secondary">
                {ordersLoaded ? `${orders.length} ${orders.length === 1 ? "order" : "orders"} · track and manage` : "Track and manage"}
              </span>
            </Link>
            <Link href="/cart" className="rounded-2xl border border-border bg-background p-6 shadow-sm transition hover:shadow-md">
              <strong className="block text-lg font-bold text-text-primary">Your cart</strong>
              <span className="mt-1 block text-sm text-text-secondary">
                {cartItemCount} {cartItemCount === 1 ? "item" : "items"} ready for checkout
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
