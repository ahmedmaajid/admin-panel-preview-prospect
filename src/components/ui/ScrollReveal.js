"use client";

import { useEffect } from "react";

// Fades in every element with the `reveal` class when it scrolls into view.
// Add `style={{ "--d": ".1s" }}` to an element to delay it.
export default function ScrollReveal() {
  useEffect(() => {
    const items = document.querySelectorAll(".reveal:not(.is-in)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}
