"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CATEGORY_SUBCATEGORIES, CONDITIONS, LISTING_CATEGORIES, PAKISTAN_CITIES, PTA_STATUSES } from "../../lib/marketplace";

const fieldClass = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary outline-none focus:border-accent-secondary";
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export default function ListingForm() {
  const router = useRouter();
  const [category, setCategory] = useState<(typeof LISTING_CATEGORIES)[number]>("Phones");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsSellerName, setNeedsSellerName] = useState(false);
  const [sellerName, setSellerName] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState("");
  const previews = useMemo(
    () => photos.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [photos],
  );

  useEffect(() => () => {
    for (const preview of previews) URL.revokeObjectURL(preview.url);
  }, [previews]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok || !active) return;
        const session = await response.json() as { signed_in?: boolean; display_name?: string | null };
        if (!active || !session.signed_in) return;
        const name = (session.display_name ?? "").trim();
        if (name.length < 2 || name.length > 80) {
          setNeedsSellerName(true);
          setSellerName(name);
        }
      } catch {
        // The submit path reports sign-in and profile problems directly.
      }
    })();
    return () => { active = false; };
  }, []);

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selected.length) return;
    const invalid = selected.find((file) => !PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_BYTES);
    if (invalid) {
      setPhotoError(`${invalid.name} is not a JPEG, PNG or WebP under 5 MB.`);
      return;
    }
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setPhotoError("You can attach up to 10 photos. Remove one before adding more.");
      return;
    }
    setPhotoError(selected.length > room ? `Only the first ${room} photo${room === 1 ? "" : "s"} were added; the limit is 10.` : "");
    setPhotos((current) => [...current, ...selected.slice(0, room)]);
  }

  function removePhoto(index: number) {
    setPhotoError("");
    setPhotos((current) => current.filter((_, fileIndex) => fileIndex !== index));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const cleanupPaths: string[] = [];
    try {
      const formData = new FormData(event.currentTarget);
      if (photos.length < 1 || photos.length > MAX_PHOTOS) throw new Error("Upload between 1 and 10 listing photos.");
      for (const file of photos) {
        if (!PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_BYTES) {
          throw new Error("Photos must be JPEG, PNG or WebP and no larger than 5 MB each.");
        }
      }

      if (needsSellerName) {
        const trimmedName = sellerName.trim();
        if (trimmedName.length < 2 || trimmedName.length > 80) {
          throw new Error("Choose a seller name between 2 and 80 characters.");
        }
        const nameResponse = await fetch("/api/profile/name", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ display_name: trimmedName }),
        });
        const savedName = await nameResponse.json() as { display_name?: string; error?: { message?: string } };
        if (!nameResponse.ok || !savedName.display_name) {
          throw new Error(savedName.error?.message ?? "Could not save your seller name.");
        }
        setNeedsSellerName(false);
      }

      const uploaded: string[] = [];
      for (const file of photos) {
        const signResponse = await fetch("/api/uploads/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content_type: file.type, size: file.size }),
        });
        const signed = await signResponse.json() as { path?: string; upload_url?: string; error?: { message?: string } };
        if (!signResponse.ok || !signed.path || !signed.upload_url) {
          throw new Error(signed.error?.message ?? "Could not prepare an image upload.");
        }
        cleanupPaths.push(signed.path);
        const transfer = await fetch(signed.upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type, "x-upsert": "false" },
          body: file,
        });
        if (!transfer.ok) throw new Error("Could not upload an image.");

        const finalizeResponse = await fetch("/api/uploads/finalize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: signed.path }),
        });
        const finalized = await finalizeResponse.json() as { path?: string; error?: { message?: string } };
        if (!finalizeResponse.ok || !finalized.path) {
          throw new Error(finalized.error?.message ?? "Could not process an image.");
        }
        cleanupPaths.push(finalized.path);
        uploaded.push(finalized.path);
      }

      const payload = Object.fromEntries(
        ["brand", "model", "category", "subcategory", "variant", "condition", "price_pkr", "city", "area", "pta_status", "imei_last_four", "seller_notes"]
          .map((key) => [key, String(formData.get(key) ?? "")]),
      );
      const response = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, images: uploaded }),
      });
      const result = await response.json() as { listing?: { id: string }; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Could not submit your listing.");
      router.push("/seller/listings?submitted=1");
    } catch (reason) {
      if (cleanupPaths.length) {
        const cleanupResponse = await fetch("/api/uploads/cleanup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paths: cleanupPaths }),
        });
        if (!cleanupResponse.ok) console.error("[listings] uploaded image cleanup failed.");
      }
      setError(reason instanceof Error ? reason.message : "Could not submit your listing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="text-sm font-medium">
          <label htmlFor="listing-category">Category</label>
          <select id="listing-category" name="category" value={category} onChange={(event) => setCategory(event.target.value as typeof category)} className={fieldClass}>
            {LISTING_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="text-sm font-medium">
          <label htmlFor="listing-subcategory">Device type</label>
          <select id="listing-subcategory" name="subcategory" required className={fieldClass}>
            {CATEGORY_SUBCATEGORIES[category].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <label className="text-sm font-medium">Brand
          <input name="brand" required maxLength={80} className={fieldClass} placeholder="e.g. Samsung" />
        </label>
        <label className="text-sm font-medium">Model
          <input name="model" required maxLength={120} className={fieldClass} placeholder="e.g. Galaxy S23" />
        </label>
        <label className="text-sm font-medium">Variant or specs
          <input name="variant" maxLength={120} className={fieldClass} placeholder="e.g. 256 GB, 8 GB RAM" />
        </label>
        <div className="text-sm font-medium">
          <label htmlFor="listing-condition">Condition</label>
          <select id="listing-condition" name="condition" required className={fieldClass}>{CONDITIONS.map((item) => <option key={item}>{item}</option>)}</select>
        </div>
        <label className="text-sm font-medium">Price (PKR)
          <input name="price_pkr" type="number" min="1" max="1000000000" step="1" required className={fieldClass} />
        </label>
        <div className="text-sm font-medium">
          <label htmlFor="listing-city">City</label>
          <select id="listing-city" name="city" required className={fieldClass}>{PAKISTAN_CITIES.map((item) => <option key={item}>{item}</option>)}</select>
        </div>
        <label className="text-sm font-medium">Area
          <input name="area" required maxLength={100} className={fieldClass} placeholder="Neighbourhood or area" />
        </label>
        {category === "Phones" && (
          <>
            <div className="text-sm font-medium">
              <label htmlFor="listing-pta-status">PTA status</label>
              <select id="listing-pta-status" name="pta_status" required className={fieldClass}>{PTA_STATUSES.filter((item) => item !== "Not applicable").map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <label className="text-sm font-medium">IMEI last four digits (optional)
              <input name="imei_last_four" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} className={fieldClass} placeholder="Only the last 4 digits" />
            </label>
          </>
        )}
      </div>
      {needsSellerName && (
        <label className="block text-sm font-medium">Your seller name
          <input name="seller_name" value={sellerName} onChange={(event) => setSellerName(event.target.value)} required minLength={2} maxLength={80} className={fieldClass} placeholder="Shown to buyers on your listings" />
          <span className="mt-1 block text-xs font-normal text-text-secondary">Buyers see this name. Use your real name or the name you sell under.</span>
        </label>
      )}
      <div className="text-sm font-medium">
        <span>Your photos</span>
        <div className="mt-1 rounded-xl border border-border bg-background px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <input id="listing-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} className="sr-only" />
            <label htmlFor="listing-photos" className="cursor-pointer rounded-full bg-surface px-4 py-2 text-sm font-semibold text-text-primary">Add photos</label>
            <span className="text-xs font-normal text-text-secondary">
              {photos.length ? `${photos.length} of ${MAX_PHOTOS} selected` : "No photos selected yet"}
            </span>
          </div>
          {previews.length > 0 && (
            <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {previews.map((preview, index) => (
                <li key={preview.url} className="relative">
                  <Image
                    src={preview.url}
                    alt={`Photo ${index + 1}: ${preview.name}`}
                    width={120}
                    height={120}
                    unoptimized
                    className="aspect-square w-full rounded-lg border border-border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-xs font-bold text-white"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {photoError && <p role="alert" className="mt-2 text-xs font-normal text-danger">{photoError}</p>}
        </div>
        <span className="mt-1 block text-xs font-normal text-text-secondary">Upload 1–10 photos you took of this item. JPEG, PNG or WebP; up to 5 MB each. Images are re-encoded to WebP and metadata is stripped.</span>
      </div>
      <label className="block text-sm font-medium">Seller notes
        <textarea name="seller_notes" rows={4} maxLength={4000} className={fieldClass} placeholder="Describe the device honestly, including any faults or included accessories." />
        <span className="mt-1 block text-xs font-normal text-text-secondary">Seller notes are displayed on your listing but are not used in search.</span>
      </label>
      <p className="rounded-xl bg-surface p-4 text-sm text-text-secondary">Listings are checked automatically. Clean listings go live right away; photos that match a listing already on TechDrop are held for manual review. Do not share full IMEI numbers, phone numbers, emails or links.</p>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? "Publishing…" : "Publish listing"}
      </button>
    </form>
  );
}
