"use client";

// Runs a small script while the HTML is parsed (before first paint).
// On client-side navigation React renders it as text/plain, so it is ignored there.
export default function InlineScript({ html }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
