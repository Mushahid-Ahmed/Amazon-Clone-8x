"use client";

import { useEffect } from "react";
import { rememberSearch } from "../../lib/recent-searches";

export default function RecordRecentSearch({ query }: { query: string }) {
  useEffect(() => {
    if (query) rememberSearch(query);
  }, [query]);
  return null;
}
