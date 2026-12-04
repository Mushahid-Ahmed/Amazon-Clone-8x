"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "../../lib/supabase/browser";

export default function SessionNav() {
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      else setSignedIn(Boolean(data.session));
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => subscription.unsubscribe();
  }, []);

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Sign-out is unavailable because authentication is not configured.");
      return;
    }
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    setError("");
  }

  return (
    <div className="flex items-center gap-4 text-sm">
      {signedIn ? (
        <>
          <Link href="/seller/listings" className="text-text-secondary hover:text-text-primary">My listings</Link>
          <button type="button" onClick={signOut} className="text-text-secondary hover:text-text-primary">Sign out</button>
        </>
      ) : <Link href="/auth" className="text-text-secondary hover:text-text-primary">Sign in</Link>}
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </div>
  );
}
