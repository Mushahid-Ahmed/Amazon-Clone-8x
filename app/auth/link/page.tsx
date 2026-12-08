"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Phase = "working" | "error";

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/sell";
  return raw;
}

export default function SignInLinkPage() {
  const [phase, setPhase] = useState<Phase>("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const query = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const accessToken = fragment.get("access_token");
    const refreshToken = fragment.get("refresh_token");
    const next = safeNext(query.get("next"));
    // Strip the tokens from the address bar and history before using them.
    window.history.replaceState(null, "", window.location.pathname);

    void (async () => {
      if (!accessToken || !refreshToken) {
        setPhase("error");
        return;
      }
      try {
        const response = await fetch("/api/auth/email/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: accessToken, refresh_token: refreshToken }),
        });
        if (!response.ok) {
          setPhase("error");
          return;
        }
        window.dispatchEvent(new Event("techdrop-auth-change"));
        window.location.replace(next);
      } catch {
        setPhase("error");
      }
    })();
  }, []);

  return (
    <section className="mx-auto max-w-lg px-6 py-16">
      <div className="rounded-2xl border border-border bg-background p-8 text-center">
        {phase === "working" ? (
          <>
            <h1 className="text-2xl font-bold text-text-primary">Signing you in…</h1>
            <p className="mt-2 text-sm text-text-secondary">Hold on while this link is confirmed.</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-text-primary">This link did not work</h1>
            <p className="mt-2 text-sm text-text-secondary">It may be invalid or expired. Request a fresh sign-in email and open the newest link.</p>
            <Link href="/auth" className="mt-6 inline-block rounded-full bg-accent px-5 py-3 font-semibold text-white">Request a new link</Link>
          </>
        )}
      </div>
    </section>
  );
}
