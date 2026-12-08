"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const inputClass = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary outline-none focus:border-accent-secondary";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!response.ok) throw new Error("Email sign-in is temporarily unavailable.");
      setMessage("If this address can receive a sign-in link, one has been sent. Open the link to finish signing in.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not complete sign-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg px-6 py-16">
      <div className="rounded-2xl border border-border bg-background p-8">
        <h1 className="text-2xl font-bold text-text-primary">Sign in to TechDrop</h1>
        <p className="mt-2 text-sm text-text-secondary">Sign in with your email. A confirmed email lets you publish listings and contact sellers.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className={inputClass} /></label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-surface px-4 py-3 text-sm text-text-secondary">{message}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-full bg-accent px-5 py-3 font-semibold text-white disabled:opacity-60">
            {busy ? "Please wait…" : "Email me a sign-in link"}
          </button>
        </form>
      </div>
      <p className="mt-5 text-center text-sm text-text-secondary"><Link href="/search" className="text-accent-secondary hover:underline">Continue browsing</Link></p>
    </section>
  );
}
