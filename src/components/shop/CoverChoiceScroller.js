"use client";

import { useRef } from "react";

export default function CoverChoiceScroller({ children }) {
  const gesture = useRef({ active: false, moved: false });
  function finish(event) {
    gesture.current.active = false;
    event.currentTarget.style.scrollSnapType = "";
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  return <section
    aria-label="Choose a collection or create your own"
    tabIndex={0}
    className="-mx-5 mt-5 flex min-w-0 snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 pb-2 font-montreal select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-400 sm:mx-0 sm:grid sm:max-w-[960px] sm:cursor-auto sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0"
    onDragStart={event => event.preventDefault()}
    onPointerDown={event => {
      gesture.current = { active: false, moved: false };
      if (event.pointerType === "touch" || event.button !== 0 || event.currentTarget.scrollWidth <= event.currentTarget.clientWidth) return;
      gesture.current = { active: true, moved: false, x: event.clientX, left: event.currentTarget.scrollLeft };
    }}
    onPointerMove={event => {
      const drag = gesture.current;
      if (!drag.active) return;
      const distance = event.clientX - drag.x;
      if (!drag.moved && Math.abs(distance) < 6) return;
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.style.scrollSnapType = "none";
      event.preventDefault();
      event.currentTarget.scrollLeft = drag.left - distance;
    }}
    onPointerUp={finish}
    onPointerCancel={event => { finish(event); gesture.current.moved = false; }}
    onLostPointerCapture={event => { gesture.current.active = false; event.currentTarget.style.scrollSnapType = ""; }}
    onPointerLeave={event => { if (!gesture.current.moved) finish(event); }}
    onClickCapture={event => {
      if (!gesture.current.moved) return;
      event.preventDefault(); event.stopPropagation(); gesture.current.moved = false;
    }}
    onKeyDown={event => {
      if (event.target !== event.currentTarget || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      event.currentTarget.scrollBy({ left: event.currentTarget.clientWidth * .8 * (event.key === "ArrowRight" ? 1 : -1), behavior: "instant" });
    }}
  >{children}</section>;
}
