"use client";

import { useEffect, useState } from "react";

let pending;
function load() {
  if (!pending) pending = fetch("/api/categories", { cache: "no-store" })
    .then(response => { if (!response.ok) throw new Error("Categories unavailable"); return response.json(); })
    .then(data => { if (!Array.isArray(data.categories)) throw new Error("Invalid categories"); return data.categories; })
    .finally(() => { pending = null; });
  return pending;
}

// Share concurrent requests, but refresh on mount and when returning from admin.
export function useStorefrontCategories() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    let alive = true;
    const refresh = () => { load().then(rows => { if (alive) setCategories(rows); }).catch(() => {}); };
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => { alive = false; window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", visible); };
  }, []);
  return categories;
}
