"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { formatPkr, getListingImageUrl, type Listing } from "../../../lib/marketplace";

type ApiResult = { listings?: Listing[]; error?: { message?: string } };
type PendingAction = { id: string; status: "sold" | "removed" };

export default function MyListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get("submitted") === "1" ? "submitted" : params.get("updated") === "1" ? "updated" : "";
    fetch("/api/listings/mine")
      .then(async (response) => {
        const result = await response.json() as ApiResult;
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load your listings.");
        setListings(result.listings ?? []);
        setNotice(action);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load your listings."))
      .finally(() => setLoading(false));
  }, []);

  async function updateStatus(id: string, status: PendingAction["status"]) {
    setBusyId(id);
    setError("");
    const response = await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = await response.json() as { error?: { message?: string } };
    if (!response.ok) {
      setError(result.error?.message ?? "Could not update listing.");
      setPendingAction(null);
      setBusyId("");
      return;
    }
    setListings((current) => current.map((listing) => listing.id === id ? { ...listing, status } : listing));
    setActionNotice(status === "sold" ? "Listing marked as sold." : "Listing removed.");
    setPendingAction(null);
    setBusyId("");
  }

  async function relist(id: string) {
    setBusyId(id);
    setError("");
    const response = await fetch(`/api/listings/${id}/relist`, { method: "POST" });
    const result = await response.json() as { listing?: Listing; error?: { message?: string } };
    if (!response.ok || !result.listing) {
      setError(result.error?.message ?? "Could not relist this listing.");
      setBusyId("");
      return;
    }
    setListings((current) => [result.listing as Listing, ...current]);
    setActionNotice("Listing relisted for review.");
    setBusyId("");
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My listings</h1>
          <p className="mt-2 text-sm text-text-secondary">Review status and manage your own submissions.</p>
        </div>
        <Link href="/sell" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white">List a device</Link>
      </div>
      {notice && <p role="status" className="mt-6 rounded-xl bg-surface p-4 text-sm">Your listing was {notice} successfully.</p>}
      {actionNotice && <p role="status" className="mt-6 rounded-xl bg-surface p-4 text-sm">{actionNotice}</p>}
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-danger">{error}</p>}
      {loading ? <p className="mt-8 text-sm text-text-secondary">Loading your listings…</p> : null}
      {!loading && !error && listings.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <h2 className="font-semibold">No listings yet</h2>
          <p className="mt-2 text-sm text-text-secondary">Your submitted listings will appear here.</p>
        </div>
      )}
      <div className="mt-8 space-y-4">
        {listings.map((listing) => (
          <article key={listing.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border p-4">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface">
              {listing.images[0] && <Image src={getListingImageUrl(listing.images[0])} alt={`${listing.title} listing photo`} fill className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">{listing.title}</h2>
              <p className="mt-1 text-sm text-text-secondary">{formatPkr(listing.price_pkr)} · {listing.city}</p>
              <p className="mt-1 text-xs font-medium capitalize text-text-secondary">Status: {listing.status.replace("_", " ")}</p>
            </div>
            {listing.status === "expired" && (
              <button type="button" disabled={busyId === listing.id} onClick={() => relist(listing.id)} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Relist</button>
            )}
            {["draft", "pending_review", "active"].includes(listing.status) && (
              pendingAction?.id === listing.id ? <>
                <p className="basis-full text-sm text-text-secondary">
                  {pendingAction.status === "sold"
                    ? "Mark this listing as sold? It will no longer appear in search."
                    : "Remove this listing? Buyer conversations stay available."}
                </p>
                <button type="button" disabled={busyId === listing.id} onClick={() => updateStatus(listing.id, pendingAction.status)} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                  {pendingAction.status === "sold" ? "Confirm mark sold" : "Confirm remove"}
                </button>
                <button type="button" onClick={() => setPendingAction(null)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface">Cancel</button>
              </> : <>
                <Link href={`/sell/${listing.id}`} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface">Edit</Link>
                {listing.status === "active" && <button type="button" onClick={() => setPendingAction({ id: listing.id, status: "sold" })} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface">Mark as sold</button>}
                <button type="button" onClick={() => setPendingAction({ id: listing.id, status: "removed" })} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface">Remove</button>
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
