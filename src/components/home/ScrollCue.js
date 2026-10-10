"use client";

import { useEffect, useState } from "react";

export default function ScrollCue() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onScroll = () => setHidden(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (hidden) return null;

  return (
    <a
      href="#about"
      aria-label="Scroll down"
      className="mt-auto flex justify-center pt-3 pb-3 text-head md:hidden"
    >
      <svg viewBox="0 0 24 24" className="hero-bob size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 9 12 16 19 9" />
      </svg>
    </a>
  );
}
