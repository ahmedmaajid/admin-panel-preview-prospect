"use client";

export const OPEN_SEARCH_EVENT = "open-search";

export function openSearch() {
  window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT));
}

export default function OpenSearchButton({ className = "" }) {
  return (
    <button type="button" aria-label="Search" onClick={openSearch} className={`inline-flex items-center gap-1.5 ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[16px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <span>Search</span>
    </button>
  );
}
