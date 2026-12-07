"use client";

import { useState } from "react";

type Props = { url: string; text: string };

export default function ListingShareLinks({ url, text }: Props) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setError("");
    } catch {
      setError("Could not copy the link. You can copy it from the address bar.");
    }
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-accent-secondary"
      >
        Share on WhatsApp
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-accent-secondary"
      >
        Copy link
      </button>
      {copied && <p role="status" className="text-sm text-text-secondary">Link copied to your clipboard.</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
