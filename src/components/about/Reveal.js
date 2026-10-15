"use client";

import { useEffect, useRef } from "react";

// Fades its children in once the block is 80% in view. Reduced motion shows it at once.
export default function Reveal({ as: Tag = "div", className = "", children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.shown = "true";
          io.disconnect();
        }
      },
      { threshold: 0.8 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={`invisible opacity-0 transition-[opacity,visibility] delay-300 duration-[600ms] ease-out data-[shown=true]:visible data-[shown=true]:opacity-100 motion-reduce:visible motion-reduce:opacity-100 motion-reduce:transition-none ${className}`}
    >
      {children}
    </Tag>
  );
}