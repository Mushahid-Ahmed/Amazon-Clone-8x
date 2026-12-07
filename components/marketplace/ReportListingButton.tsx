"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const reasons = [
  ["suspected_scam", "Suspected scam"],
  ["incorrect_information", "Incorrect information"],
  ["prohibited_item", "Prohibited item"],
  ["counterfeit", "Counterfeit"],
  ["unsafe_contact", "Unsafe contact"],
  ["other", "Other"],
] as const;

export default function ReportListingButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNeedsSignIn(false);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listing_id: listingId,
          reason: form.get("reason"),
          details: form.get("details"),
        }),
      });
      const result = await response.json() as { error?: { code?: string; message?: string } };
      if (!response.ok) {
        if (result.error?.code === "UNAUTHENTICATED") setNeedsSignIn(true);
        throw new Error(result.error?.message ?? "Could not submit this report.");
      }
      setSubmitted(true);
      setOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not submit this report.");
    } finally {
      setBusy(false);
    }
  }

  if (submitted) return <p role="status" className="text-sm text-text-secondary">Report sent for review.</p>;

  return (
    <div>
      <button type="button" onClick={() => setOpen((value) => !value)} className="text-sm text-text-secondary underline">
        Report this listing
      </button>
      {open && (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-border p-4">
          <div className="block text-sm font-medium">
            <label htmlFor="report-reason" className="block">Reason</label>
            <select id="report-reason" name="reason" required className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2">
              {reasons.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </div>
          <div className="block text-sm font-medium">
            <label htmlFor="report-details" className="block">Details (optional)</label>
            <textarea id="report-details" name="details" maxLength={500} rows={3} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" />
          </div>
          <p className="text-xs text-text-secondary">Do not include phone numbers, email addresses or identity numbers.</p>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {needsSignIn && <Link href="/auth" className="text-sm text-accent-secondary underline">Sign in to report</Link>}
          <button type="submit" disabled={busy} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Sending…" : "Submit report"}
          </button>
        </form>
      )}
    </div>
  );
}
