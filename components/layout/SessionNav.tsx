"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "../../lib/supabase/browser";

export default function SessionNav() {
  const [signedIn, setSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const client = createSupabaseBrowserClient();
    if (!client) return;
    async function checkAdminAccess() {
      const adminClient = createSupabaseBrowserClient();
      if (!adminClient) return;
      const { data, error: adminError } = await adminClient.rpc("is_marketplace_admin");
      if (adminError) setError(adminError.message);
      else setIsAdmin(data === true);
    }
    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      else {
        setSignedIn(Boolean(data.session));
        if (data.session) void checkAdminAccess();
      }
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      setIsAdmin(false);
      if (session) void Promise.resolve().then(checkAdminAccess);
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
          {isAdmin && <Link href="/admin" className="text-text-secondary hover:text-text-primary">Admin</Link>}
          <Link href="/messages" className="text-text-secondary hover:text-text-primary">Messages</Link>
          <Link href="/seller/listings" className="text-text-secondary hover:text-text-primary">My listings</Link>
          <button type="button" onClick={signOut} className="text-text-secondary hover:text-text-primary">Sign out</button>
        </>
      ) : <Link href="/auth" className="text-text-secondary hover:text-text-primary">Sign in</Link>}
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </div>
  );
}
