"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CATEGORY_SUBCATEGORIES, CONDITIONS, LISTING_CATEGORIES, PAKISTAN_CITIES, PTA_STATUSES, type Listing } from "../../lib/marketplace";

const fieldClass = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary outline-none focus:border-accent-secondary";

export default function EditListingForm({ listing }: { listing: Listing }) {
  const router = useRouter();
  const [category, setCategory] = useState(listing.category);
  const [subcategory, setSubcategory] = useState(listing.subcategory);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = {
      ...values,
      price_pkr: Number(values.price_pkr),
      variant: values.variant || null,
      imei_last_four: values.imei_last_four || null,
    };
    try {
      const response = await fetch(`/api/listings/${listing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Could not update listing.");
      router.push("/seller/listings?updated=1");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update listing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="text-sm font-medium"><label htmlFor="edit-category">Category</label><select id="edit-category" name="category" value={category} onChange={(event) => { const next = event.target.value as typeof category; setCategory(next); setSubcategory(CATEGORY_SUBCATEGORIES[next][0]); }} className={fieldClass}>{LISTING_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="text-sm font-medium"><label htmlFor="edit-subcategory">Device type</label><select id="edit-subcategory" name="subcategory" value={subcategory} onChange={(event) => setSubcategory(event.target.value as typeof subcategory)} className={fieldClass}>{CATEGORY_SUBCATEGORIES[category].map((item) => <option key={item}>{item}</option>)}</select></div>
        <label className="text-sm font-medium">Brand<input name="brand" defaultValue={listing.brand} required maxLength={80} className={fieldClass} /></label>
        <label className="text-sm font-medium">Model<input name="model" defaultValue={listing.model} required maxLength={120} className={fieldClass} /></label>
        <label className="text-sm font-medium">Variant or specs<input name="variant" defaultValue={listing.variant ?? ""} maxLength={120} className={fieldClass} /></label>
        <div className="text-sm font-medium"><label htmlFor="edit-condition">Condition</label><select id="edit-condition" name="condition" defaultValue={listing.condition} className={fieldClass}>{CONDITIONS.map((item) => <option key={item}>{item}</option>)}</select></div>
        <label className="text-sm font-medium">Price (PKR)<input name="price_pkr" type="number" defaultValue={listing.price_pkr} min="1" max="1000000000" step="1" required className={fieldClass} /></label>
        <div className="text-sm font-medium"><label htmlFor="edit-city">City</label><select id="edit-city" name="city" defaultValue={listing.city} className={fieldClass}>{PAKISTAN_CITIES.map((item) => <option key={item}>{item}</option>)}</select></div>
        <label className="text-sm font-medium">Area<input name="area" defaultValue={listing.area} required maxLength={100} className={fieldClass} /></label>
        {category === "Phones" && <>
          <div className="text-sm font-medium"><label htmlFor="edit-pta-status">PTA status</label><select id="edit-pta-status" name="pta_status" defaultValue={listing.pta_status} className={fieldClass}>{PTA_STATUSES.filter((item) => item !== "Not applicable").map((item) => <option key={item}>{item}</option>)}</select></div>
          <label className="text-sm font-medium">IMEI last four digits<input name="imei_last_four" defaultValue={listing.imei_last_four ?? ""} pattern="[0-9]{4}" maxLength={4} className={fieldClass} /></label>
        </>}
      </div>
      <label className="block text-sm font-medium">Seller notes<textarea name="seller_notes" defaultValue={listing.seller_notes} rows={4} maxLength={4000} className={fieldClass} /></label>
      <p className="rounded-xl bg-surface p-4 text-sm text-text-secondary">Changes return the listing to review. Photos cannot be changed from this form.</p>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
