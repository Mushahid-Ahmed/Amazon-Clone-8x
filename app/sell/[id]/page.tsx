"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import EditListingForm from "../../../components/marketplace/EditListingForm";
import type { Listing } from "../../../lib/marketplace";

type Result = { listing?: Listing; error?: { message?: string } };

export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/listings/${encodeURIComponent(id)}`)
      .then(async (response) => {
        const result = await response.json() as Result;
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load listing.");
        if (result.listing) setListing(result.listing);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load listing."));
  }, [id]);

  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/seller/listings" className="text-sm font-medium text-accent-secondary hover:underline">← My listings</Link>
      <h1 className="mb-6 mt-4 text-3xl font-bold tracking-tight">Edit listing</h1>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-danger">{error}</p>}
      {listing ? <EditListingForm listing={listing} /> : !error && <p className="text-sm text-text-secondary">Loading listing…</p>}
    </section>
  );
}
