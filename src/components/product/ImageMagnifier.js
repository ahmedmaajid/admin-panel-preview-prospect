"use client";

import { useState } from "react";

export default function ImageMagnifier({ children, label }) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  function point(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    setOrigin({
      x: Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100)),
      y: Math.max(0, Math.min(100, (event.clientY - bounds.top) / bounds.height * 100)),
    });
  }
  return <button
    type="button"
    aria-label={`Magnify ${label}`}
    aria-pressed={zoom}
    className={`absolute inset-0 overflow-hidden bg-transparent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
    onPointerEnter={event => { if (event.pointerType !== "touch") { point(event); setZoom(true); } }}
    onPointerMove={event => { if (event.pointerType !== "touch") { point(event); setZoom(true); } }}
    onPointerLeave={event => { if (event.pointerType !== "touch") setZoom(false); }}
    onClick={() => setZoom(value => !value)}
    onBlur={() => setZoom(false)}
    onKeyDown={event => { if (event.key === "Escape") setZoom(false); }}
  >
    <div className="absolute inset-0 transition-transform duration-150 ease-out motion-reduce:transition-none" style={{ transform: `scale(${zoom ? 2.25 : 1})`, transformOrigin: `${origin.x}% ${origin.y}%` }}>{children}</div>
  </button>;
}
