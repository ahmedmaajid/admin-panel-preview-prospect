"use client";

import { useEffect, useRef, useState } from "react";

// Pinned horizontal scroll for the Categories cards.
// From 768px up (and without reduced motion) the wrapper is made tall, the inner
// area sticks to the top of the screen, and scrolling down slides the row sideways
// until the last card is in view; then the page carries on. Otherwise it is a
// normal swipeable row.

const QUERY = "(prefers-reduced-motion: no-preference)";

export default function CategoriesTrack({ header, children }) {
  const wrapRef = useRef(null);
  const stickyRef = useRef(null);
  const trackRef = useRef(null);
  const [pinned, setPinned] = useState(false);
  const [height, setHeight] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const update = () => setPinned(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!pinned || !wrap || !track) {
      setHeight(null);
      if (track) track.style.transform = "";
      return;
    }

    let distance = 0;
    let frame = 0;

    const measure = () => {
      distance = Math.max(0, track.scrollWidth - track.clientWidth);
      setHeight((stickyRef.current?.offsetHeight || window.innerHeight) + distance);
    };

    const render = () => {
      frame = 0;
      const top = wrap.getBoundingClientRect().top;
      const progress = distance ? Math.min(1, Math.max(0, -top / distance)) : 0;
      track.style.transform = `translate3d(${-progress * distance}px,0,0)`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    render();
    const ro = new ResizeObserver(onResize);
    ro.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
      track.style.transform = "";
    };
  }, [pinned]);

  return (
    <div ref={wrapRef} style={pinned && height ? { height } : undefined} className="relative">
      <div
        ref={stickyRef}
        className={
          pinned
            ? "sticky top-0 -mx-4 flex h-svh flex-col justify-center overflow-x-clip px-4 pt-14 md:-mx-8 md:px-8 md:pt-16"
            : "flex flex-col"
        }
      >
        {header}
        <div
          ref={trackRef}
          className={`flex gap-3 md:gap-4 ${
            pinned
              ? "will-change-transform"
              : "-mx-4 snap-x snap-mandatory overflow-x-auto px-4 [scrollbar-width:none] md:-mx-8 md:px-8 [&::-webkit-scrollbar]:hidden"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
