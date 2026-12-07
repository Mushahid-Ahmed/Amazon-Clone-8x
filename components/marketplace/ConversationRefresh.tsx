"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ConversationRefresh() {
  const router = useRouter();

  useEffect(() => {
    function refreshOnFocus() {
      router.refresh();
    }
    function refreshWhenVisible() {
      if (document.visibilityState === "visible") router.refresh();
    }
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [router]);

  return null;
}
